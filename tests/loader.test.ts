import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  COMMUNITY_SKILLS_DIR,
  checkSkillSources,
  createSkillLoader,
  frontMatterProblems,
  loadSkill,
  MAX_SKILL_BYTES,
  skillFolders,
} from "../src/index";

const skillMd = (name: string, extra = "") =>
  `---\nname: ${name}\ndescription: A test skill.\n${extra}---\n\n# ${name}\n`;

/** A fresh skills folder with the given skills: name -> files (name -> text). */
function folder(skills: Record<string, Record<string, string>>): string {
  const dir = mkdtempSync(join(tmpdir(), "pai-skills-"));
  for (const [name, files] of Object.entries(skills)) {
    mkdirSync(join(dir, name));
    for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, name, file), text);
  }
  return dir;
}

describe("loadSkill", () => {
  test("loads a folder of .md files", () => {
    const dir = folder({ a: { "SKILL.md": skillMd("a"), "ref.md": "more" } });
    expect(loadSkill(dir, "a")).toEqual({
      name: "a",
      files: { "SKILL.md": skillMd("a"), "ref.md": "more" },
    });
  });

  test("refuses what the spec does not allow", () => {
    const dir = folder({
      noskill: { "ref.md": "x" },
      nofm: { "SKILL.md": "# no front matter" },
      script: { "SKILL.md": skillMd("script"), "run.sh": "echo" },
      big: { "SKILL.md": skillMd("big"), "ref.md": "x".repeat(MAX_SKILL_BYTES) },
      wrongname: { "SKILL.md": skillMd("other") },
    });
    mkdirSync(join(dir, "nested"));
    writeFileSync(join(dir, "nested", "SKILL.md"), skillMd("nested"));
    mkdirSync(join(dir, "nested", "sub"));
    symlinkSync(join(dir, "nofm"), join(dir, "link"));
    expect(() => loadSkill(dir, "noskill")).toThrow("has no SKILL.md");
    expect(() => loadSkill(dir, "nofm")).toThrow("needs front matter");
    expect(() => loadSkill(dir, "script")).toThrow("only .md files");
    expect(() => loadSkill(dir, "big")).toThrow("larger than");
    expect(() => loadSkill(dir, "wrongname")).toThrow("does not match its folder");
    expect(() => loadSkill(dir, "nested")).toThrow("not a plain file");
    expect(() => loadSkill(dir, "link")).toThrow("not a plain folder");
    expect(() => loadSkill(dir, "missing")).toThrow("does not exist");
    expect(() => loadSkill(dir, "../x")).toThrow("not allowed");
  });

  test("a namespace in front matter must match its layer", () => {
    const dir = folder({ p: { "SKILL.md": skillMd("p", "namespace: pro\n") } });
    expect(loadSkill(dir, "p", "pro").name).toBe("p");
    expect(() => loadSkill(dir, "p", "community")).toThrow("does not match its source");
  });
});

describe("front matter fields", () => {
  const fm = (lines: string) =>
    `---\nname: x\ndescription: >\n  long text: with a colon\n${lines}---\n\nbody\n`;

  test("name and description alone are enough", () => {
    expect(frontMatterProblems(fm(""), "pro")).toEqual([]);
  });

  test("well-formed optional fields pass", () => {
    const text = fm(
      'namespace: community\nversion: 1.0.0\nminRuntimeVersion: "0.3.0"\ntags: [recon, http]\nrequiredTools: [httpx]\n',
    );
    expect(frontMatterProblems(text, "community")).toEqual([]);
  });

  test("malformed ones are refused", () => {
    expect(frontMatterProblems(fm("namespace: other\nversion: 1\ntags: recon\n"))).toEqual([
      "namespace must be one of community, pro",
      "version must be x.y.z",
      "tags must be a list like [a, b]",
    ]);
  });
});

describe("layers", () => {
  test("a name in two sources is refused", () => {
    const a = folder({ same: { "SKILL.md": skillMd("same") } });
    const b = folder({ same: { "SKILL.md": skillMd("same") } });
    expect(() =>
      checkSkillSources([
        { dir: a, label: "a/", namespace: "community" },
        { dir: b, label: "b/", namespace: "pro" },
      ]),
    ).toThrow("skill same is in both a/ and b/");
  });

  test("the loader serves community and private skills with their source", () => {
    const pro = folder({ "private-one": { "SKILL.md": skillMd("private-one") } });
    const loader = createSkillLoader([
      { dir: COMMUNITY_SKILLS_DIR, label: "skills/", namespace: "community" },
      { dir: pro, label: "private/", namespace: "pro" },
    ]);
    expect(loader.load("recon-notes").source).toBe("community:skills/");
    expect(loader.load("private-one").source).toBe("pro:private/");
    expect(() => loader.load("nope")).toThrow("does not exist");
    expect(loader.all().length).toBe(skillFolders(COMMUNITY_SKILLS_DIR).length + 1);
  });
});

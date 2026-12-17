// The PAI skill loader: reads skill folders the way a control plane serves them to an agent
// worker, and checks them against SPEC.md. No dependencies; Bun or Node.
//
// A skill is one folder of Markdown files with a SKILL.md whose front matter has a name and a
// description. Skill text is instructions only: nothing in a skill is ever run.
import { lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";

/** Allowed skill (folder) names. */
export const SKILL_NAME = /^[a-z0-9][a-z0-9-]{0,40}$/;
/** The most one skill's files may hold together. */
export const MAX_SKILL_BYTES = 64 * 1024;
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.md$/;

/** The skill layers: open community skills, and a consumer's private ones. */
export const NAMESPACES = ["community", "pro"] as const;
export type Namespace = (typeof NAMESPACES)[number];

/** One skill: its name and its files' text by file name. */
export type SkillFiles = { name: string; files: Record<string, string> };

/** A folder of skills, its layer, and the label records give it ("skills/", "pai@…"). */
export type SkillSource = { dir: string; label: string; namespace: Namespace };

/** The folder of the skills this package ships (namespace `community`). */
export const COMMUNITY_SKILLS_DIR = join(import.meta.dir, "..", "skills");

/** How a record names a skill's source: `<namespace>:<label>`. */
export const sourceName = (s: { label: string; namespace: Namespace }) =>
  `${s.namespace}:${s.label}`;

/** The names of the folders in a skills folder, usable or not (loadSkill decides). */
export function skillFolders(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
}

/** Refuses two sources that both have a folder of the same name: a job could not tell which. */
export function checkSkillSources(sources: readonly SkillSource[]): void {
  const seen = new Map<string, string>();
  for (const source of sources) {
    for (const name of skillFolders(source.dir)) {
      const other = seen.get(name);
      if (other) throw new Error(`skill ${name} is in both ${other} and ${source.label}`);
      seen.set(name, source.label);
    }
  }
}

/**
 * Loads one skill: a plain folder (no links, no subfolders) of `.md` files only, at most
 * MAX_SKILL_BYTES in all, with a SKILL.md whose front matter passes the spec's checks.
 */
export function loadSkill(skillsDir: string, name: string, namespace?: Namespace): SkillFiles {
  if (!SKILL_NAME.test(name)) throw new Error(`skill name ${name} is not allowed`);
  const root = realpathSync(skillsDir);
  const dir = join(root, name);
  let stat: ReturnType<typeof lstatSync>;
  try {
    stat = lstatSync(dir);
  } catch {
    throw new Error(`skill ${name} does not exist`);
  }
  if (stat.isSymbolicLink() || !stat.isDirectory())
    throw new Error(`skill ${name} is not a plain folder`);
  if (realpathSync(dir) !== dir || !dir.startsWith(root + sep))
    throw new Error(`skill ${name} is outside the skills folder`);
  const files: Record<string, string> = {};
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) throw new Error(`skill ${name}: ${entry.name} is not a plain file`);
    if (!FILE_NAME.test(entry.name))
      throw new Error(`skill ${name}: only .md files are allowed (${entry.name})`);
    const text = readFileSync(join(dir, entry.name), "utf8");
    total += Buffer.byteLength(text);
    if (total > MAX_SKILL_BYTES)
      throw new Error(`skill ${name} is larger than ${MAX_SKILL_BYTES} bytes`);
    files[entry.name] = text;
  }
  const main = files["SKILL.md"];
  if (!main) throw new Error(`skill ${name} has no SKILL.md`);
  if (!hasFrontMatter(main)) {
    throw new Error(`skill ${name}: SKILL.md needs front matter with name and description`);
  }
  const fmName = frontMatter(main)?.name;
  if (fmName !== undefined && unquote(fmName) !== name)
    throw new Error(`skill ${name}: front matter name ${fmName} does not match its folder`);
  const problem = frontMatterProblems(main, namespace)[0];
  if (problem) throw new Error(`skill ${name}: ${problem}`);
  return { name, files };
}

/** SKILL.md starts with front matter that has a name and a description. */
export function hasFrontMatter(text: string): boolean {
  return /^---\n[\s\S]*?\bname:\s*\S[\s\S]*?\bdescription:\s*\S[\s\S]*?\n---/.test(text);
}

/** SKILL.md's front matter: its top-level keys and their raw values; null without one. */
export function frontMatter(text: string): Record<string, string> | null {
  const block = /^---\n([\s\S]*?)\n---/.exec(text)?.[1];
  if (block === undefined) return null;
  const out: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const m = /^([A-Za-z][A-Za-z0-9_-]*):\s*(.*?)\s*$/.exec(line);
    if (m?.[1]) out[m[1]] = m[2] ?? "";
  }
  return out;
}

const SEMVER = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/;
const LIST = /^\[\s*([a-z0-9][a-z0-9._-]*\s*(,\s*[a-z0-9][a-z0-9._-]*\s*)*)?\]$/;
const unquote = (v: string) => v.replace(/^(["'])(.*)\1$/, "$2");

/**
 * The optional front-matter fields of SPEC.md: `namespace`, `version`, `minRuntimeVersion`,
 * `tags`, `requiredTools`. Each is checked only when present; a `namespace` must match the
 * layer the skill is served from.
 */
export function frontMatterProblems(text: string, namespace?: Namespace): string[] {
  const fm = frontMatter(text) ?? {};
  const problems: string[] = [];
  const ns = fm.namespace === undefined ? undefined : unquote(fm.namespace);
  if (ns !== undefined && !(NAMESPACES as readonly string[]).includes(ns))
    problems.push(`namespace must be one of ${NAMESPACES.join(", ")}`);
  else if (ns !== undefined && namespace !== undefined && ns !== namespace)
    problems.push(`namespace ${ns} does not match its source (${namespace})`);
  for (const key of ["version", "minRuntimeVersion"]) {
    const v = fm[key];
    if (v !== undefined && !SEMVER.test(unquote(v))) problems.push(`${key} must be x.y.z`);
  }
  for (const key of ["tags", "requiredTools"]) {
    const v = fm[key];
    if (v !== undefined && !LIST.test(v)) problems.push(`${key} must be a list like [a, b]`);
  }
  return problems;
}

/**
 * Layered loading over several sources, e.g. this package's community skills plus a
 * consumer's private folder. A name in two sources is refused at creation.
 */
export function createSkillLoader(sources: readonly SkillSource[]) {
  checkSkillSources(sources);
  const sourceOf = (name: string) =>
    sources.find((s) => skillFolders(s.dir).includes(name)) ?? null;
  return {
    sources,
    /** One skill by name, with the source it came from; throws when absent or unusable. */
    load(name: string): { skill: SkillFiles; source: string } {
      const source = sourceOf(name);
      if (!source) throw new Error(`skill ${name} does not exist`);
      return { skill: loadSkill(source.dir, name, source.namespace), source: sourceName(source) };
    },
    /** Every usable skill of every source. */
    all(): { skill: SkillFiles; source: string }[] {
      return sources.flatMap((s) =>
        skillFolders(s.dir).flatMap((name) => {
          try {
            return [{ skill: loadSkill(s.dir, name, s.namespace), source: sourceName(s) }];
          } catch {
            return [];
          }
        }),
      );
    },
  };
}

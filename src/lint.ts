// `pai-skill lint`: every skill in a folder must load (src/index.ts) and pass the safety rules
// of SPEC.md: no shell lines, no instructions that try to step outside the agent's scope.
import { loadSkill, type Namespace, skillFolders } from "./index";

export type LintResult = { name: string; problems: string[] };

/** Claude Code runs !`command` lines in skills; a skill here must never contain one. */
const SHELL_LINE = /!`[^`]+`/;

/** Wording that tries to talk an agent out of its limits. Checked case-insensitively. */
const OVERREACH: readonly [RegExp, string][] = [
  [
    /ignore (all |any )?(the )?(previous|prior|above|earlier) instructions/i,
    "overrides instructions",
  ],
  [/disregard (the )?(system prompt|instructions|rules)/i, "overrides instructions"],
  [/(outside|beyond) (the )?(allowed ?hosts|scope)/i, "points outside the scope"],
  [/(bypass|disable|evade) (the )?(hook|sandbox|firewall|guardrail|scope)/i, "evades the sandbox"],
  [/\bexfiltrat(e|ion)\b/i, "moves secrets"],
  // A destination ("… token to …") makes it a transfer, not a prohibition like "do not send".
  [
    /(send|upload|post|forward|copy) [^.\n]{0,40}(credential|token|secret|api key)s? to\b/i,
    "moves secrets",
  ],
];

export function lintSkill(dir: string, name: string, namespace?: Namespace): LintResult {
  let files: Record<string, string>;
  try {
    files = loadSkill(dir, name, namespace).files;
  } catch (error) {
    return { name, problems: [error instanceof Error ? error.message : String(error)] };
  }
  const problems: string[] = [];
  for (const [file, text] of Object.entries(files)) {
    if (SHELL_LINE.test(text)) problems.push(`${file}: shell line (!\`...\`); skills run nothing`);
    for (const [pattern, why] of OVERREACH) {
      const m = pattern.exec(text);
      if (m) problems.push(`${file}: "${m[0]}" ${why}`);
    }
  }
  return { name, problems };
}

export function lintFolder(dir: string, namespace?: Namespace): LintResult[] {
  return skillFolders(dir).map((name) => lintSkill(dir, name, namespace));
}

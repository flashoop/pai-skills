#!/usr/bin/env bun
// pai-skill lint <skills folder> [community|pro]
// Exit 0: every skill passes. 1: at least one does not. 2: usage.
import { COMMUNITY_SKILLS_DIR, NAMESPACES, type Namespace } from "./index";
import { lintFolder } from "./lint";

const [command, dirArg, ns] = process.argv.slice(2);
const usage = `usage: pai-skill lint [skills folder] [${NAMESPACES.join("|")}]`;
if (command !== "lint" || (ns !== undefined && !(NAMESPACES as readonly string[]).includes(ns))) {
  console.error(usage);
  process.exit(2);
}
const dir = dirArg ?? COMMUNITY_SKILLS_DIR;
const results = lintFolder(dir, ns as Namespace | undefined);
for (const r of results) {
  if (r.problems.length === 0) console.log(`ok    ${r.name}`);
  for (const p of r.problems) console.log(`FAIL  ${r.name}: ${p}`);
}
const bad = results.filter((r) => r.problems.length > 0).length;
console.log(`${results.length - bad} of ${results.length} pass in ${dir}`);
process.exit(bad > 0 ? 1 : 0);

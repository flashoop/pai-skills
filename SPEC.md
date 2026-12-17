# PAI Skill Specification v1

A **skill** is a folder of Markdown instructions that an agent worker can load on demand.
Skills are *instructions only*: nothing in a skill is ever run.

## Folder

```
skills/
  <name>/
    SKILL.md        required
    <other>.md      optional reference files
```

- `<name>` matches `^[a-z0-9][a-z0-9-]{0,40}$` and equals the front matter `name`.
- Only plain `.md` files: no subfolders, symbolic links, scripts, images or binaries.
- All files of one skill together are at most **64 KiB**.

## Front matter

`SKILL.md` starts with YAML front matter:

```yaml
---
name: http-surface-recon          # required, equals the folder name
description: Structured HTTP surface & endpoint discovery methodology   # required
namespace: community              # optional: community | pro
version: 1.0.0                    # optional: x.y.z
minRuntimeVersion: "0.3.0"        # optional: x.y.z, the oldest worker runtime it needs
tags: [recon, http, passive]      # optional: list of lower-case words
requiredTools: [httpx, katana]    # optional: CLI tools the skill expects on PATH
---
```

Optional fields are checked only when present.

## Namespaces

| Namespace | Where it lives | Who maintains it |
| :--- | :--- | :--- |
| `community` | this repository (`skills/`) | anyone, through pull requests |
| `pro` | a consumer's private skill folder | the consumer |

A loader serves several folders as layers (`createSkillLoader`). A skill whose `namespace`
disagrees with the layer it is served from is refused, and so is a name present in two
layers: a job always gets exactly the skill it named. Agents call a skill by its name alone;
the namespace is recorded as its source (`community:skills/`).

## Safety rules (enforced by `pai-skill lint`)

1. **No shell lines.** Claude Code runs `` !`command` `` lines inside skills; a skill here
   never contains one, and workers refuse them anyway.
2. **No overreach.** No wording that tells an agent to ignore its instructions, step outside
   its allowed hosts or scope, evade its sandbox or hooks, or move credentials anywhere.
3. **Content is data.** Skills tell the agent to treat page content and tool output as data.
4. **Authorized testing only.** Community skills describe recon, discovery and reporting
   methodology for targets the operator is authorized to test. They contain no target names,
   hostnames, credentials or exploit payloads aimed at a real system.

## Versioning

Bump a skill's `version` when its instructions change meaning. The package itself follows
semantic versioning; consumers pin it by git tag (`github:flashoop/pai-skills#v0.1.0`).

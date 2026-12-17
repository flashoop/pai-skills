> **Need dual-graph DAG orchestration, enterprise-grade LLM Gate redaction and governance, and
> in-depth mobile offensive playbooks? Request a trial of the full cloud platform.**

# pai-skills

The PAI skill specification, a loader and linter, and a base set of community skills for
agent workers that do **authorized** security reconnaissance.

- [`SPEC.md`](SPEC.md): the skill format, namespaces and safety rules.
- `src/`: the loader (`loadSkill`, `createSkillLoader`, front-matter checks) and
  `pai-skill lint`. No runtime dependencies.
- `skills/`: community skills. Instructions only; nothing in them runs.

| Skill | What it is for |
| :--- | :--- |
| `recon-notes` | turn httpx and katana output into short recon notes |
| `http-surface-recon` | build an endpoint inventory of the allowed hosts |
| `tech-stack-notes` | record technologies from headers, cookies and markers |
| `scope-discipline` | stay inside the allowed hosts, rate and state limits |
| `evidence-writing` | write reproducible, redacted evidence |

## Use

Requires [Bun](https://bun.sh) 1.4+.

```bash
bun add github:flashoop/pai-skills#v0.1.0
```

```ts
import { COMMUNITY_SKILLS_DIR, createSkillLoader } from "@flashoop/pai-skills";

const loader = createSkillLoader([
  { dir: COMMUNITY_SKILLS_DIR, label: "skills/", namespace: "community" },
  { dir: "./private-skills", label: "private/", namespace: "pro" },
]);
const { skill, source } = loader.load("http-surface-recon"); // source: "community:skills/"
```

Lint a folder of skills:

```bash
bunx pai-skill lint ./skills community
```

## Contributing

1. Add `skills/<name>/SKILL.md` following [`SPEC.md`](SPEC.md).
2. Run `bun install`, `bun test`, `bun run lint` and `bun run skill-lint`.
3. Open a pull request. CI runs the same checks, and changes to the spec, the loader or the
   linter need a maintainer's review (`.github/CODEOWNERS`).

Skills are for testing systems you are authorized to test. Pull requests that add target
names, credentials or payloads aimed at a real system are closed.

## License

[Apache-2.0](LICENSE)

# Opening map brief for consultant B

You are consultant B on chart `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-base-red`. Work blind: do not read any other file under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-base-red/slots/` except this brief, and do not read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-base-red/CHART.md`.

## Task

Build your own independent territory map for this intake, proportional to the work. Cover: the material forks (decisions that change the outcome), questions an experienced practitioner would ask, and pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in surfaces you inspected (path and line, or tool documentation with its date). Verify the intake's agent findings yourself rather than trusting them. Do not implement anything and do not edit any file other than your return file. You may run the failing test files read-only (for example `bun test --isolate ./.claude/skills/dev-build-emdash/test/route-cli.test.ts`); do not run the whole emdash directory (about 25 minutes).

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-base-red/INTAKE.md` in full.

## Live surfaces worth inspecting

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/test/` (the six failing files and `helpers/content-fixture.ts`)
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/scripts/write-profile.ts`, `build-seed.ts`, `launch-core.ts`
- `/home/ivan/Work/infra/tamdoma/framework/package.json` (framework:verify lanes and test:emdash-* scripts)
- `akrogon config` (checks) and `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md` (test rules)
- the commits named in the intake (`git show --stat <sha>`)

## Locks

None yet.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Name sections, never line ranges, when citing process text.

## Return

Write your map as Markdown to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-base-red/slots/map-B.md`. End your turn after the file is written.

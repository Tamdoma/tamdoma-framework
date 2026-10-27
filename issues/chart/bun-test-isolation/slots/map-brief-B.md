# Opening map brief for consultant B

You are consultant B on chart `/home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation`. Work blind: do not read any other file under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/slots/` except this brief, and do not read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/CHART.md`.

## Task

Build your own independent territory map for this intake, proportional to the work. Cover: the material forks (decisions that change the outcome), questions an experienced practitioner would ask, and pitfalls over the work's lifetime, including what each option could break or invite later, not only now. Ground every claim in surfaces you inspected (path and line, or tool documentation with its date). Do not implement anything and do not edit any file other than your return file.

## Intake

Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/INTAKE.md` in full (it is the subject of the work).

## Live surfaces worth inspecting

- `/home/ivan/Work/infra/tamdoma/framework/package.json` (scripts that run `bun test`)
- `/home/ivan/Work/infra/tamdoma/framework/bunfig.toml` and its preload
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workflow/scripts/contracts-verify.ts` (already reads package.json scripts)
- `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md` (the 2026-09-26 shared-process ordering line) and its history file
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`
- `bun test --help` on the installed Bun (1.4.4)

## Locks

None yet.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write your map as Markdown to exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-test-isolation/slots/map-B.md`. End your turn after the file is written.

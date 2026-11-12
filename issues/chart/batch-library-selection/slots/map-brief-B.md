# Brief: opening map, chart batch-library-selection

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The door turns operator notes into work orders ("leaves") that other agents implement later. Before any question is settled, A and you each draw a map of this chart on your own. A does not see your map until both are finished, and you do not see A's.

Repo root: `/home/ivan/Work/infra/tamdoma/framework` (HEAD `1a3c6108f2`).

## Task

Write your own territory map for this chart. Working statement: a batch worker gets only the libraries its unit types need, as the non-batch path already does, with the token saving measured.

Words: a "batch worker" is a forked agent that handles several units (pages, variants, checks) named in one handoff file. Its starting text is built by `context-build.ts` and printed into the worker's first message by `inject-context.ts --render`. A "library" is a reference markdown file a skill declares, printed whole into that starting text as a `## Library: <path>` section. A "unit type" is the `unit_type` field of one work item in the handoff.

The map holds, grounded in code and files you inspected:

1. How a worker's starting text is built today, end to end: the pooled slot skills (`meta-batch-slot-1` to `-10`), `inject-context.ts --render`, the pages, `context-build.ts`. Say exactly which libraries a batch run prints and which a non-batch run prints, and where the two paths differ.
2. For each of the eleven batch worker skills (every `SKILL.md` under `.claude/skills/` with a `batch:` frontmatter block): its parent skill, its `batch.libraries`, the parent's `context_loading` block, its unit types and repair kinds, and the bytes of every library it prints today. Say for each whether choosing by unit type would print less, and how much.
3. Which libraries each unit type and each repair kind actually needs. Say what your evidence is: a declaration in the parent, a reference in the subroutine text, or a reading of the library against the unit's job. Say where the need depends on something other than the unit type (for example the business scope or the deliverable's category) and whether the handoff carries that thing.
4. The real cost today. From existing worker transcripts, measure for at least one worker kind: the bytes of the library sections in the first message, the token usage of the worker's first model call (plain input, cache write, cache read), and how many model calls a worker makes. Worker transcripts are Claude Code subagent logs under `/home/ivan/.claude/projects/`. Finding the right ones is part of the task. The intake's figure of 84,229 bytes for `dev-assemble-batch` came from an earlier agent run and is not re-measured: re-measure it or say you could not.
5. Whether shared text is read from cache across workers at all. Say what the order of the sections in the starting text does to that, and what the transcripts show.
6. Every reader and checker of a worker's libraries besides the worker: tests, hooks, verify scripts, replay scripts, recordings and fixtures that pin the rendered text or the `batch.libraries` list. Say what a change to the printed libraries would turn red, and which recordings a changed starting text would make stale (a changed model-facing input can require a paid re-record).
7. The material forks: choices that change the outcome, with the options and what each could break or invite later, not only now.
8. The questions a practitioner would ask.
9. The pitfalls over the lifetime of the change. Two to answer directly: how a leaf proves that a worker which no longer gets a library did not need it, and what stops the two library lists (batch and non-batch) from drifting apart again.
10. The split you would propose: which independently checkable outcomes exist, and which actually depend on another.
11. Whether the working statement is the right change at all. Name a simpler change that removes the same waste if you find one. Say what the change would let the framework delete and what still catches the failure each deleted part guarded. Say plainly if the saving is too small to be worth a change.

This is your own position. Mark each claim with the file and function, or the transcript path and line, you read, or say that you did not check it.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout. Rendering a worker's starting text with the existing script against an existing handoff is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text. You choose your own evidence.

## Context you receive

- Operator intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/INTAKE.md`. Its `## Agent findings` came partly from a fact agent and are not rechecked.
- Session signposts (the operator's priorities and limits): `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/forks/signposts.md`, sections `## Taken` and `## Needs`. In short: remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Cheap paid tests are allowed with operator approval per call, inside a USD 15 cap for the whole session. This repo only: a finding that needs a change in akrogon is filed there as a report and never charted here. A network still being built must be able to receive fixes, and a live network stays as it is. A rule a chart touches must first earn its place: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A rule that does not earn its place is deleted with its check and its instruction text.
- Earlier charts that look related by name and were not read for this chart yet. Their taken decisions may stand as locks. Each is a folder under `/home/ivan/Work/infra/tamdoma/framework/issues/chart/` with a `CHART.md` whose `## Forks taken` section lists the settled answers: `fork-context-size`, `skill-fork-lifecycle`, `stray-rule-loading`, `hook-budget`. Other related charts may exist. Say which decisions bind this chart and which this chart would have to change.
- Lessons: `/home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md`. Search it for `batch`, `librar`, `context`, `inject`, `recording`. Lessons are observations, not rules.

## Live surfaces

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/context-build.ts`: builds the starting text. The library list is chosen in `buildContext`, where a batch run takes `batch.libraries` whole and a non-batch run takes the libraries of its selected subroutines.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/inject-context.ts`, `context-pages.ts`, `check-batch-reads.ts`, `batch-lane.ts`, `batch-size-fit.ts`, `replay-injection.sh`: the printer, its paging and the batch helpers.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/meta-batch-slot-1/SKILL.md` to `meta-batch-slot-10/SKILL.md`: the pooled slots that render a worker.
- The eleven batch worker skills: `arch-template-build-batch`, `design-compose-batch`, `design-variant-batch`, `dev-extract-batch`, `dev-assemble-batch`, `test-check-batch`, `test-rendered-satellite-batch`, `test-schema-batch`, `test-meta-tag-batch`, `write-batch`, `write-satellite-batch`, each under `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/`, and the parent each names in `batch.parent`.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/schemas/skill.schema.yaml`: the frontmatter contract.
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/AREA.md` and `/home/ivan/Work/infra/tamdoma/framework/.claude/guides/creating-skills.md`: the authoring guidance.
- `/home/ivan/Work/infra/tamdoma/framework/package.json`: the verify lanes and the scripts they name.

These are starting points. Other readers and writers of the library lists may exist. Finding them is part of the task.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/map-B.md`. Plain words, short lines, a file and function or a transcript path for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/map-B.md"
```

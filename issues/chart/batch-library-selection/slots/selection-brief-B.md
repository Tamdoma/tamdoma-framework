# Brief: fork notes, fork `selection`, chart batch-library-selection

You are slot B. This is a new exchange in the same chart. Write your own blind notes on the fork's four questions. This is your position, not a review of A. You do not see A's notes.

## Task

Read the fork's `## Question` section, with its `### Carries`, in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/forks/selection.md`.

Write blind notes per question in the shape defined in the section `## Blind peer exchange` of `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (the sentence that lists the five parts of a returned peer file). Read only that section, with bounded output.

Number the notes Q1 to Q4 as the fork does and use its option codes.

## Permitted context

- The fork file's `## Question` and `### Carries`, and every path Carries names.
- The intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/INTAKE.md`.
- Your own map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/map-B.md`.
- The repo and akrogon, read-only. You choose your own evidence.
- Not permitted: `slots/map-A.md`, `slots/map-merged.md`, and any other file under `slots/` that you did not write.

## Limits

- Read-only in the repo and in akrogon. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network.
- Do not run `bun run framework:verify` or any whole verify lane. Running one existing free test file or script is allowed when it writes nothing inside the checkout. Rendering a worker's starting text with the existing script against an existing handoff is allowed when it writes nothing inside the checkout.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/selection-B.md`. Plain words, short lines, a file and function or section for each claim.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/batch-library-selection/slots/selection-B.md"
```

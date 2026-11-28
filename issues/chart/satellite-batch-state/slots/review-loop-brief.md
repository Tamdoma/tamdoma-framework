# Fork-notes brief: review-loop

Write blind notes on one fork. Your own position, not a review of anyone else's.

## Permitted context

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/INTAKE.md`
- The fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/review-loop.md`, sections `## Question` and `### Carries` only. Do not read its `## Findings`.
- Locks: `forks/signposts.md` (`## Question`, `## Taken`); `forks/page-status.md` `## Taken`; `forks/review-binding.md` `## Taken` (read it once it holds A's pick; if empty when you start, read `slots/review-binding-final-shape.md`, which is the shape being recorded).
- Your own earlier map and notes in this chart's `slots/` folder are yours to reuse. Do not read the other consultant's files, `map-A.md`, or any `review-loop-*.md` return other than your own.
- Framework code at `/home/ivan/Work/infra/tamdoma/framework` as you need it.

## Task

Answer Q1-Q3 in `forks/review-loop.md`. For each question write the five parts defined in `/home/ivan/.claude/skills/chart-issues/assets/questions.md` section `## Blind peer exchange` (the paragraph beginning "For the opening map").

Points your picks must cover: how phase admission lets a scoped `write-review-copy` dispatch run while the walk is in `content-verify` (`hooks/infrastructure/phase-actor.ts` `phaseAdmitsSkill`, `handoff-route.ts`, `advance-phase.ts` repair-record handling), or why another route is better; that the re-review is dispatched under the phase whose close consumes its seal; what a blocked re-review does to the verify close; how `copy-judgment-state.json`'s bound and recorded accepts survive; what bounds verify, repair and review without raising any limit (lock 2a); how the re-review receives each page's repair `direction` so it does not restore removed wording; whether `network-build`, approve and reject also refuse review-due pages and how replays and fixtures that advance past content-review behave; and the cheapest proof of each done-criterion you would write, naming any paid run and why no smaller test proves it.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code files that are the subject of this fork may be read whole.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/slots/review-loop-<your slot letter>.md`. Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`

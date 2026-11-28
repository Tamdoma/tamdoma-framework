# Fork-notes brief: review-binding

Write blind notes on one fork. Your own position, not a review of anyone else's.

## Permitted context

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/INTAKE.md`
- The fork: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/forks/review-binding.md`, sections `## Question` and `### Carries` only. Do not read its `## Findings`.
- Locks: `forks/signposts.md` sections `## Question` and `## Taken` in the same chart folder.
- Related fork paths: `forks/review-loop.md` (Question only) and `forks/page-status.md`, whose `## Taken` is now a lock: satellite page "complete" is derived from the page-evidence check plus unchanged inputs, so "complete" means "the writer need not run again" and says nothing about review.
- Your own earlier map and notes in this chart's `slots/` folder are yours to reuse. Do not read `map-A.md`, `map-merged.md`, the other consultant's files, or any `review-binding-*.md` return other than your own.
- Framework code at `/home/ivan/Work/infra/tamdoma/framework` as you need it.

## Task

Answer Q1-Q4 in `forks/review-binding.md`. For each question write the five parts defined in `/home/ivan/.claude/skills/chart-issues/assets/questions.md` section `## Blind peer exchange` (the paragraph beginning "For the opening map"): the pick with its reason and cost; each rejected option with its reason; the evidence with tier, source and date; the pitfalls with what removes each; any question you would ask that the fork does not ask.

Points your picks must cover: what makes the record honest enough given the earlier objection "self-written" (satellite-gate-rework Q3) and lock 2a "hooks keep hard safety and spend guards only"; what a failed, halted or effort-mismatched review writes; how an unedited page in a review's scope is recorded; how swap-repaired pages (briefs under `briefs/repairs/`) are reassembled by a review; the one exported function every reader imports (lock 2a); and the cheapest proof of each done-criterion you would write.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code files that are the subject of this fork may be read whole.

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-batch-state/slots/review-binding-<your slot letter>.md`. Then run:

`hc send t1xr "done <your slot letter>: <your return path>"`

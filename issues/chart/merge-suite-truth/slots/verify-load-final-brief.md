# Final-shape check brief: merge-suite-truth / verify-load (slots B and C)

You are a consultant to chart door A (terminal t1xr), restarted with an empty context after the operator's PC restart. As the same slot you earlier wrote blind notes and a rebuttal for this fork. A has now recorded its pick under full autopilot.

Read:

1. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/forks/verify-load.md`, sections `## Charting proofs` and `## Taken` (the proposed final shape).
2. `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/CHART.md`, sections `## Destination` and `## Off route` (Destination rewritten under the pick).
3. Your own rebuttal: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/verify-load-rebuttal-<your slot letter>.md`.

## Task

One focused check, at most 400 words. Name only defects in the final shape: a mechanism that cannot work as written on HEAD, a proof that does not observe the property it claims, a contradiction with a signpost `## Taken` line (`forks/signposts.md`), or a correction in your rebuttal that the shape misstates. Give evidence (path and symbol, commit, log line). A disagreement already recorded as standing dissent is not repeated. Write `none` when you find no defect.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify. Single focused test files are allowed.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/verify-load-final-check-<your slot letter>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.

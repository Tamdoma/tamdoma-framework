# Final-shape check: merge-suite-truth / replay-consumer-cost (slots B and C)

You are a consultant to chart door A (terminal t1xr). A took the fork. Read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/forks/replay-consumer-cost.md`, sections `## Charting proofs` and `## Taken`.

Name only concrete defects that would make the taken shape fail on HEAD, break something else, or leave a done-criterion unprovable, each with evidence (path and symbol, probe command and result), at most 400 words. Write `none` when you find none. A free local probe of the shim on T1 (dirty tree allowed through its preload) is welcome. T2 needs a clean tree, so do not edit or commit the checkout to run it.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. You choose your own evidence and may locate other needed sections under the same rule.

Do not edit any file except your return file. No paid launches, live outside calls or full verify.

## Report step

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/merge-suite-truth/slots/replay-cost-final-check-<your slot letter>.md`, then run `hc send t1xr "done <your slot letter>: <return path>"`.

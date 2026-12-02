# Brief: test-isolation rebuttal (disagreement only)

You are a consultant on chart test-isolation in /home/ivan/Work/infra/tamdoma/framework. A merged the blind notes of A, B and C.

## Read

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/slots/test-isolation-merged.md (whole file).
- The other slots' notes only where a disagreement cites them: slots/test-isolation-A.md, -B.md, -C.md in the same folder.

## Task

Answer only D1, D2 and D3 in `## Disagreements`. Do not restate agreed points. For each, write: your position now (kept or changed, and why); the strongest fact against the other side, with a probe or file reference; and what would change your mind. Weigh by the operator's rule in the fork's carries: remove the complexity that causes the issue first, add code only when complexity is not the cause. Weigh also signposts 2a (blocking authority only for deterministic invariants) and the 3a correction (every multi-file run is isolated, no new shared fixture/temp/cleanup primitive).

Settle the open lines with free probes where you can: for D1, whether each option works with the nested `bun test` callers named there; for D2, whether the caller-fix list is short and complete (list every bun-test `createFixtureRoot` call site and say which create outside a cleanup scope). Run every probe in the background in a scratch folder outside the checkout, and open no visible window.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when citing process text.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/slots/test-isolation-rebuttal-<your slot letter>.md, then run:

hc send t1xr "done <your slot letter>: <absolute return path>"

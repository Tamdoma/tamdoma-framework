# Rebuttal, slot C: capture-load-wait merged map

Disagreements only. Tiers: T1 recorded log/review, T2 code, fixture, type or own-map inspection 2026-10-28, T3 inference.

## Evidence

1. E6 over-attributes to C. My map named two guard tests, "URL capture equals dist capture" and "capture resolves past a request the server never answers", plus the join prep family. I did not claim the service-worker, context-disposal or handler-settlement cases. They exist, so the merged fact is right; the single-source tag is not. (T2, map-C.md sections 4 and 5, 2026-10-28.)

## Mechanism

none

## System view

none

## Options

none

## Pitfalls

1. Missing: one-sided capture race. An asset starting at the settlement check can be recorded in the live capture and missed in the candidate (or reverse), giving a false missing/undeclared diff against an innocent change. This is distinct from the merged coverage-shrink item, which is symmetric. It is why settlement needs a tick flush and recheck for newly started work, not a single empty check. (T3 from T2: capture records only on requestfinished and compareSites diffs asymmetric response sets, unchanged-output.ts, inspected 2026-10-28; stated as P2 in map-C.md.)

## Points where slots differ

1. D-b misstates my position. It assigns the 100 ms ping case to C and the chained-fetch case to B, with A alone proposing both. My map proposed both as separate criteria: C1 ping page (red-first for the bug class) and C2 fetch started in a load handler or `.then` chain with a delayed answer (deliberate break for `load` alone). (T2, map-C.md section 5, 2026-10-28.)

## Final positions

1. D-a: Drop the diagnosis-first step; ship the settlement swap with the pending-URL throw as the diagnosis, since the scratch loop likely reproduces nothing (E4) and a genuinely pending URL still fails closed and names itself.
2. D-b: Both cases, ping page and delayed chained fetch, because they prove different criteria and both run on the existing serveHttp helper.
3. D-c: Leaf proof is the deploy suite (which contains the capture tests) plus the leaf's configured checks; full framework:verify stays a merge-lane job, not a leaf done criterion.

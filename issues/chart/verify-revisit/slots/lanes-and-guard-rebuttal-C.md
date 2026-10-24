# Rebuttal, slot C: lanes-and-guard

Disagreement only. Source read: slots/lanes-and-guard-merged.md. Evidence cited from my own map and notes, read 2026-10-24.

## R1 Q1: the selftest timings file regenerates every run

Against B's "one snapshot without provenance, no basis for shards": `hooks:selftest` runs `bun test --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json`, so the file is rewritten on every selftest run and the lanes leaf shards from a fresh table written by post-cut runs, not from the snapshot I read. B's 13.8s vs 82s contrast also mixes units: 13.8s is a per-file time from that table, 82s is one test (`prepareRun`) inside a loaded full-verify log. Against "shard only if it is the pole after rebalance" (A,B): that condition duplicates the carried keep-rule with worse sequencing. Try the shard in the lanes leaf; if the full run is not green and shorter, the move drops. Waiting to observe selftest become the pole first costs a second lanes leaf later.

## R2 Q2: named owner roles in prose are the mechanism that already failed

Against B (owner roles beside the cheaper-proof rule in testing.md) and A (door reads lane medians, no new artifact): verify-speed 4a already installed a prose review rule in 2026-10-08, and `test:lighthouse-floor` still added 168s, 47% of a lane, on 2026-10-23 with nothing flagging it. A's version computes the same medians my cost table keeps, by hand, at each door, with nothing checkable left behind. The mechanical presence assert (a script missing from the table fails `verify-aliases`) is the part prose cannot do; it is not a seconds ceiling and respects the no-caps carry.

## R3 Leaf split: the guard dependency is narrower than merged states

Correction, not a full disagreement: my hard dependencies were the once-assert on dedup and the cost table on final layout. If dedup lands with the once-assert (B) or in the parity leaf (A,C), that half of the guard is early. Only the cost-table half must wait for lanes, because its medians describe the final layout. Merged should not read C as putting the whole guard last unconditionally.

## R4 Leaf split: factory-update mechanics need no defect-class license

Against B's "not changed merely for cost": cut license 2a governs deleting or shrinking checks. Running 51 fixture files in one process or a bounded pool instead of 51 sequential `spawnSync` calls changes no assertion and deletes no check; it is suite-reshape territory (same verdicts, less wall). It is also the single worst load inflater measured: 74.6s clean vs 546.8s loaded in kept logs. Exempting runner mechanics from cost work protects exactly the cost class that makes loaded runs 2-7x slower.

## R5 Leaf split: fossil audit stays conditional

Against A's unconditional audit leaf: cut-rules merged already carries "audit bounded by lane-seconds, stop when target met". An unconditional audit reopens up to 164 criterion files even if L1-L5 logs show the chart outcome (30% clean median drop, rest-d not the pole) already in reach. Candidates going back to the door when the outcome is missed (B) and my conditional leaf are the same shape at different grain; either beats unconditional.

Last operation: wrote disagreement-only rebuttal for slot C from slots/lanes-and-guard-merged.md only; no other reads, edits or runs.
Next: door writes lanes-and-guard Taken with rebuttals noted, then finalizes the chart handoff and leaf split.

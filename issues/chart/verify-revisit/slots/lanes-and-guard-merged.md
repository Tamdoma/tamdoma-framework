# lanes-and-guard merged notes (A, B, C)

## Q1 Lanes
- One lanes leaf, last, after the cut leaves land (A,B,C). Rebalance the existing rest lists from post-cut per-script medians across several kept logs, never one log (A,B,C). Keep cheap->core, isolation, emdash install->unit->e2e order, and the suite-reshape keep-rule (full green and shorter) per move (A,B,C). No new scheduler, no host cap (A,B,C).
- Rest-d "stops being the pole" means its work is balanced, not renamed (B). Total test counts compared before/after so a shard or list never runs zero tests green (C).
- Differ, hooks:selftest: shard only if it is the pole after rebalance (A,B). Shard into two by selftest-timings.json now, same total workers (C). B: the timings file is one snapshot without provenance (largest entry 13.8 s vs 82 s in full logs), so it is no basis for shards.
- Differ, own core member: any script over ~60 s median becomes its own member (C). Only when the final measured layout still needs it and isolation permits (B). A: rebalance lists first.
- Open: does the lanes leaf own per-script timeout oddities like port-parallel 600 s (C)?

## Q2 Regrowth
- No seconds ceiling, per script or per run (A,B,C). No scheduled or nightly flaky reader (A,B,C).
- verify-aliases asserts every script and test file in the cheap+core closure runs once (A,B,C). It must not pin lane names or counts that block approved changes (B).
- Differ, slow-script regrowth: door or watch reads lane medians, no new artifact (A). Named owner roles next to the existing cheaper-proof rule in testing.md: implementer states cost, reviewer checks the boundary, merge owner reads the completed log and `akrogon flaky` (B). A kept cost table of every gate script with its median, and the alias test fails when a script is missing from it (C).
- Flaky reader: door at chart open already shows `akrogon flaky` (A,C), plus watch-issues (C). Merge owner per merge (B).
- Open: where a new cost or flake finding is persisted and who owns it (B). What triggers action when an existing script doubles (C).

## Q3 Cheap
- Differ: browser-owner stays in cheap as the fail-fast witness that protects the browser-heavy core run after it (A,C). Move it to core, saving ~14 s per leaf check, still blocking every merge (B). B's own fallback: keep it in cheap if the move fails the keep-rule or an every-leaf guarantee exists.

## Leaf split
- Shared: Lighthouse shrink (A,B,C), spaced-checkout shrink (A,B,C), fixture/flaky family: capture-failure-mode, phase-capture, shallow replay, stale-axis, unnamed classified per log (A,B,C), variant-parity fold diagnosing the exit-11 verdict before replacing waits (A,B,C), lanes last (A,B,C).
- Differ, dup removal: with parity fold (A,C), with the alias guard (B).
- Differ, guard: parallel with the cost leaves (B), after lanes and after dedup (C). A: with dedup.
- Differ, factory-update 51 spawns: own leaf (C), inside the fossil audit (A), not changed merely for cost (B).
- Differ, fossil audit by lane-seconds: own leaf (A), conditional on the outcome being out of reach after the cuts (C), candidates only, back to the door if outcome missed (B).
- Akrogon naming the failing script in flaky: separate seed, not blocking (C).

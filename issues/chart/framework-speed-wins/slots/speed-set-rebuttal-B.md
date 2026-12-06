# speed-set rebuttal, slot B

## 1. Corrections

- X1, line 13: deploy-trim-area merged 12-06 09:03. Its report closes workers deploy-core R11 as "the same harness-timeout class" (`report.md:772`), with no fix for the settle case. That title was rescued 3 times after the salvage fixes merged (04:47, 07:45, 07:57, `verify-runs.jsonl`). D's "already required" no longer holds: the flake is live and unowned.
- X2, line 18: my claim was wrong. `lean-astro-lane/CHART.md:25` sends "when advance runs gates" to lean-walk-control. Route `verification-gates.ts` there (C, D).
- X3, line 19: "render only (B, C)" misstates C, whose C6 criteria include `run-network.ts` (`speed-set-C.md:47`).
- X4, line 25: I withdraw "6 now" and move to (b). C's fact checks out (`0cf036ccd7`, 12-02). At 7 seats, 12-01 and 12-02 merged 11 and 13 with first-run red 14 of 18 and 16 of 22. At 4 seats, 12-03 and 12-04 merged 11 and 13 with 10 of 16 and 6 of 14 (`log.jsonl`, `verify-runs.jsonl`). Same output, fewer reds, on two days each.

## 2. Q1 pick

It changes: C7's settle case now, C1 after collapse, C3 only as one timed matcher swap first. Why: C7 is the only test-loop item whose owner has landed without the fix.

## 3. The needle

No. Framework-side is C1 (near 1 h weekly) plus one flake (10 of 40 rescues). The large wins are K1, merge batching, the verify length that lean-tests, V2 and V3 already own, and the routed walk work (B2, C4). Seats are not one today.

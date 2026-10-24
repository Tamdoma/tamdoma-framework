# Opening map: merge-speed, seat A

Evidence: 15 merge verify logs (intake), plus one timed run on an idle host, 2026-10-20 06:05-06:09 UTC, framework origin/main 7f3874862 in a scratch worktree, each verify item run with the same grouping (`cheap` items and `hooks:selftest` in sequence, then core's 9 direct members and the three rest lanes in parallel, rest items in sequence) and timed from outside. Load average 0.85 at start. Three items were red in the scratch worktree (test:schema-version-bumps, hooks:selftest, test:satellite-network-plan; checkout-state causes, not investigated, timing still valid). A first attempt that wrapped scripts inside package.json broke tests that read package.json and was discarded.

## Findings

- Core 192.3 s, rest-a 192.2 s (80 items), rest-b 132.3 s (20), rest-c 89.4 s (24). Direct members: playback-probe 99.9, cf-workers-deploy 96.5, meta 77.5, audit-satellite-network 66.5, motion-probe 44.4, render-satellite 32.0, variant-review 25.1. Fast 58.1 s (selftest 31.9 s on an idle host; 45-77 s in merges).
- rest-a's 7 largest items are 136 s of its 192 s: audit-design-impeccable 33.5, satellite-network 25.7, factory-update 22.4, satellite-network-plan 19.2, index-urls-runner 13.0, drip-cadence 11.6, renderer-expectations 11.0; 73 items share the other 56 s.
- The three rest lists hold 414 s of sequential work, run three at a time, but finish 103 s apart (192 vs 89): the split, not the work, sets core's wall. This is the third chart to rebalance them (verify-speed lanes, suite-reshape lanes 1a).
- Intake correction: per-script wall already exists in every merge log as bun's `Done in` lines (B, C); my intake said it was unlogged.
- One leaf per verify is current policy: akrogon chart merge-stacks (handed off 2026-10-19) deleted member stacking; batching is off this chart unless the operator reopens it.

## Pick

Replace the three hand-balanced rest lists with one list run by a bounded pool at today's width (3), longest item first by the recorded `Done in` times. Same concurrency as today, so the load profile does not change, and balancing stops being a maintenance task. Arithmetic: 414 s / 3 ≈ 138 s, longest item 33.5 s, so rest ≈ 140 s and core ≈ 140 s (cf-workers and playback ≈ 100 s stay under it). Cost: a small runner replaces two levels of nested `bun run`; items that today rely on order within a lane (emdash-kit unit then e2e) must be declared as one item.

Second: `hooks:selftest` (32-77 s) moves from fast into core's parallel set; `cheap` (26 s) stays the gate. Reopens the verify-speed note "fast beside core not chosen; selftest under browser load", so it is an operator choice; a probe under core load measures it.

Third, small and independent: mocked retry sleeps in index-urls-runner (13 s on rest-a, B).

Projected merge verify: cheap 26 + core ≈ 140-150 ≈ 170-180 s, against 280-347 s today. Estimate, not measured.

## Rejected

- Rebalance the static lists again: cheapest diff, but the drift returns with the next heavy test (third time).
- Move rest-a's heaviest items to direct core members: same drift class, raises concurrency to about 8 browser-capable items at once.
- Run all rest items in core's unbounded `bun run --parallel` (bun has no width flag, `bun run --help`, 1.4.3): 124 processes at once.
- Batching leaves: closed by merge-stacks.

## Pitfalls

- Hidden order or shared scratch inside a lane: a pool runs two former lane neighbours together. Removed by keeping width 3, an invocation-set diff (every item once), and a red seen only under the pool dropping or fixing that item at its source.
- Optimising a non-pole again (capture-session): removed by reading `Done in` before and after and keeping a change only if the merge verify is green and its wall is shorter (suite-reshape keep rule).
- Every-failure-shown lock: the pool keeps running all items after a red and exits non-zero.

## Questions

- Per-merge wall or leaves per hour? Same number while one leaf per verify.
- Reopen selftest placement?

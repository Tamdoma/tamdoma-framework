# Design: suite-load-floors

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, copy in issues/chart/full-suite-load-flakes/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Operator rule carried from merge-gate (issues/chart/merge-gate/forks/load-flakes.md, Taken 2026-10-10, operator)

"Foreclosed: retries, capacity limits, a global timeout raise, a file-level deadline text check." Proof rule 5a there: a repair is proven by the failure reproduced, then passing, or the failing code path removed plus a test showing the replacement gives the same results.

### Split (issues/chart/full-suite-load-flakes/CHART.md)

A's pick under full autopilot, 2026-11-19, not operator words: four independent leaves under one issue, no blocked-by, by signpost 5a. The foundation-split case is excluded: owned by issues/open/phase-stamp-race/phase-stamp-fixtures.

### suite-floors (issues/chart/full-suite-load-flakes/forks/suite-floors.md)

A's pick under full autopilot (not operator words), 2026-11-19: 1a, 2a. `test:technical-page-inventory` and `test:homepage-design` get a `bun test --timeout` floor sized from a run measured under `systemd-run --user --scope -p CPUQuota=15%`; site-design-chain tests 1-3 use the existing `chainTest` with a limit sized the same way, so a timeout kills the process tree. One leaf. Proof: each named case red at base and green at head under the same throttle, with measured durations and the chosen values recorded in the report.
Reason: the operator's 2026-10-10 rule (per-suite floors from measured runs, global raise foreclosed); chainTest is the repo's existing tree-kill for this suite (C); one mechanism, one proof, one merge (A,B).
Rejected: 1b (foreclosed by the operator), 1c (drops the CLI boundary), 2b (three merges for one mechanism).
Standing dissent: C first proposed one leaf per suite; accepted one leaf with the chainTest condition.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Value source for every floor and limit: the operator's 2026-10-10 rule, per-suite floors sized from measured valid runs. No global raise, no retry, no bunfig timeout (bunfig `[test] timeout` is not honored on bun 1.4.4, A measured 2026-11-19).
- Red-first is the throttled base run; an unthrottled green rerun proves nothing about load.
- Child `bun test` output under agent env vars can drop `(pass)` lines (LESSONS); read results from the runner's exit code or junit.

## Leaf architecture

- Owned: `package.json` scripts `test:technical-page-inventory` and `test:homepage-design` (add `--timeout`), `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` (tests 1-3 use `chainTest`).
- Reusable: `chainTest` as test 4 uses it; its tree kill is guarded by `chain-timeout.test.ts`.
- Not owned: the ingest test's diff code, other suites, other unflagged scripts, and the other `chainTest` limits in test:satellite-network (sized for unthrottled runs; they may time out under the throttle, which is why the criteria judge named cases only). [C 2: no other leaf of this issue edits package.json] [B S1, C 1]
- Risk for the plan: LESSONS (2026-10-08) records a permanent stall of a nested `bun test --isolate` under `bun run --sequential` with subprocess-spawning tests; `chainTest` runs a nested `bun test --isolate` and test:satellite-network runs in the parallel core lane (`framework:verify:core`). The plan checks this before moving tests 1-3. [B S2]
- Pre-existing key part: `systemd-run --user --scope -p CPUQuota=15% true` exit 0 on this host (A, 2026-11-19).

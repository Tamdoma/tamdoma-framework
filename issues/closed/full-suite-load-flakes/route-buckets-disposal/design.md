# Design: route-buckets-disposal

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

### routes-teardown (issues/chart/full-suite-load-flakes/forks/routes-teardown.md)

A's pick under full autopilot (not operator words), 2026-11-19: 1a, 2a. Each route-buckets test removes its own copied fixture in its `finally`; the `afterEach` removal goes. served-rest-routes.test.ts does not change (recorded only).
Reason: the kit-fixture-dispose precedent removed the same 5 s hook deadline the same way; served-rest-routes has no red on its teardown and per-test disposal would boot EmDash nine times (B D2, C).
Rejected: 1b (unproven that `--timeout` bounds hooks), 2b (nine boots).
Standing dissent: none.

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Same mechanism and fix as issues/closed/verify-flake-repairs/kit-fixture-dispose.
- No source-text pin on hook shape (LESSONS: source-regex pins go red on restructure); the criteria observe behavior.

## Leaf architecture

- Owned: `.claude/skills/dev-build-emdash/test/route-buckets.test.ts`.
- No committed child-process witness (it would need a new file and a `no-test-respawn` exclusion outside Owned) [B T2]; the throttled form is the proof.
- Exclusion: `served-rest-routes.test.ts` (shared `beforeAll` server; no red on its teardown) and `add-offer-sitemap.test.ts`.
- Open for the plan: whether the existing `trackScratch` helper stays as the per-test record or each test removes its own path directly.

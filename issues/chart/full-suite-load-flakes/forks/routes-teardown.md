# Routes teardown: route-buckets hook deadline

## Question

1. How does route-buckets.test.ts stop failing in its `afterEach` removal under load?
   - 1a (recommended) each test removes its own copied fixture in its `finally` (kit-fixture-dispose shape), so no 5 s hook deadline applies.
   - 1b a `--timeout` on test:emdash-routes (unproven that it bounds hooks).
2. Does served-rest-routes.test.ts change too?
   - 2a (recommended) no: it shares one `beforeAll` server across 9 tests and no red names its `afterAll`; recorded only.
   - 2b yes, per-test disposal (boots EmDash 9 times).

### Carries

Signposts 3a, 5a. Precedent: issues/closed/verify-flake-repairs/kit-fixture-dispose moved disposal into each test's `finally` for emdash-kit.

## Findings

- better-than-training · impeccable-html-captures log · route-buckets legacy fixture `a beforeEach/afterEach hook timed out`, 18,472 ms, tests carry 60-300 s but the hook runs under the 5 s default (B,C).
- B D2, C: served-rest-routes builds one project and server in `beforeAll` (:42) and tears down in `afterAll` (:65-68); per-test disposal does not fit; the 11-18 reds fail together, pointing at `beforeAll`.

## Taken

A's pick under full autopilot (not operator words), 2026-11-19: 1a, 2a. Each route-buckets test removes its own copied fixture in its `finally`; the `afterEach` removal goes. served-rest-routes.test.ts does not change (recorded only).
Reason: the kit-fixture-dispose precedent removed the same 5 s hook deadline the same way; served-rest-routes has no red on its teardown and per-test disposal would boot EmDash nine times (B D2, C).
Rejected: 1b (unproven that `--timeout` bounds hooks), 2b (nine boots).
Standing dissent: none.

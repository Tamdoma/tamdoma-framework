# Brief: shared-test-browser

## What
Browser lanes launch one browser per lane or test file and give each case or route a fresh context: captureSite in test:cf-workers-deploy, site-nav in test:render-satellite, test:variant-review and test:variant-parity. Each lane keeps one real launch-failure case and one isolation case.

## Why
test:cf-workers-deploy launches a new browser per captureSite (unchanged-output.ts:750), at least 60 per run (deploy-core.test.ts:7404-7429); site-nav starts 10 at once (site-nav-e2e-run.ts:556-563); variant-review 19 launches, variant-parity 13 (forks/browser-cost.md Findings). Context close is already the isolation (unchanged-output.ts:752-759).

## Done-criteria
1. One whole run of each named lane, across all child processes it spawns, starts at most one browser per test file per browser stage on the normal path; site-nav's page-measure capture and its Playwright interaction stage count as two stages (B,C). Launch-failure and isolation proof launches are outside this count (B).
2. variant-review converts its self-test cases to in-process calls on one browser and keeps exactly one spawned-CLI integration case (review-variants.mjs:552-558,577,640) (C).
3. Two cases in one lane that set cookies, storage or service workers do not see each other's state.
4. A lane whose browser cannot start fails with the launch error named, once, not per case.
5. The `test_changed` and `cheap` checks pass.

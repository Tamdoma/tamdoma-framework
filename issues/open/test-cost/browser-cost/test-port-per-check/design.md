# Design: test-port-per-check

## Binding decisions, verbatim
### Browser cost (issues/chart/test-cost/forks/browser-cost.md)
2026-10-13, operator, verbatim: "1a"
All five, in order: (1) one port per check (serve.mjs, playwright configs derive baseURL and readiness URL from one allocated port; no reuseExistingServer across fixtures), audit the six fixed-port configs; (2) one browser per lane/file with a fresh context per case/route, keeping one real launch-failure and isolation case per lane; (3) no desktop extensions in test browsers (bundled headless shell or --disable-extensions and a clean flag set), one real-Chrome smoke lane for codecs; (4) traces/screenshots only where a test asserts them, diagnostic recording off on passing runs (rerun to record); never remove rendering an assertion needs; (5) cap browsers per lane (site-nav 10 -> pool) after the isolation audit.
Reason: thousands of Chrome processes come from launch churn and per-lane fan-out, not from what the tests prove. Accepted cost: a failure that passes on rerun leaves no recording.
Foreclosed: --single-process, renderer-process limits, real-GPU ANGLE, shorter timeouts.

Amended 2026-10-13 (operator "1a | 2a | 3a", 2a; then "all"): add "a killed test run leaves no browser behind". Evidence (A, 20:39 local): 58 Chromium roots in akrogon.slice with parent = user systemd (runner dead), 935 processes, 608% CPU over 5 s, groups of ~9 matching site-nav's per-site launch (site-nav-e2e-run.ts:556-563). page-measure spawns Chromium with a debugging port (page-measure.mjs:309) and closes it only in `finally` (closeBrowser :392), so a killed runner leaks every browser it opened. A stopped them by PID (57 roots, anon+shmem 61.6 -> 42.8 GB); 12-28 reappeared within 20 min.
Operator 2026-10-13 ~21:15: "don't put any caps, it must not be the solution. The solution is killing idle processes, and figuring out how to make the tests better." Step (5) "cap browsers per lane" reads as a pool size inside one lane (fewer browsers per run), not a host limit.

### Excluded
Always floor, leaf gate, test selection: no surface here.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: each done-criterion is proven by the cheapest test at the real boundary (a real browser launch, a real lane run through the package script); no wording tests; one deliberate break per new behavior turns its test red; a removed or merged test names the test that still catches the same bug; browser flows stay Playwright or the existing page-measure path, headless, and trace only where a test asserts it (browser-cost step 4 narrows the standing "trace on" line for passing runs, operator 2026-10-13). No new proof machinery: a leaf that needs a runner or pool it lacks gets a prerequisite leaf.

## Leaf architecture
Owned (C): motion-probe `run.js`, `playwright.config.ts`, `serve.mjs`; formspark `playwright.config.ts`, `serve.mjs`, `formspark.spec.ts` (expected origins derive from the allocated baseURL, formspark.spec.ts:96-97); the four Astro configs only to remove fixed fallbacks (their runners already serve on listen(0) and pass the URL in env: mpa-navigation/run.js:190-197, action-activation/run.js:90-98, hero-small-h1/run.js:95-103). Port source (B): the real server binds 0 and publishes its origin (serve.mjs:10/:41). Excluded: browser launch, recording, pools. Boundary with open leaf flaky-test-fixes (A,B): it owns page-measure launch retry, review-variants scratch output and Playwright output paths (issues/open/flaky-tests/flaky-test-fixes/plan.md:64-72); preserve its retry/error contract and per-run output routing, rebase and rerun affected evidence after it lands. Held disagreement (C): C asks blocked-by flaky-test-fixes; A,B keep this a boundary because file overlap alone is not a dependency (chart-issues Drain rule).

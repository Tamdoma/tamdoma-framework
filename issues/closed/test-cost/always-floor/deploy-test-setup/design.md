# Design: deploy-test-setup

## Binding decisions, verbatim
### Always floor (issues/chart/test-cost/forks/always-floor.md)
2026-10-13, operator, verbatim: "1a | 2a |"
1a: keep the breadth lock (a leaf never quietly skips a test its change can break; merge keeps one full framework:verify). Make the slow lanes cheap, in order: (1) fix the resolver crash (test-changed-reads.ts:860) and path-own the six lanes that already resolve bounded; (2) rework test:cf-workers-deploy setup/capture, keeping a real integration case per distinct behavior; (3) make the expensive always-lanes' reads resolvable, top cost first; (4) bounded parallel pool last (subset-speed), sized by the akrogon sweep. Reason: 10 lanes are 77-90% of the time; skipping the fast ones saves under a minute.
Foreclosed: 1b slow lanes only at merge; selection by failure history or agent guess; folder-guess maps.

### Leaf gate (issues/chart/test-cost/forks/leaf-gate.md)
2026-10-13, operator, verbatim: "1a | 2a |"
Answered by always-floor 1a: the leaf keeps its changed-tests check with honest selection, merge keeps one full framework:verify. Foreclosed: affected tests only with full suite on main before release; merge queue on batches.

### Test selection (issues/chart/test-cost/forks/test-selection.md)
2026-10-13, operator, verbatim: "1a | 2a |"
Answered by always-floor 1a and the leaf-speed breadth lock: the framework-owned selection command (run-test-changed.ts with the read resolver and reference check) decides. Foreclosed: agents per diff, a build-graph tool.

### Browser cost (issues/chart/test-cost/forks/browser-cost.md)
2026-10-13, operator, verbatim: "1a"
All five, in order: (1) one port per check (serve.mjs, playwright configs derive baseURL and readiness URL from one allocated port; no reuseExistingServer across fixtures), audit the six fixed-port configs; (2) one browser per lane/file with a fresh context per case/route, keeping one real launch-failure and isolation case per lane; (3) no desktop extensions in test browsers (bundled headless shell or --disable-extensions and a clean flag set), one real-Chrome smoke lane for codecs; (4) traces/screenshots only where a test asserts them, diagnostic recording off on passing runs (rerun to record); never remove rendering an assertion needs; (5) cap browsers per lane (site-nav 10 -> pool) after the isolation audit.
Reason: thousands of Chrome processes come from launch churn and per-lane fan-out, not from what the tests prove. Accepted cost: a failure that passes on rerun leaves no recording.
Foreclosed: --single-process, renderer-process limits, real-GPU ANGLE, shorter timeouts.

Amended 2026-10-13 (operator "1a | 2a | 3a", 2a; then "all"): add "a killed test run leaves no browser behind". Evidence (A, 20:39 local): 58 Chromium roots in akrogon.slice with parent = user systemd (runner dead), 935 processes, 608% CPU over 5 s, groups of ~9 matching site-nav's per-site launch (site-nav-e2e-run.ts:556-563). page-measure spawns Chromium with a debugging port (page-measure.mjs:309) and closes it only in `finally` (closeBrowser :392), so a killed runner leaks every browser it opened. A stopped them by PID (57 roots, anon+shmem 61.6 -> 42.8 GB); 12-28 reappeared within 20 min.
Operator 2026-10-13 ~21:15: "don't put any caps, it must not be the solution. The solution is killing idle processes, and figuring out how to make the tests better." Step (5) "cap browsers per lane" reads as a pool size inside one lane (fewer browsers per run), not a host limit.

### Excluded
Browser cost steps other than (2) for this lane: owned by browser leaves; this leaf keeps capture calls on the shared-browser API once it lands.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: each done-criterion is proven by the cheapest test at the real boundary (a real browser launch, a real lane run through the package script); no wording tests; one deliberate break per new behavior turns its test red; a removed or merged test names the test that still catches the same bug; browser flows stay Playwright or the existing page-measure path, headless, and trace only where a test asserts it (browser-cost step 4 narrows the standing "trace on" line for passing runs, operator 2026-10-13). No new proof machinery: a leaf that needs a runner or pool it lacks gets a prerequisite leaf.

## Leaf architecture
Owned: .claude/skills/dev-cf-workers-deploy/test/** and its helpers: reuse of immutable fixture, server and build inputs, and comparison-case restructuring. shared-test-browser owns browser and context lifetime and its isolation tests; this leaf consumes its capture API (B). globalThis.fetch mutation keeps fetch-mutating cases sequential.

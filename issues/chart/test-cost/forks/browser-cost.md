# Browser cost

## Question
Q1. Why does a framework check spawn hundreds to thousands of Chrome processes and burn ~8 cores, and which test changes cut that without losing what the tests prove?

### Carries
- Operator 2026-10-13, verbatim: "ok, again I need to parallelize as much as possible. But we need to look into what made these tests eat up so much of the CPU? Try to discover it with slot b and c so we can tackle from that angle as well. Maybe the tests aren't good, and need to be changed. There's no reason to spawn that many chrome processes (thousands)."
- host-test-load measurement 2: one verify:core 409 Chrome, 15.9 GB, 8.3 cores avg. always-floor Taken (top 10 lanes 77-90% of time). Live Chrome uses `--enable-unsafe-swiftshader` (software GPU on CPU), seen in ps 2026-10-13.

## Findings
Round 2026-10-13, notes slots/browser-{A,B,C}.md, merge slots/browser-merged.md, rebuttals slots/browser-rebuttal-{B,C}.md.
- "Thousands" = browser launches x 10-33 processes each, churn plus concurrency (C live: 1,475 unique Chrome pids in 5 min, 1,051 at once under 4 runs, slice 56 GB).
- test:cf-workers-deploy: new browser per captureSite (unchanged-output.ts:750), at least 60 launches per run (deploy-core.test.ts:7404-7429) (A,B,C).
- render-satellite starts 10 browsers at once (site-nav-e2e-run.ts:556-563); variant-review 19 launches up to 4 at once; variant-parity 13 (B,C).
- page-measure uses desktop /usr/lib/chromium, loading 3 desktop extensions into every test browser (C).
- Traces/screenshots on every passing run: site-nav :654/:687, emdash-kit --trace=on (package.json:25), measureOnce PNG (B,C). B: stop diagnostic recording on passing runs, never rendering needed for assertions.
- Fixed ports: sweep N=2 failed test:motion-probe on port 8177 (playwright.config.ts:21,34; serve.mjs:10 already reads PORT). Six Playwright configs carry fixed ports. Same lane in two leaves collides. Must be fixed before running checks side by side (A,B,C).
- Fixes agreed: shared browser per lane/file with fresh context per case; one port per run; desktop extensions off or bundled headless shell; recording only when needed; browser caps per lane after isolation audit (B,C order differs: B deploy first, C shared browser and launch flags first).

## Taken
2026-10-13, operator, verbatim: "1a"
All five, in order: (1) one port per check (serve.mjs, playwright configs derive baseURL and readiness URL from one allocated port; no reuseExistingServer across fixtures), audit the six fixed-port configs; (2) one browser per lane/file with a fresh context per case/route, keeping one real launch-failure and isolation case per lane; (3) no desktop extensions in test browsers (bundled headless shell or --disable-extensions and a clean flag set), one real-Chrome smoke lane for codecs; (4) traces/screenshots only where a test asserts them, diagnostic recording off on passing runs (rerun to record); never remove rendering an assertion needs; (5) cap browsers per lane (site-nav 10 -> pool) after the isolation audit.
Reason: thousands of Chrome processes come from launch churn and per-lane fan-out, not from what the tests prove. Accepted cost: a failure that passes on rerun leaves no recording.
Foreclosed: --single-process, renderer-process limits, real-GPU ANGLE, shorter timeouts.

Amended 2026-10-13 (operator "1a | 2a | 3a", 2a; then "all"): add "a killed test run leaves no browser behind". Evidence (A, 20:39 local): 58 Chromium roots in akrogon.slice with parent = user systemd (runner dead), 935 processes, 608% CPU over 5 s, groups of ~9 matching site-nav's per-site launch (site-nav-e2e-run.ts:556-563). page-measure spawns Chromium with a debugging port (page-measure.mjs:309) and closes it only in `finally` (closeBrowser :392), so a killed runner leaks every browser it opened. A stopped them by PID (57 roots, anon+shmem 61.6 -> 42.8 GB); 12-28 reappeared within 20 min.
Operator 2026-10-13 ~21:15: "don't put any caps, it must not be the solution. The solution is killing idle processes, and figuring out how to make the tests better." Step (5) "cap browsers per lane" reads as a pool size inside one lane (fewer browsers per run), not a host limit.

## Proof: Playwright launch flags
2026-10-13 21:50 local, A. Command: `bun ./.hs-proof.mjs` from the framework root (scratch script, removed after): `chromium.launch()` from @playwright/test 1.63.0 (package.json:242), default options, identity = local user ivan, no secrets. Read the launched root's /proc cmdline, opened a page, ran `canPlayType('video/mp4; codecs="avc1.42E01E"')`, closed the browser.
Observed: Chromium 153.0.8010.12, executablePath ~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome (resolved by Playwright, not hard-coded), 1 browser root, `--disable-extensions` present, H.264 canPlayType "probably". Cleanup: browser closed, scratch script removed.
Limits: does not prove headless-shell vs full-Chromium choice for each lane, real codec playback (canPlayType only), or launch flags of page-measure's own spawn path.

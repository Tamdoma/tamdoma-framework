# Design: nav-proof

## Binding decisions, verbatim

### CPU, not caps (operator, 2026-10-14)
"No caps at all" / "I dont want any slowdowns." / "The solution is to never allow the tests to take up so much CPU, thats crazy."
Reason: the host has no CPU cap (akrogon.slice CPUQuota infinity) and three concurrent verifies drove load past 60, turning timing-sensitive tests red. The fix is less work per test run.
Foreclosed: a verify lock, a run permit, CPU quotas, longer timeouts, fewer parallel lanes.

### Old tests are suspect (operator, 2026-10-14)
"Keep in mind, these tests were done a long time ago with older LLMs, I'm sure their architecture is bad, ninefficient and not very useful." / "I agree with all these, but we need to go even deeper"
Reason: much of the CPU is tests re-running other tests, copying whole trees, rebuilding the same fixture, or driving a browser where a file read proves the same thing.
Rule that follows: delete before rewriting, rewrite before adding. Keep every assertion that catches a real regression nothing else catches.

### No blueprint test level, no selector (D9, operator "Ok, lets go with all your recommendations", 2026-10-14)
Consultants B, D and E all measured that blueprints do not partition the code (the three website blueprints share one 22-23 skill set, 41-44% of source is shared, 62-66% of recent commits touch shared code, 237 cross-skill import lines with cycles). A selector was tried and removed (946 s median against 500 s for the full run).
Foreclosed: a blueprint-level suite, a changed-path test selector, a periodic main run.

### Leaf runs cheap, merge runs the full verify once (D10, same approval)
Framework issues/config.yaml: `checks: {cheap: bun run framework:verify:cheap}`, `merge_checks: {verify: bun run framework:verify}`, `merge_covers: [cheap]`. A leaf proves its own criteria with its own lanes through `akrogon run-check`. Merge runs the full verify once on the final tree.

### Cuts approved (D11, same approval)
C1 render-satellite, C2 hooks selftest, C3 fixture installs, C4 compiled-schema reuse, C5 deploy gate-wiring captures; A1 tests that re-run other tests, A2 review-round proof and replay harnesses, A3 browser matrices, A4 tests of the test runner, A5 prose-wording tests. A6 (deleting skills no blueprint uses) is a separate operator decision and is excluded from every leaf.

### Evidence
Baseline numbers in each brief come from one sequential per-lane run on framework main 65c6a36e0, idle host, 2026-10-14 (bash `time`, CPU-s = user + sys). Shell time misses detached children (workerd, reaped browsers), so lanes with detached children use wall time. Per-file hooks times come from the junit report of the hooks:selftest command (`bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests`), summed per file. A "selftest timings run" in a brief means that command.

## Standing design

Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How it applies here:
- The product is the test code and the cost of running it. A test change is proven by the behavior it still catches, not by its existence.
- Delete before rewriting. For each deletion, name the remaining test that still catches the same bug. If nothing catches it, say why the coverage was worthless. Judge the deletions as one batch.
- A rewritten test shows one deliberate break turning it red, reverted after. A product fix (for example a skipped encode or a cached validator) shows its test failing before and passing after.
- Keep real boundaries: real browser, real process, real ffmpeg or real build. Use each one once, where it is the only place the failure shows. Do not mock what the deleted test exercised for real.
- No new machinery. Do not add a runner, pool, cache service, lock or selector. Use the existing helpers and plain module-level reuse.
- Prove cost with a before and after run of the same command at whatever load the host has, recorded in the report with the command, the 1-minute load and the numbers. A complete green run under its cap passes. A run over its cap is rerun once and the better complete run is judged; still over is red, with both runs recorded. Shell `time` misses detached children, so lanes that spawn workerd or reaped browsers are judged by wall time.
- Leaf checks run `cheap`. A leaf changing hooks tests also runs `hooks:selftest` through `akrogon run-check`. The merge runs the full verify once.

## Leaf architecture
Owned: `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts`, `site-nav-e2e.test.ts`, `chrome-copy-e2e-run.ts`, `chrome-copy-e2e.test.ts`, `contact-page-e2e.test.ts`, `contact-page-e2e.fixtures.ts`, and test-only helpers they import.

Interfaces: the focused measurement uses the existing `page-measure.mjs` exports and `launchIsolatedBrowser`/`closeBrowser`, or Playwright through `launchTestBrowser` (browser-owner contract, `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` adoption check). It measures only the five facts, not the full default capture. One browser per run, one context per site, as today.

Evidence (consultants, 2026-10-14): B cpu F1 "Replace this combined proof with focused real-browser navigation checks covering the distinct header variants and behaviors. Keep target selection, rerender hashes and untouched-peer checks over the full network without recapturing it." E load R1 measured about 7,000 blepsis process boots per verify, mostly here. Tracing is already off unless `TAMDOMA_DIAGNOSTIC_RERUN=1` (`site-nav-e2e-run.ts:655`); keep that.

The second render stays a real render (B review H4). A hash comparison alone cannot catch a renderer that changes bytes on its second call. Keep a bounded rerender, for example of one changed site and one untouched peer, that exposes the three criterion 3 failures, with no browser audit of the rerendered output. `site-nav-e2e.test.ts` alone uses 544 CPU-s, so cut its stage 6 capture first. Profile with `bun test <file>` under `time`.

Excluded: `page-measure.mjs` and `satellite-site-capture.ts` product behavior (the production capture keeps every measurement), blepsis (separate repo; an in-process blepsis client is a later decision), `variant-geometry.test.ts`, the favicon, photo and run-render-sites tests (render-fixture-once owns those).

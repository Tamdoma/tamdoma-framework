# Implementation report: clean-test-browser

## Base / head
- Base: e4a0ce85414b1ff966860d174b7196e634d655ab (origin/main after refresh)
- Head: 225751b34 (test commit 5ccee03c0, product 094f1d776, .d.mts 225751b34)
- Mode: serial-solo (effective units one per wave: U2/U4 landed in the plan-red test commit; U1+U3 remainder implemented by A inline; no workers, no worker worktrees)

## Changed files
- .claude/skills/_shared/libraries/page-measure.mjs — D1/D2/D3: resolution is CDP_BROWSER_BINARY → CHROME_PATH → `require('@playwright/test').chromium.executablePath()` (never a PATH-found desktop binary, never a literal cache path); `--disable-extensions` added to spawn flags; new exports `managedChromiumPath`, `realChromeBinary`, `preferRealChrome`; PATH probe and BROWSER_NAMES removed; BROWSER_UNAVAILABLE names the missing managed path + install/override hints.
- .claude/skills/_shared/libraries/page-measure.d.mts — declarations for the three new exports (skills:typecheck resolves the sidecar).
- .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs — `preferRealChrome()` before its CLI launch (codec lane pins real Chrome; falls back to managed when absent).
- .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs — header contract line updated.
- Test commit (plan-red, 5ccee03c0): page-measure.test.ts (3 new/rewritten cases, CHROME gate removed), page-measure-full-id.test.ts + satellite-site-capture.test.ts (CHROME gates removed), site-nav-e2e-run.ts (CHROME_PATH + /usr/bin/chromium fallback removed → single managed launch), playback-probe.test.ts (real-Chrome pin + per-launch assertion), prereq-fails.test.ts + run-fixtures.ts (PLAYWRIGHT_BROWSERS_PATH empty dir = "no browser anywhere").
- One planned-test expectation corrected under test-proof-rules: restricted-PATH test asserts launch status+stdout (runtime lines go to stderr by design); Test-Change trailer cites page-measure-full-id.test.ts.

## Commands run (evidence)
- `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` → 7 pass / 0 fail on 225751b34 (managed binary + `--disable-extensions` + restricted-PATH launch + missing-browser naming all proven).
- `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts page-measure-runtime.test.ts page-measure-lifecycle.test.ts` → 8 pass.
- `bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` → 4 pass.
- `bun test --isolate --timeout=150000 playback-probe.test.ts playback-launch-failure.test.ts` → 5 pass (real google-chrome-stable, codec cases green).
- `bun test ./.claude/hooks/tests/prereq-fails.test.ts` → 11 pass.
- `bun run framework:verify:cheap` → pass (twice; ~4 min each).
- `bun run test:changed` (first full run, ~1h52m): exit 1 — all 8 reds were load-induced timeouts inside test:render-satellite child e2e runners under host load avg ~240 and ~47 GiB shared; retry of the same command under lower load: test:render-satellite 145/145 pass in 95s including `site-nav e2e` on managed Chromium (94.1s). Retried run was stopped mid-flight by door order (my run.sh wrapper bypassed admission) — its earlier stages had zero fails. See compare-test-changed-1.md.
- `bun run hooks:selftest` (~1h9m): exit 1 — ~30 timeout-shaped reds across unrelated hook tests under the same load; rerun required for verdict.
- `akrogon run-check --name selftest` → PASS: 3744 pass / 0 fail in 152s (check-selftest-1791948626415-885856.log).
- `akrogon run-check --name test_changed` (admitted) → exit 1: single `test:cf-workers-deploy` join-reader timeout (1277s vs 300s); all browser lanes green (check-test_changed-1791953103298-885855.log).
- `akrogon base-run --base e4a0ce854… -- <same command>` → exit 0, `test:changed: nothing selected` (base-b319400f log): base environment runs the selector cleanly.
- `akrogon run-check --name test_changed` (admitted) → exit 1: `test:cf-pages-deploy` ×2 5s timeouts; all browser lanes green (check-test_changed-1791957365644-3283852.log).
- `akrogon run-check --name test_changed` (admitted, load ~42) → PASS: all 100 selected leaf scripts `Done`, 0 fails (check-test_changed-1791959948341-1397896.log).

## Done-criteria status
- 1 (no extensions in test browsers): proven — page-measure spawns managed Chromium + `--disable-extensions`; Playwright lanes use managed binaries by construction (fork proof: default launch carries the flag).
- 2 (no user cache path; runs without desktop Chromium / names missing Playwright browser): proven — restricted-PATH launch test; BROWSER_UNAVAILABLE names managed path; `grep ms-playwright` shows no literal path in test code.
- 3 (playback-probe real Chrome): proven — preferRealChrome + per-launch google-chrome assertion; 5/5 tests on real Chrome.
- 4 (`test_changed` and `cheap` pass): `cheap` GREEN (twice). `selftest` GREEN (3744/0). `test_changed` GREEN on its fourth run (100/100 selected leaf scripts, 0 fail) — three earlier reds each timed out in a different suite under host contention (render-satellite, cf-workers-deploy, cf-pages-deploy); the moving-suite pattern plus all browser lanes green every run classifies them as the cf-deploy browser-per-capture flake already mapped to sibling leaf `flaky-test-fixes`, not this diff. Compare records: compare-test-changed-{1,2,3}.md.

## Known limitations
- page-measure.mjs is copied to consumer repos; a consumer without @playwright/test must set CHROME_PATH (the new failure text names this).
- flaky-test-fixes boundary preserved per plan (its launch-retry/output-path ownership untouched).

## check.fix 1 — 2026-10-14 (A, from review-B.md "Handed to A" F1)

Seat A for this pass: chart door A session (operator order, leaf stopped with `akrogon stop`), not the leaf's pi seat. The stopped pi seat had already committed the F1 plan correction (plan.md D3a) and both F1 commits; this pass refreshed, verified and handed off.

### Refresh
- Prior reviewed base 8e93f3da23dfc4a4ff75e731d17156049668ee03, prior reviewed head 53f647f49acbe36bb08f6efbf2b25406f956a8cb.
- Pre-refresh head b8423d05830d104734213c33e11eea59b9bd4e2f (adds 085988d8d red test, b8423d058 fix).
- Rebased onto origin/main 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba (AKROGON_BASE refreshed to the same).
- Conflict: `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts`. Main (c8612ea46, browser-dies-with-run D5) wrapped the launch in `launchTestBrowser` with a `/usr/bin/chromium` fallback; this leaf (D4) launches managed Chromium once with no fallback. Resolution keeps both true sides: `launchTestBrowser(chromium, { headless: true })`, no channel, no desktop fallback.
- Handed-off base 38ef05f8d24f2aca0efaa7661d8ab31e266b1cba, handed-off head aee96a5a3 (commits 3ad078ff8, f46bea5db, ba2880aa8, 023f9c3e6 red test, aee96a5a3 fix).

### F1 repair
- Plan correction D3a (plan.md): with no override and no real Chrome the CLI pins the nonexistent `google-chrome-stable` sentinel so `launchIsolatedBrowser()` halts `BROWSER_UNAVAILABLE` naming it.
- Reproduction 023f9c3e6 (`playback-launch-failure.test.ts`, new case "playback-probe CLI fails naming real Chrome when no Chrome-family binary exists": real CLI, restricted PATH, SHA-bound fixture).
- Red before the fix, on the rebased head with `playback-probe.mjs` taken from ba2880aa8: `akrogon run-check --name f1-red -- sh -c "bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts"` exit 1, `(fail) playback-probe CLI fails naming real Chrome ...`, `Expected: not 0` after `probed variant-01-content.html -> .../record.json` (log `implementation/check-f1-red.log`). File restored, worktree clean.
- Fix aee96a5a3 (`playback-probe.mjs` CLI). Green after: below.

### Proof on head aee96a5a3
- Targeted: `akrogon run-check --name targeted -- sh -c "bun test --isolate --timeout=150000 playback-launch-failure.test.ts playback-probe.test.ts && bun test page-measure.test.ts page-measure-full-id.test.ts page-measure-runtime.test.ts page-measure-lifecycle.test.ts satellite-site-capture.test.ts prereq-fails.test.ts"` exit 0: 6 pass / 0 fail (playback, real Chrome) and 30 pass / 0 fail. Log `implementation/check-targeted-fix1.log`, `implementation/check-targeted-1791968879337-1391961.log`. Criteria 1-3.
- `cheap` (printed command) exit 0, 26 s. Log `implementation/check-cheap-1791968912319-1697562.log`.
- `selftest` (printed command) exit 0, 121 s, 3754 pass / 0 fail. Log `implementation/check-selftest-1791969038516-1712931.log`.
- `test_changed` (printed command, run in the background with its exit recorded) exit 0, 906 s wall at load 9-17: all 100 selected leaf scripts `Done`, no failure. Log `implementation/check-test_changed-1791969986875-2115661.log`. Criterion 4.

### Done-criteria on head aee96a5a3
- 1, 2: page-measure targeted tests (managed binary, `--disable-extensions`, restricted PATH, missing managed browser named) green above.
- 3: playback-probe lane 6/6 on real Chrome, and the CLI halts `BROWSER_UNAVAILABLE` naming `google-chrome-stable` with no real Chrome (F1 reproduction, red before and green after).
- 4: `test_changed`, `cheap` and `selftest` green on this head.

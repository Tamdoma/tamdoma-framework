# Plan: clean-test-browser

Synthesis (debate off): brief + locked design, no positions. All four done-criteria trace to the fork's step 3 (issues/chart/test-cost/forks/browser-cost.md "no desktop extensions in test browsers (bundled headless shell or --disable-extensions and a clean flag set), one real-Chrome smoke lane for codecs").

## Decisions

- D1. `page-measure.mjs` binary resolution becomes: `CDP_BROWSER_BINARY`, then `CHROME_PATH` (operator overrides, unchanged, `existsSync` checked), then the Playwright-managed Chromium resolved via `require('@playwright/test').chromium.executablePath()` through `createRequire(import.meta.url)` — verified locally to resolve the repo's `node_modules` copy (1.63.0 → `~/.cache/ms-playwright/chromium-1243`), never a literal cache path. The PATH probe and `BROWSER_NAMES`/`probePath` are removed: a PATH-found desktop browser is exactly the extension-loading binary the leaf removes, so it stays available only through explicit override. Missing managed binary → `BROWSER_UNAVAILABLE: Playwright-managed Chromium not installed (<path>)… run bun playwright install chromium … or set CHROME_PATH`.
- D2. `launchBrowser` spawn flags gain `--disable-extensions`. Playwright's default launch carries the same flag (fork "Proof: Playwright launch flags" record). Foreclosed flags (`--single-process`, renderer limits, GPU) untouched; `--headless=new`, debugging port, `user-data-dir`, `TMPDIR` pin, stderr tail, and blepsis pinning all unchanged.
- D3. Export `realChromeBinary(env)` (which-probe of `google-chrome-stable`, `google-chrome`) and `preferRealChrome(env)` (sets `CDP_BROWSER_BINARY` when unset-or-empty and a real Chrome exists, returns it or null). `playback-probe.mjs` CLI and `playback-probe.test.ts` call it so the codec lane pins real Chrome everywhere; when absent the tests set `CDP_BROWSER_BINARY` to the nonexistent name `google-chrome-stable` and per-launch assert `browser.binaryPath` basename matches `/^google-chrome(-stable)?$/` — a no-Chrome machine fails naming the missing binary, never silently degrades to managed Chromium.
- D3a (check.fix correction, 2026-10-14, from review F1). The CLI's absent-Chrome step: when `preferRealChrome` returns null and no override is set, the CLI pins the same nonexistent sentinel (`CDP_BROWSER_BINARY='google-chrome-stable'`) before `launchIsolatedBrowser()` so the run halts `BROWSER_UNAVAILABLE` naming real Chrome — the codec lane never records codec results on managed Chromium. Executable check: a CLI run under a PATH with no Chrome exits non-zero and stderr names `google-chrome-stable`; covered by the reproduction test in `playback-launch-failure.test.ts`.
- D4. `site-nav-e2e-run.ts`: delete `process.env.CHROME_PATH = "/usr/bin/chromium"` (:123); stage 7 becomes `chromium.launch({ headless: true })` — one call, no fallback, Playwright picks its managed binary (headless shell, extension-less by construction).
- D5. Test files stop forcing the desktop binary: `page-measure.test.ts`, `page-measure-full-id.test.ts`, `satellite-site-capture.test.ts` drop `const CHROME … /usr/bin/chromium`, `process.env.CHROME_PATH = CHROME`, and the `if (CHROME !== undefined)` gate (tests run unconditionally on the managed browser; the `else { test.skip }` branches go too).
- D6. `page-measure.test.ts` PATH-probe test is rewritten: the "no browser resolvable" red state is `PLAYWRIGHT_BROWSERS_PATH=<nonexistent dir>` with the real PATH kept; `run-fixtures.ts` `nobrowser` case env and MISSING_PREREQ text and `prereq-fails.test.ts` `pathWithoutChrome()` get the same var so both keep simulating "no browser at all".

## Read first

- issues/chart/test-cost/forks/browser-cost.md — findings + "Proof: Playwright launch flags" (default launch already carries `--disable-extensions`, managed path resolved, not hard-coded).
- .claude/skills/_shared/libraries/page-measure.mjs:1-9 (header contract), 246-261 (`probePath`/`resolveBrowserBinary`), 303-351 (`launchBrowser`), 371-396 (`launchIsolatedBrowser`).
- .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts:123, 615-641.
- .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts + playback-probe.mjs:735-759 (CLI launch).
- .claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3051-3069, .claude/hooks/tests/prereq-fails.test.ts:52-68.
- learnings/LESSONS.md — no lesson on this mechanism; `page-measure-runtime/lifecycle` tests already cover runtime-dir and cleanup boundaries.

## Needed interfaces

- `page-measure.mjs` exports added: `managedChromiumPath(): string | null`, `realChromeBinary(env): string | null`, `preferRealChrome(env): string | null`. `resolveBrowserBinary` keeps signature, loses PATH probe. `launchIsolatedBrowser` return shape unchanged (`{runtimeDir, binaryPath, port, child}`; `child.spawnargs` already exposed).
- `@playwright/test` already a root devDependency (package.json:243); consumers without it fail `BROWSER_UNAVAILABLE` naming `CHROME_PATH` — documented in the failure hint.

## Checklist

### Wave 1

- U1 `.claude/skills/_shared/libraries/page-measure.mjs` — D1, D2, D3 + header lines 6-8 rewritten for the new resolution contract. Also update `review-variants.mjs:20-21` header (same contract text). Criterion 1 + 2.

### Wave 2 (all depend on U1's landed API)

- U2 `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` — D4. Criterion 2.
- U3 `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs`, `playback-probe.test.ts` — D3. Criterion 3.
- U4 `.claude/skills/_shared/libraries/page-measure.test.ts`, `page-measure-full-id.test.ts`, `satellite-site-capture.test.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, `.claude/hooks/tests/prereq-fails.test.ts` — D5, D6. Criteria 1, 2.

Docs: no agent or human doc affected — `browser-automation.md` documents blepsis' own resolution, unchanged; only stale header comments are rewritten inside the edited files.

## Done-criteria → proof

| # | Criterion | Test / proof command | Failure caught | Size | Rerun trigger | Red evidence |
|---|---|---|---|---|---|---|
| 1 | No test browser loads an extension | `bun test .claude/skills/_shared/libraries/page-measure.test.ts` — new test asserts `binaryPath === managedChromiumPath()` and `--disable-extensions` in `child.spawnargs`; Playwright lanes' managed binaries carry the flag per fork proof | any lane silently falling back to a desktop binary or dropping the flag | minutes | page-measure or any launch site changes | `(fail) launchIsolatedBrowser resolves Playwright-managed Chromium with extensions disabled` — `managedChromiumPath` not exported (ReferenceError) |
| 2 | No user cache path; lanes run without desktop Chromium or fail naming the missing Playwright browser | `bun test .claude/skills/_shared/libraries/page-measure.test.ts` — new restricted-PATH test (node+blepsis only, no browser) asserts launch on `managedChromiumPath()`; rewritten `BROWSER_UNAVAILABLE` test asserts the missing-Playwright path is named; `bun test .claude/skills/dev-render-satellite/test/` (test:render-satellite) runs the real lane end-to-end | a residual PATH/desktop-binary dependency; a silent generic launch failure | minutes (page-measure) / unknown (render-satellite full e2e) | same | `(fail) launchIsolatedBrowser launches with no browser binary on PATH` — `BROWSER_UNAVAILABLE`; `(fail) launchIsolatedBrowser halts BROWSER_UNAVAILABLE when the managed browser is missing` — real browser launched, status 0 |
| 3 | playback-probe stays the real-Chrome codec lane | `bun test --isolate --timeout=150000 …/playback-probe.test.ts …/playback-launch-failure.test.ts` (`test:playback-probe`) — real-Chrome pin assertion + the 4 existing codec cases pass on real Chrome | codec lane silently riding the managed Chromium | minutes | playback-probe files or page-measure change | `(fail) real recorded background controls…` — `realChromeBinary` not exported |
| 4 | `test_changed` and `cheap` pass | `akrogon run-check --name test_changed -- sh -c '…bun run test:changed'` and `akrogon run-check --name cheap -- sh -c '…bun run framework:verify:cheap'` | regressions in touched lanes | hours (test_changed selects all browser lanes via ownership `always` + unaccounted-path rule) | any leaf file changes | n/a (existing checks) |

## Open limitations

- `flaky-test-fixes` owns page-measure launch retry and review-variants scratch/Playwright output paths (its plan.md:64-72): this leaf preserves the retry/error contract and output routing; rebase + rerun its affected evidence after it lands. Boundary, not blocked-by (held disagreement C resolved per Drain rule).
- `page-measure.mjs` is also copied to consuming repos at skill-install time: a consumer without `@playwright/test` must set `CHROME_PATH` (new BROWSER_UNAVAILABLE hint names this).
- `resolveBrowserBinary` signature is unchanged but it no longer probes PATH; `run-fixtures.ts`'s MISSING_PREREQ text is updated in the same commit.

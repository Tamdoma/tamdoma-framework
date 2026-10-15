# Brief 2 — W2-U1: review-variants + variant-parity shared browsers

Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-test-browser-u2` (detached at leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there first.

## 1. Goal

Plan decisions D4 + D5 of leaf `shared-test-browser`: the `test:variant-review` self-test runs 20 cases in-process on ONE page-measure browser plus exactly ONE spawned CLI case, and `test:variant-parity`'s self-test shares ONE Playwright browser across all 13 fixtures.

## 2. Acceptance criteria

- `review-variants.mjs`: importing the module does not run the CLI (import guard: main executes only when `resolve(process.argv[1])` equals `resolve(fileURLToPath(import.meta.url))`). `run(variantsDir, planPath, outDir, statePath, deps?)` is exported and never calls `process.exit`: input errors throw `ReviewVariantsError` (exported class, `{ code }` field) with `code` `MISSING_INPUT`/`INVALID_INPUT` for today's exit-2 paths, other message failures keep code 1; the CLI catch maps those to the same exit codes/prints. `deps = { browser?, launch? }`; default `launch` is `launchIsolatedBrowser`. When `deps.browser` is provided `run` uses it and does NOT close it; otherwise it launches via `deps.launch()` and closes in `finally`.
- Per-artifact isolation: inside `run`'s artifact loop, each non-missing artifact gets `const caseBrowser = await openCaseBrowser(browser)` ... `await closeCaseBrowser(caseBrowser)` (open/close per artifact; motion and playback probes for that artifact run on the same case browser).
- `selfTest()` in review-variants: launches one shared `launchIsolatedBrowser()` before the case workers; if it throws, the self-test propagates the `BROWSER_UNAVAILABLE` error once (that is the criterion-4 behavior — do not catch-and-continue). The case named `pass` still runs through the existing `runCaseChild` spawn (unchanged argv/env/timeout handling); every other case runs in-process by calling `run(caseDir, casePlanPath(...), outDir, noState, { browser: sharedBrowser })` inside the same worker-pool (`SELF_TEST_CONCURRENCY`), capturing thrown errors into `r.stderr`-equivalent text for the existing report/log shape. `missing-browser` case runs in-process: save `process.env.CDP_BROWSER_BINARY`, set it to `/nonexistent/browser/binary`, `await launchIsolatedBrowser()` inside try/finally restore, and expect `BrowserUnavailableError` — then apply the existing missing-browser assertions (error surfaced, outDir empty) in the same `errs[]` shape.
- `self-test.log` shape stays: `=== <name> ===` + captured stderr text per case (for in-process cases the stderr text is the captured error or an empty block).
- `verify-variant-parity.ts`: `runParity(opts, deps?)` exported (it already is a top-level function — ensure `export`); `deps = { browser?, launch? }`, default `launch = () => chromium.launch({ channel: 'chromium', headless: true })`; injected browser is never closed by runParity; import guard on `main()` same rule as above (module must import cleanly under `bun -e 'await import(...)'`). `selfTest` launches one browser once and passes `{ browser }` into every fixture's `runParity` call; its launch error propagates (pre-`try`, same as today).
- Committed tests green: `variant-review-shared-browser.test.ts` (counts `page-measure: runtime /` lines: 2 on lane stderr = shared launch + missing-browser proof attempt, 1 inside self-test.log = the spawned `pass` case) and `variant-parity-shared-browser.test.ts` (child imports module, calls `runParity` with `{browser, launch: failLaunch}` on `plain-css` fixture, expects exit 0).
- All existing review-variants self-test checks still pass (the CLI self-test output format `PASS/FAIL <name> (s)` unchanged).

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` — `run()` (:168), `reviewVariant` (:104), self-test machinery `SELF_TEST_CASES` (:249), `runCaseChild` (:556), `runSelfTestCase` (:577), `selfTest` (:615), CLI tail (:655). `fail()` (:56) exits — replace with throws inside `run`; keep `fail` for `selfTest`/CLI/parseArgs.
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` — `runParity` (:169), `selfTest` (:263), `main` (:296).
- `.claude/skills/_shared/libraries/page-measure.mjs` — NEW exports `openCaseBrowser`, `closeCaseBrowser`, `launchStats`; ops accept `{...IsolatedBrowser, browserContextId}`.
- `.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts` and `variant-parity-shared-browser.test.ts` — the planned reds; read them exactly.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Sibling boundary: `flaky-test-fixes` owns `launchBrowser` retry inside page-measure and `SELF_TEST_OUT` routing — do not touch either.

## 4. Change list and needed interfaces

Owns: `review-variants.mjs`, `verify-variant-parity.ts` only.

- New imports in review-variants: `openCaseBrowser`, `closeCaseBrowser`, `BrowserUnavailableError` from page-measure.
- `ReviewVariantsError extends Error` with `code`, exported. `run` throws it where `fail(msg, 2)`/`fail(msg, 1)` lived; CLI wraps `run(...)` in try/catch: `err.code === 'MISSING_INPUT' || 'INVALID_INPUT'` → print message + exit 2, `BrowserUnavailableError` → print + exit 1, other → print + exit 1.
- `run` signature: `async function run(variantsDir, planPath, outDir, statePath, deps = {})` → `export`.
- In-process case runner: reuse `runSelfTestCase`'s result/errs shape; for in-process cases call `run(...)` directly and treat a thrown error as `{ status: 1, stderr: String(err.stack || err) }`; `expectFail`/`missing-browser`/`check` logic unchanged.
- `selfTest` acquires the shared browser in a `try`/`finally` around the worker pool and closes it after (`closeBrowser`), even when cases fail — but a launch failure propagates immediately (nothing else runs).
- verify-variant-parity: `runParity` uses `deps.browser ?? await deps.launch()`; `const own = !deps.browser;` — `finally { if (own) await browser.close(); }`. `selfTest` `const browser = await chromium.launch({channel:'chromium', headless:true})` once, `try { for fixture: runParity(opts, {browser}) } finally { await browser.close() }`.
- Header comments: one line each documenting the shared-browser contract.

## 5. Do-not, reasons and exceptions

- Do not edit test files; a red planned test with correct product code is a mismatch return.
- Do not change `runCaseChild`, `SELF_TEST_OUT`, fixture dirs, case `check()` bodies, or CLI flags/output strings — criterion 2 demands the spawned-case wiring stay.
- Do not touch `launchBrowser`, `resolveBrowserBinary`, or the `page-measure: runtime` markers in page-measure (sibling leaf + launch-count markers).
- Do not reduce the in-process cases below 19 + missing-browser, and do not drop the spawned `pass` case.
- Do not stop processes by pattern; only PIDs you start.
- Reasons restated: the lane contract (exit codes, log shape, spawn wiring) is externally tested; the shared-browser seam is exactly `deps.browser`/`deps.launch` — everything else is plumbing around it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Read the two planned tests; run `variant-parity-shared-browser.test.ts` red once (~30s) to confirm baseline. The review-variants one takes ~90s red — optional.
3. Refactor `verify-variant-parity.ts` (smaller file first): export runParity, deps bag, import guard, shared browser in selfTest.
4. Run `bun test --timeout=130000 ./.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` → green.
5. Refactor `review-variants.mjs` per section 4.
6. Run `bun test --timeout=620000 ./.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts` (~90-300s; the lane spawns the full self-test) → green.
7. `bunx biome lint` both product files → 0 errors.
8. One commit, e.g. `feat(variant-review): shared browser across self-test cases and injectable runParity`.

Advisory size: 2 files, under ~50 turns.

## 7. Commands

- `bun test --timeout=620000 ./.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts`
- `bun test --timeout=130000 ./.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts`
- `bunx biome lint .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`

## 8. Done-when, evidence and report

Green output pasted for both test files, lint clean, commit id, plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

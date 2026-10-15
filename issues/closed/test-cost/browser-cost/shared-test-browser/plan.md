# Plan: shared-test-browser

Debate: off (`debate: "no"`); synthesized directly from brief.md + design.md.

## Read first

- `.claude/skills/_shared/libraries/page-measure.mjs` — blepsis launch/op surface; `launchBrowser` (:306), `launchIsolatedBrowser` (:371), `closeBrowser` (:392), tab ops (:396-450), capture ops.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `captureSite(siteRoot, browser)` job loop; stub path (`browser === null`).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureSite` (:727-783) launches one Playwright browser per call; per-route `newContext` + `context.close()` already the fetch-cancel mechanism (:752-776).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 16 captureSite call sites; shared-browser block and new tests appended at :7985+.
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` — stage 6 per-site `launchIsolatedBrowser` (:555-563), stage 7 one Playwright launch (:636-640), context per site (:653, :686).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` — `run()` (:168), `reviewVariant` (:99), self-test machinery (:552+); 21 spawned CLI children today.
- `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts` — `runParity` launches inside (:190); `selfTest` loops 13 fixtures; unconditional tracing (recording-on-assert's leaf, not ours).
- `.claude/skills/_shared/libraries/static-http.mjs`, `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`, `package.json` lanes `test:variant-review` (:31), `test:cf-workers-deploy` (:50), `test:variant-parity` (:166), `test:render-satellite` (:201), `test:audit-design-impeccable` (:30).
- `learnings/LESSONS.md` — bun hidden-path `./` rule; `spawnSync` fixture-server deadlock (n/a: servers are in-process); leaf worktree needs `bun install` (done in this worktree).
- Sibling boundary: `issues/open/flaky-tests/flaky-test-fixes/plan.md:53,64,110-111` — it owns `page-measure.mjs` launch retry (inside `launchBrowser`) and `review-variants.mjs` `SELF_TEST_OUT` routing; preserve both, and `playback-launch-failure.test.ts` + `playback-lane.test.ts` contracts (launch vector stays `launchIsolatedBrowser`; no new selftest-lane browser imports).

## Decisions

- **D1 — Case isolation = CDP `Target.createBrowserContext`.** page-measure gains a minimal browser-level CDP client (ws URL from `GET http://127.0.0.1:<port>/json/version`, plain JSON-RPC, ~40 lines) implementing `Target.createBrowserContext`, `Target.createTarget` (with `browserContextId`), `Target.closeTarget`, `Target.disposeBrowserContext`. A "case browser" is `{ ...isolatedBrowserFields, browserContextId }`; `openCaseBrowser(browser)` creates one, `closeCaseBrowser(case)` disposes it (closing its targets). Verified live 2026-10-13: second context sees no cookie/localStorage/SW from the first; blepsis ops accept the raw-CDP full target id (daemon attaches by targetId, no pages.json entry needed — `cdp-core.mjs` `resolveFullTargetId`). Playwright lanes keep `browser.newContext()` per case — same CDP mechanism underneath. Rejected alternatives: per-case `*.localhost` hostnames (needs server/dns plumbing, weaker than contexts); clearing storage between cases (races under parallel cases); blepsis change (different repo).
- **D2 — Shared browser is a parameter, never a module singleton.** Callers hold the launch: `launchIsolatedBrowser()` once per lane stage, pass the handle down. Every op signature already takes `browser`; ops now accept `{ runtimeDir, binaryPath, port, child, browserContextId? }`. `openBlankTab` passes `browserContextId` to `Target.createTarget` when present (raw CDP) else `blepsis open_tab` (default context). `closePage` additionally `Target.closeTarget`s the tab (today `blepsis stop` only detaches the daemon — tabs leak; this also serves sibling browser-dies-with-run hygiene). `launchIsolatedBrowser`/`closeBrowser`/`launchBrowser` bodies and the `BROWSER_UNAVAILABLE`/`BrowserUnavailableError` contract are unchanged — flaky-test-fixes owns the retry inside `launchBrowser`.
- **D3 — `unchanged-output.ts` `captureSite(source, observe?, deps?)`.** `deps?: { browser?: Browser; launchOptions?: LaunchOptions }`. With `browser`, it runs on that browser and never closes it; without, it launches via `chromium.launch({ headless: true, ...launchOptions })` and closes in `finally` (unchanged default for the deploy-core.ts production callers, which switch to one shared launch for both `live` and `candidate`). Fresh `browser.newContext()` per route stays — it is the existing fetch-cancellation mechanism, not just isolation.
- **D4 — review-variants: pure `run()` + shared browser.** `run(variantsDir, planPath, outDir, statePath, deps?)` becomes pure: input errors throw `ReviewVariantsError{code}` (CLI maps `MISSING_INPUT`/`INVALID_INPUT`→2, else→1), `reviewed N variant(s)` message returns to the caller to print. `deps` = `{ browser?: IsolatedBrowser; launch?: () => Promise<IsolatedBrowser> }`, default `launchIsolatedBrowser`; `reviewVariant` opens one `openCaseBrowser` per artifact and closes it per artifact. `selfTest()` launches one shared browser (acquired once; a failure aborts the self-test with the `BROWSER_UNAVAILABLE` error once — criterion 4), runs 20 cases in-process at `SELF_TEST_CONCURRENCY` against it, and spawns exactly one CLI case (`pass`) through the existing `runCaseChild`. `missing-browser` runs in-process calling the real `launchIsolatedBrowser` with `CDP_BROWSER_BINARY` restored-scoped to the nonexistent path (asserts `BROWSER_UNAVAILABLE`, empty outDir). Import guard: module body runs `main()` only when `process.argv[1]` resolves to this file.
- **D5 — variant-parity: shared browser across fixtures.** `runParity(opts, deps?)`, `deps` = `{ browser?: Browser; launch?: () => Promise<Browser> }` (default = the existing `chromium.launch({ channel: 'chromium', headless: true })`); `selfTest` launches once and passes `{ browser }` to every fixture. Import guard as D4. Launch error still propagates immediately (pre-`try`), preserving today's fail-fast — criterion 4's "named once" shape already holds here.
- **D6 — site-nav runner counts its launches.** `site-nav-e2e-run.ts` stage 6 uses one `launchIsolatedBrowser` for all 10 `captureSite` calls (each `captureSite` opens its case browser inside). The runner reports `browser.capture_launches:1`, `browser.pw_launches:1`, `browser.capture_contexts:10` as `check()` rows; `page-measure.mjs` exports `launchStats` (`{ launches }` incremented on each successful `launchBrowser`) the runner reads. Stage 7's Playwright `chromium.launch` is wrapped in a counting lambda. `site-nav-e2e.test.ts` requires the three ids (already committed).
- **D7 — Stage accounting for criterion 1.** Named stages and their normal-path launch budget: cf-workers-deploy `deploy-core.test.ts` = 1 Playwright launch/file (beforeAll); site-nav = 2 (page-measure capture stage, Playwright interaction stage); variant-review = 2 (in-process page-measure stage = 1 shared, spawned-CLI stage = the 1 case criterion 2 keeps); variant-parity = 1. Exempt proof launches (criterion 1(B)): variant-review `missing-browser` (launch-failure proof), deploy-core `launchOptions` failure case (launch-failure proof). No lane needs an exemption for the isolation tests — they ride the shared browser.

## Interfaces for browser-lane-pool

`launchIsolatedBrowser(): IsolatedBrowser`; `openCaseBrowser(browser): CaseBrowser`; `closeCaseBrowser(case)`; `closeBrowser(browser)`; tab ops on either handle; `captureSite(siteRoot, browser)` (satellite) opens/closes a case browser per site; `captureSite(source, observe?, deps?)` (unchanged-output); `review-variants.run(..., deps)` and `runParity(opts, deps)` take `{ browser }`. Pool leaf picks pool size per lane; interface is `IsolatedBrowser[]`-compatible.

## Checklist (waves)

### Wave 1

- **W1-U1 — page-measure case browsers.** Owns `.claude/skills/_shared/libraries/page-measure.mjs` only. Adds the CDP client, `openCaseBrowser`/`closeCaseBrowser`, `browserContextId` in `openBlankTab`, `Target.closeTarget` in `closePage`, `launchStats`. Touches no launch code path. Shared test resource: blepsis/Chrome on the host (whole wave — it is wave 1's only unit).
  - Criteria: 3 (page-measure side), part of 1 (mechanism).

### Wave 2 (all depend on W1-U1's exports; disjoint paths, ≤3)

- **W2-U1 — review-variants + parity.** Owns `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`, `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`. Header comments updated to the new browser model. Criteria 2, 4 (this lane), part of 1.
- **W2-U2 — deploy capture.** Owns `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` and the two production `captureSite` call sites in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (:1635-1636 → one shared launch). Criteria 1, 4 (deploy lane).
- **W2-U3 — site-nav capture stage.** Owns `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` (stage 6 shared browser + counter rows) and `.claude/skills/_shared/libraries/satellite-site-capture.ts` (per-site case browser inside `captureSitePages`). Criteria 1 (site-nav stage 6), 3 usage side.

### Docs

One line each: `page-measure.mjs` header contract comment (case-browser lifecycle); `satellite-site-capture.ts` header (caller may hold one launch across sites); `unchanged-output.ts` header (browser injection contract); `review-variants.mjs` header (one launch per run + case browsers); `verify-variant-parity.ts` header (shared browser in self-test); `site-nav-e2e-run.ts` stage-6 comment rewrite (10→1 launch). No SKILL.md changes — no dispatched contract changes; `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` invokes the CLI (unchanged flags), needs no edit.

## Proof map

| Criterion | Test / command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (deploy file) | `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — "captureSite runs on the injected browser..." + all adapted captures | a second `chromium.launch` anywhere in the file's normal path | minutes | captureSite/unchanged-output/deploy-core edits |
| 1 (site-nav) | `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` — outer asserts `browser.capture_launches:1`, `browser.pw_launches:1`, `browser.capture_contexts:10` | per-site launches, second Playwright launch | hours (full lane) | site-nav-e2e-run, satellite-site-capture, page-measure edits |
| 1+2 (variant-review) | `bun test ./.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts` — `{inProcessLaunches:2, spawnedLaunches:1}` (attempt lines; 1 normal + 1 exempt proof in-process) | per-case browsers; extra spawned CLI children | minutes | review-variants.mjs edits |
| 1 (variant-parity) | `bun test ./.claude/skills/test-audit-design-impeccable/test/variant-parity-shared-browser.test.ts` — imported `runParity` green on `plain-css` with launch unreachable | a per-fixture or hidden second launch | seconds–minutes | verify-variant-parity.ts edits |
| 3 (playwright) | deploy-core.test.ts — "two contexts on the shared browser..." (cookie/localStorage/SW same-origin, second context blind) | contexts sharing state on one browser | seconds | unchanged-output / test edits |
| 3 (page-measure) | `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` — same triple through real blepsis ops; post-close target drain | cookie bleed (verified real: host cookies cross ports), context leaks | seconds | page-measure.mjs edits |
| 4 (variant-review) | variant-review-shared-browser.test.ts case 2 — poisoned `CDP_BROWSER_BINARY`: exit≠0, exactly one `BROWSER_UNAVAILABLE` | per-case launch noise | seconds | review-variants.mjs, page-measure.mjs |
| 4 (deploy) | deploy-core.test.ts — "captureSite rejects once with the launch error..." via `launchOptions.executablePath` | per-route/per-case launch errors | seconds | unchanged-output.ts |
| 5 | `akrogon run-check` `test_changed` and `cheap` (as configured) | regressions across all lanes | hours | any leaf code edit |

Intended reds recorded at plan.synthesis (see below); no whole-suite requirement added beyond the brief's own lane scripts — `test_changed` runs the four named lanes because their ownership entries are `always`.

## Committed-red evidence (pre-product, 2026-10-13)

- `page-measure-case-browser.test.ts`: `TypeError: pageMeasure.openCaseBrowser is not a function` (1 fail).
- `variant-parity-shared-browser.test.ts`: child exits 2 — module runs `main()` on import / `runParity` not exported.
- `deploy-core.test.ts` (filtered): "injected browser" — `launchSpy` called once (browser ignored); "rejects once with the launch error" — got `asset fetch failed ... ECONNREFUSED` (launchOptions ignored, real launch succeeded).
- `variant-review-shared-browser.test.ts` (in `bun test ./.claude/skills/test-audit-design-impeccable/test/`): `{inProcessLaunches:0, spawnedLaunches:20}` (attempt lines after marker fix); criterion-4 case `{reports:0}` (19 per-case failures, none surfaced once at lane level).
- `site-nav-e2e.test.ts` (in `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`): `Expected to contain: "browser.capture_launches"` — runner emits no counter ids today (146 tests, 2 fails, both intended reds).
- `deploy-core.test.ts` full lane run: 279 tests, 277 pass, only the two new boundary cases fail (adapted captures green — they keep launching through the current default until product lands).
- `bun run framework:verify:cheap` (content of `cheap`): exit 0, all rows pass (initial run found one lint error in the new deploy test, fixed by b9368a144). `akrogon run-check` wrappers for `cheap`/`test_changed` were queued behind the repo-wide run permit held by leaf `technical-pack-selection`; they record results when the permit frees. The four named lanes' test content ran directly above; every failure is a planned red.

Restart boundaries: the long proofs are `test_changed` (`bun run test:changed`, hours; rerun whole), the render-satellite lane (site-nav e2e is a single ~2.6 min test inside it; rerunnable as the one lane), the audit lane's review-variants test (~1.5 min child runs), and `deploy-core.test.ts` capture tests (~5-6 s each). No partial-state teardown is needed between retries — every proof creates its own servers and temp dirs.
- Green by design (mechanism already true): "two contexts on the shared browser..." — Playwright contexts isolate state today.

## Boundaries and limitations

- Preserved limitation: `blepsis` ops have no context argument; isolation is created by page-measure through raw CDP on the same browser — Playwright `newContext` is the same CDP primitive, so semantics match.
- flaky-test-fixes (check.repair) owns `launchBrowser` retry and `SELF_TEST_OUT` routing — this plan changes neither; if it lands first, rebase and rerun `page-measure-case-browser`, `playback-launch-failure`, `playback-lane`, and the two variant-review lane tests.
- `run()` (review-variants) converts `fail()` exits to thrown coded errors; CLI-visible exit codes are preserved (2 usage/input, 1 everything else). `self-test.log` format is kept (spawned-case stderr sections); in-process cases have no child stderr (they write a one-line note in place of the captured stderr block so the log stays parseable).
- `bun:test` `beforeAll`/`afterAll` are used (already imported pattern elsewhere); the shared browser is file-scoped, so parallel bun test processes (render-satellite `--parallel=4`) get one browser per file — matching the criterion's per-file budget.

## check.fix repair addendum (2026-10-14)

- **D8 — review-variants self-test repairs (review-A F1, F2).** The `missing-browser` proof case runs serially outside the `SELF_TEST_CONCURRENCY` worker pool: its `process.env.CDP_BROWSER_BINARY` mutation must never overlap another case's `runCaseChild` spawn (the `pass` child captures the live `process.env` object at spawn) or an in-process launch. In-process cases keep the pre-refactor per-case deadline: the `run(...)` call races a `c.timeoutMs ?? SELF_TEST_TIMEOUT_MS` timer that produces the same `timed out after Ns` failure the child path reports; the overdue case work is detached so a late rejection cannot fail the lane harness.
- **D9 — variant-parity lane budget check (review-B F1).** `variant-parity-shared-browser.test.ts` gains a second case at the real lane boundary: an in-process child monkeypatches `chromium.launch` with a counting wrapper, imports `verify-variant-parity.ts`, calls the now-exported `selfTest` against `test/variant-parity-fixtures/`, and asserts exactly 1 launch across the whole fixture loop. Removing `{ browser }` from the selfTest `runParity` call raises the count to 14 (1 shared + 13 fixture launches) and turns the test red — demonstrated deliberate break recorded in the report. `selfTest` gains `export`; no behavior change.
- Plan-correction checks: D8 repair verified by `bun run test:variant-review` (self-test green, `missing-browser` + `pass` rows still PASS); D9 verified by the new parity case and the recorded deliberate break.

## check.fix repair addendum 2 — case timeout cancellation (review-B F3, 2026-10-14)

- **D10 — a timed-out in-process case is cancelled and joined, not detached.** `runSelfTestCase` passes an `AbortSignal` in `run()`'s deps. `run()` registers the abort to `closeCaseBrowser(caseBrowser)` (dispose is idempotent at the CDP layer; teardown ordering inside `run` stays its `finally`). On deadline the signal aborts, then `runSelfTestCase` awaits the losing `run()` promise for up to `TEARDOWN_GRACE_MS` (90s, comfortably above any single op's `OP_TIMEOUT_MS`) before the `finally` deletes the setup dir and the worker takes the next case. Grace expiry adds a `teardown timeout` failure to the case's errs — browser resources are already freed because context disposal is the abort action.
- **Executable check (regression):** `variant-review-timeout-teardown.test.ts` spawns a child that launches one browser, calls the now-exported `runSelfTestCase` on a `setup()` fixture with `timeoutMs: 1500`, then polls `GET /json/list` for 20s asserting zero `page` targets and that the case's errs report `timed out`. On the detached-race head the orphaned run opens a tab after the case returns (red); with D10 the abort disposes the context so no page target ever appears post-return (green).

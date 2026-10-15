# Brief 1 — W1-U1: page-measure case browsers

Worktree: `/home/ivan/.akrogon/worktrees/framework/shared-test-browser-u1` (detached at leaf HEAD). Run `bun install --frozen-lockfile --backend=copyfile` there before tests.

## 1. Goal

Plan decisions D1 + D2 of leaf `shared-test-browser`: give `page-measure.mjs` a case-browser primitive — a CDP `Target.createBrowserContext` per case on one shared `launchIsolatedBrowser` — so wave-2 callers can share one browser process across cases with full cookie/storage/service-worker isolation.

## 2. Acceptance criteria

- `openCaseBrowser(browser)` returns a handle `{ runtimeDir, binaryPath, port, child, browserContextId }`; every existing exported op (`openBlankTab`, `navigateTab`, `openPage`, `closePage`, `setViewport`, `evalOnPage`, `activateTab`, `measurePage`, `capturePage`, `captureMenuOpen`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`) works unchanged on either an `IsolatedBrowser` or a case handle.
- `closeCaseBrowser(case)` disposes the context; `GET /json/list` on the port afterward shows zero `type:"page"` targets from it.
- State written in one case (cookie, localStorage, service worker) is invisible to the next case on the same origin.
- `launchIsolatedBrowser` leaves no startup `about:blank` page target behind (close it once launch succeeds), and `closePage` actually closes the tab target (today `blepsis stop <target>` only detaches its daemon; the tab survives).
- `export const launchStats` (mutable object, e.g. `{ launches: 0 }`) increments once per successful `launchIsolatedBrowser` launch.
- `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` (committed, red) goes green. You write/edit no test; a wrong expectation is a mismatch return.

## 3. Read-first list

- `.claude/skills/_shared/libraries/page-measure.mjs` — the file you own; `launchBrowser` (:306), `launchIsolatedBrowser` (:371), `closeBrowser` (:392), `activateTab` (:404), `openBlankTab` (:419), `closePage` (:444), `bc`/`bcOk` (:274-288), `makeRuntimeDir`.
- `.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts` — the planned red test; read it exactly (handle shape is duck-typed via `CaseBrowserLike`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Live-verified facts (2026-10-13, same host): Chrome's `Target.createBrowserContext`/`disposeBrowserContext` work over the browser ws endpoint from `GET http://127.0.0.1:<port>/json/version` → `webSocketDebuggerUrl`; a `Target.createTarget {url:'about:blank', browserContextId}` id is a full 32-hex target id that all `blepsis` ops accept (daemon attaches by id); blepsis ops have no context parameter, so tabs in a case must be opened via raw CDP, not `blepsis open_tab`; `Target.createBrowserContext` isolates cookies, localStorage AND service workers on the same host (verified empirically — this is the mechanism Playwright `newContext` uses).

## 4. Change list and needed interfaces

Only file: `.claude/skills/_shared/libraries/page-measure.mjs`.

- Add a minimal browser-level CDP client (~40-60 lines): lazy `fetch(port + '/json/version')` → `webSocketDebuggerUrl`, `new WebSocket(url)` (Node 22+ global), JSON-RPC by incrementing id, promise per request, request timeout `OP_TIMEOUT_MS`, close ws after each call or per operation. Per-call connection is fine and simplest (operations here are infrequent: open/close context, create/close target).
- `export async function openCaseBrowser(browser)`: `Target.createBrowserContext` → return `{ ...browser, browserContextId }`.
- `export async function closeCaseBrowser(caseBrowser)`: `Target.disposeBrowserContext {browserContextId}`; tolerate only "context not found" (already disposed), propagate other errors.
- `openBlankTab`: when `browser.browserContextId` is set use CDP `Target.createTarget {url:'about:blank', browserContextId, background:false}` and use the returned `targetId` (skip `blepsis open_tab`); still `await activateTab(browser.port, target)`. Otherwise unchanged (`blepsis open_tab`).
- `closePage`: keep `bc stop <target>` (detaches the daemon) and then CDP `Target.closeTarget {targetId}`; tolerate "target not found", propagate other errors.
- `launchIsolatedBrowser`: after the successful `list_tabs` pin, close the startup `about:blank` page target (find it via `GET /json/list`, `Target.closeTarget`; tolerate absence). Also increment `launchStats.launches` on success. Do NOT touch retry/error paths — sibling leaf `flaky-test-fixes` owns `launchBrowser` retry.
- Header comment: extend the contract line to name case browsers (`openCaseBrowser`/`closeCaseBrowser` per case on one shared launch).

## 5. Do-not, reasons and exceptions

- Do not edit any test file; a red planned test with correct product code is a mismatch return with evidence.
- Do not change `launchBrowser`'s spawn args, `resolveBrowserBinary`, error diagnostics, the `BROWSER_UNAVAILABLE` contract, or the runtime-dir removal lines `page-measure: runtime ...` / `runtime removed ...` (tests count these markers; flaky-test-fixes owns retry inside `launchBrowser`).
- Do not add dependencies or a ws package; global `WebSocket` and `fetch` are present (Node 22+/bun).
- Do not touch other callers' files; wave 2 does that.
- Do not stop processes by pattern; only PIDs you started.
- Reasons restated: the marker lines and launch contract are external test + sibling-leaf surface; blepsis cannot address non-default contexts, so context-bound tabs go through raw CDP on the same browser, which is why the client exists at all.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Re-read the planned test; run it red once to confirm baseline (`bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts`).
3. Add the CDP client + `launchStats` + case-browser ops per section 4 (criteria 1-5).
4. Run the test; iterate until green (it takes ~1-5 s and launches a real Chrome via blepsis — requires DISPLAY unset; headless launch is internal).
5. Also run `bun test --timeout=30000 ./.claude/skills/test-audit-design-impeccable/test/playback-launch-failure.test.ts ./.claude/hooks/tests/playback-lane.test.ts` to confirm the launch contract is unbroken.
6. Commit one commit on the worktree HEAD, message `feat(page-measure): case browsers via CDP Target.createBrowserContext` (or similar), no Test-Change trailer needed (product file only).

Advisory size: 1 file, under ~30 turns.

## 7. Commands

- `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/page-measure-case-browser.test.ts`
- `bun test --timeout=30000 ./.claude/skills/test-audit-design-impeccable/test/playback-launch-failure.test.ts ./.claude/hooks/tests/playback-lane.test.ts`
- `bunx biome lint .claude/skills/_shared/libraries/page-measure.mjs` (0 errors; warnings only if pre-existing)

## 8. Done-when, evidence and report

Green test output pasted, lint clean, commit id, plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

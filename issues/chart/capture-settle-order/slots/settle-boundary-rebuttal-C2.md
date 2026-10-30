# Settle-boundary rebuttal, slot C

## 1. Stale flag on the intercepted main document: none on B's direction; my C mechanism and option (b) are withdrawn

The merge leaves this as an open difference needing a failing trace (its Q3/Q4). It is closed structurally, in B's favour, for an http(s) main document under `context.route("**/*")`:

- Chromium cannot commit that document before the route handler fulfils it. Playwright only starts route handling inside `FrameManager.requestStarted`, after dispatching the `request` event, and a navigation request is dispatched even when other network events would be filtered. So `docNavSinceFramenav` is set client-side before any fulfilment, response, commit or `framenavigated` can exist. Evidence: better-than-training · installed Playwright 1.63.0 `coreBundle.js`, sections `FrameManager.requestStarted` and the BrowserContext dispatcher `Request` listener · inspected 2026-10-30. Capture side: better-than-training · `unchanged-output.ts`, sections `captureRoute.handle`, `onRequest`, `onFramenav` · inspected 2026-10-30.
- My (b) is not a weaker option, it is void. `invoke` is not an earlier or independent signal: Playwright pairs `Fetch.requestPaused` with `Network.requestWillBeSent` and only then calls `requestStarted`, which emits `request` before route handling. Moving `pending` into `invoke` removes no lag, so C P1's "removed by (b)" is false and the merge should not list (b) under Q1 options. Evidence: better-than-training · installed Playwright 1.63.0 `coreBundle.js`, sections `CRNetworkManager._onRequestPaused`, `_onRequestWillBeSent`, `_onRequest` · inspected 2026-10-30.
- Consequence the merge does not state: `readyState` and `waitForLoadState("load")` then repair only this closed path. Either may be tidier code, but neither is a fix for the retained reds.

## 2. Removing the late load-handler request within the stated limits: nothing

None on the merge's mechanism statement. I disagree with it still presenting the loaded-source changes as Q1 answers to that mechanism.

Every Node-side signal for a started request arrives through the same paired `requestStarted` path above, and `readyState`/`waitForLoadState` say nothing about a request started in the renderer whose network events are still in flight to Node. `waitForLoadState("networkidle")` is not an escape: it is the same paired-event accounting behind a 500 ms timer. Evidence: better-than-training · installed Playwright 1.63.0 `coreBundle.js`, section `Frame._startNetworkIdleTimer` · inspected 2026-10-30.

The only causal shape that removes the class is a barrier that itself travels the network/Fetch path after load (a sentinel request from the page whose paired arrival at Node orders it after earlier requests) or in-page recording of request starts. Both are new machinery, and a sentinel also has CSP and cross-session holes. Evidence: model-knowledge · CDP session ordering and page CSP behaviour · 2026-10-30. So under "no stress harness, no new machinery, no wider timer" the honest leaf choices are: allow that machinery, or keep the 100 ms quiet window as a stated residual bet. A leaf that only swaps the loaded source must not claim to fix the retained reds.

## 3. Red-first: no faithful one a leaf can turn green under those limits

My C Q2 conflated retained red run ids with a red-first test; the merge is right that they are bug evidence, not a test, and my loaded-loop proposal is withdrawn (operator stop, non-deterministic).

One correction to the merge's absolute wording: a deterministic red is writable with test-side delay only, because the existing case already spies `newContext`, receives the page and wraps `page.goto`; the same points can hold both the `request` listener and the route handler for `/loaded.txt` past the quiet window while load and page tasks proceed. That is red on today's code and does not model the forbidden document order from point 1. Evidence: better-than-training · `deploy-core.test.ts`, section "capture waits for the current document load after a previous document loads during goto" · inspected 2026-10-30.

It still does not count as a usable red-first here. It delays delivery downstream of Playwright's pairing point, so even a sentinel barrier ordered by that pairing fails it. It can only be turned green by fixing a later delivery lag, not the browser-to-Node lag in the retained reds. So: usable to prove the quiet window is a bet, not to drive an in-limits leaf. Under the stated limits the leaf has only the retained red ids plus the existing two cases as regression guards under normal merge verify. Evidence: better-than-training · installed Playwright 1.63.0 sections in point 1 · inspected 2026-10-30.

## Rest

None. Measurement, rejected options, and my two open questions are merged as written.

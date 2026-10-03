# Design: capture-asset-bytes

## Binding decisions, verbatim
From `issues/chart/capture-hang/forks/capture-bounds.md`, Taken, operator 2026-10-02 "1a, 2a, 3b,":
- Q2 2a: one fix leaf in this chart. A failed body read rejects the capture naming the URL, redirects are skipped by status rather than by a catch-all, asset bytes cannot come back empty because page code consumed them, and a fixture whose `fetch().blob()` asset changes must fail the comparison. The byte source is the next fork (asset-bytes). Reason: G1 and G2 silently weaken the loaded-asset guarantee (offer-join-deploy design.md:9,93), and G2 is probed on our pin. Foreclosed: 2b separate seed, 2c accept.
- Q3 3b: server cleanup order is dropped. Reason: no failure was traced to it. Foreclosed: 3a.

From `issues/chart/capture-hang/forks/asset-bytes.md`, Taken, operator 2026-10-02 "1b":
- Q1 1b: intercept each network request, `route.fetch` it once (redirects off, `timeout: 0`), hash that buffer, fulfill the page with the same buffer, and count a digest only when that browser request emits `requestfinished`, keyed by request identity. A fetch or body failure before the capture closes its context rejects the capture naming the URL. A rejection caused by the capture's own context disposal is cancellation of an unfinished request. A target that registers a service worker fails the capture loudly. Documents and HTML normalization stay on the current path. Reason: Chromium drops the retained body after in-page consumption on both 1.63.0 and 1.62.1, and the probes show one server request per path with the page receiving exactly the hashed bytes. Foreclosed: 1a version pin, 1d CDP streaming, refetching URLs after load. 1c (CDP Fetch response stage) stays the operator's alternative if 1b fails a leaf probe, never a runtime fallback.

Operator amendment 2026-10-02, after the implement pass's leaf probe: Chromium auto-continues redirect hops without calling user route handlers (playwright-core 1.63.0 `coreBundle.js:36251`), so a redirect target is never routed and its bytes cannot be digested under 1b. Accept this as a known limit: redirect-delivered bytes record no digest, and redirected assets are checked live by the operator. Criterion 6 is proven with a direct load of the target. 1c is not taken.

Excluded: capture-bounds Q1 (browser ownership, Bun migration) and browser-coverage are moot and are not reopened.

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- No vanity tests. Criterion 1 is the real defect, criteria 2-7 are the behaviors the operator's answers name (failure naming the URL, empty file, compression from B's probe list, service worker, redirect by status, unfinished request).
- Cheapest sufficient test: real Chromium against local servers through the real `captureSite` and `compareSites`. A fake page would not show Chromium dropping consumed bodies.
- A real bug fixed gets a fail-first test: criterion 1's changed-bytes case passes on the current code.

## Leaf architecture
- Owned: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`captureRoute`, `captureSite`), `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, and two new folders under `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/`.
- Byte source: the capture's context routes every request. Each handler calls `route.fetch({ maxRedirects: 0, timeout: 0 })`, reads the body, hashes it, and calls `route.fulfill({ response, body })` with that same buffer. The digest is keyed by the Playwright `Request` object, not by URL, and is counted only on that request's `requestfinished`. Documents keep their current role: their URLs stay in `documentUrls` and the HTML still comes from the first-width navigation.
- Redirects: a response whose status is one of Playwright's redirect statuses (301, 302, 303, 307, 308; `coreBundle.js:26906`) is fulfilled with its full response, body included, so the browser follows it. It records no digest. The browser follows the hop internally without routing the target, so redirect-delivered bytes record no digest either (operator amendment above). Any other status, including a 300 with a `Location` header and a body, records its digest like any asset. The rule reads the status, never a caught `body()` error. (A,B)
- Failures: the first genuine handler failure (a `route.fetch` or body rejection, or a service worker registration) rejects `captureSite` as soon as it happens, with the request URL and the original error. It does not wait for the navigation's own timeout or surface as an unhandled callback error. The capture work races that failure signal, an event, not a timer. (B)
- Cleanup on every exit: on success and on failure alike, the capture closes its context and then awaits every route handler. A rejection caused by that disposal ("Request context disposed", probed) is the cancellation of a request the browser never finished and is not an error. Every other rejection is. The original failure is the one reported. Browser close and server close keep their current order. (A,B)
- Service workers: the capture listens for service worker registration on its context. Any registration rejects the capture naming it. Workers are not silently blocked and there is no fallback path.
- Compression: `route.fetch` returns decoded bytes. The fulfilled response must stay valid for the page (criterion 4). The implementer chooses how, based on Playwright's fulfill behavior in the installed source, and records it in the report.
- Kept: the cut-off fix of 2cb00d537 (no await on a browser body that never finishes), WIDTHS, `networkidle` navigation, HTML normalization, `compareSites`, browser launch and close order, server cleanup order (3b).
- Option kept for the operator, not a runtime fallback: if a 1b property fails its test, stop and report. CDP Fetch response-stage interception (asset-bytes 1c) is the operator's alternative.
- Known limits: bytes delivered through a redirect chain are not digested, so a changed redirect target passes the gate (operator amendment above). Routing disables the HTTP cache on both live and candidate captures. A server that never answers keeps its fetch pending until the capture closes its context; no timer ends it sooner (no-clock lock).
- Excluded: Playwright version changes, `deploy-core.ts` callers, other skills' captures (`_shared/libraries/satellite-site-capture.ts`), every file under `issues/`, and live deploys.

## Probes on record
`issues/chart/capture-hang/forks/asset-bytes.md` Findings, 2026-10-02: retained-body loss on 1.63.0 and 1.62.1, `route.fetch` + `route.fulfill` full bytes for blob, text and PNG, a 302 followed by the browser, one server request per path, cut-off request settling without `requestfinished`, never-answering request rejected by `context.close()` with "fetch: Request context disposed."

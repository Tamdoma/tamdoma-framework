# Asset bytes

## Question
Q1. Where does the capture get each loaded asset's bytes, so in-page consumption (`fetch().blob()`) cannot empty them and a failed read rejects the capture?
- 1a: pin a Playwright/browser pair and keep reading the browser's retained body.
- 1b: intercept each request, `route.fetch` it once (redirects off, no API timeout), hash that buffer, fulfill the page with the same buffer, count the digest only when the browser request finishes.
- 1c: CDP Fetch response-stage interception, reading the browser's own response before release.
- 1d: CDP Network byte streaming.

### Carries
- capture-bounds Taken Q2 2a (operator 2026-10-02): failed body read rejects naming the URL, redirects skipped by status, bytes never empty because page code consumed them, a changed `fetch().blob()` fixture must fail the comparison.
- Loaded-asset guarantee: issues/closed/landing-multi-offer/offer-join-deploy/design.md:9,93.
- No clock, watchdog, elapsed trigger, numeric size gate or repair-count cap. No broad catch, no fallback.
- Fix 2cb00d537 reads bodies on `requestfinished` only; a cut-off response must not hang the capture again.

## Findings
Exchange: slots/asset-bytes-B.md, slots/asset-bytes-merged.md, slots/asset-bytes-rebuttal-B.md.

- (A) Probes 2026-10-02, Bun 1.4.2, local http server in the scratchpad, browsers 1243 and (scratch `PLAYWRIGHT_BROWSERS_PATH`) 1234. Cleanup: scratch dirs and the scratch browser download removed, confirmed. Limits: local server only, no compression, no cross-origin, no cookies.
  - 1.63.0: `fetch().blob()` asset body 0 of 25 bytes; `.text()` and a correctly typed PNG full. Raw CDP `Network.getResponseBody` also 0. 1.62.1 (shell 1234) also 0 for blob. The loss is Chromium's retained body.
  - `page.route` + `route.fetch({ maxRedirects: 0, timeout: 0 })` + `route.fulfill({ response, body })`: full bytes for every asset, a 302 fulfilled as 302 and followed by the browser, one server request per path, and the page saw the exact bytes the capture hashed.
  - Cut-off request released at the next navigation: handlers settle, no `requestfinished` or `requestfailed` for it. Never-answering request: pending until `context.close()`, which rejects it with "fetch: Request context disposed."
- (B) A full buffer does not prove original bytes; 1.62.1's reader can refetch on an empty body (crNetworkManager.ts at v1.62.1). Fetching URLs again after load is foreclosed.
- (A,B) Routing disables HTTP cache and does not see service-worker-handled requests (types.d.ts page.route notes). No service worker in fixtures or kits today.
- Research, primary · Playwright Route docs (fetch, fulfill), BrowserContext route notes, CDP Fetch and Network domains, Chromium inspector_network_agent.cc · read 2026-10-02 · see slots/asset-bytes-B.md table. (B)

## Taken
Operator 2026-10-02, verbatim: "1b" (after a simpler restatement on request, "Eli, keep structure elementa")

- Q1 1b: intercept each network request, `route.fetch` it once (redirects off, `timeout: 0`), hash that buffer, fulfill the page with the same buffer, and count a digest only when that browser request emits `requestfinished`, keyed by request identity. A fetch or body failure before the capture closes its context rejects the capture naming the URL. A rejection caused by the capture's own context disposal is cancellation of an unfinished request. A target that registers a service worker fails the capture loudly. Documents and HTML normalization stay on the current path. Reason: Chromium drops the retained body after in-page consumption on both 1.63.0 and 1.62.1, and the probes show one server request per path with the page receiving exactly the hashed bytes. Foreclosed: 1a version pin, 1d CDP streaming, refetching URLs after load. 1c (CDP Fetch response stage) stays the operator's alternative if 1b fails a leaf probe, never a runtime fallback.

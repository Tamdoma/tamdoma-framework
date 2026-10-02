# Asset bytes: merged A and B

Inputs: B blind round (asset-bytes-B.md), A probes 2026-10-02 (scratch, Bun 1.4.2, local http server, cleanup recorded in the fork). Tags: (A), (B), (A,B).

## Probes (A)
- P-a, Playwright 1.63.0 / headless shell 1243: `requestfinished` then `response().body()` returns 0 bytes for a 25-byte asset read by `fetch().blob()`, full bytes for `.text()`, and full bytes (70) for a correctly typed PNG. A PNG served as `application/json` also returned 0 bytes.
- P-b, raw CDP `Network.getResponseBody` on loadingFinished, same pin: 0 bytes for the blob asset. The loss is in Chromium's retained body, not Playwright's client.
- P-c, Playwright 1.62.1 / headless shell 1234 (browsers in a scratch PLAYWRIGHT_BROWSERS_PATH): still 0 bytes for the blob asset, both through `body()` and raw CDP. #42862's "1.62.1 works" does not hold for this case. (B F4/S5 suspected the 1.62.1 success came from a hidden refetch, which would be a provenance problem anyway.)
- P-d, `page.route` + `route.fetch({ maxRedirects: 0 })` + `route.fulfill({ response, body })`: full bytes for blob (25), text (23), PNG; a 302 was fulfilled as 302 and the browser followed it.
- P-e, one-shot and cut-off: a counter endpoint read by `fetch().blob()` got one server request, and the page saw the same `{"n":1}` the capture hashed. A held image whose response was released only when the next navigation arrived: `route.fetch` resolved, `fulfill` resolved, the request emitted neither `requestfinished` nor `requestfailed`, every handler settled, one server hit per path.

## Recommendation (A,B)
1b: intercept each network request, `route.fetch` it once with automatic redirects off and no API timeout, hash that buffer, `route.fulfill` the page with the same buffer, and credit the digest only when that browser request emits `requestfinished`, keyed by request identity. Documents and HTML normalization stay on the current path.
- 1a pin a Playwright/browser pair: foreclosed by P-c (A), and a full buffer would not prove original bytes (B).
- 1c CDP Fetch response-stage interception: keeps the browser's own transport, more protocol state, cancellation constraints (B S6). Not needed while 1b passes its probes.
- 1d CDP Network streaming: experimental, setup race on small finished responses (B S7, S8).
- Foreclosed (B): fetching URLs again after the page loaded them.

## Pitfalls carried into the leaf (B, A probed where noted)
- Routing disables HTTP cache and misses service-worker-handled requests (Playwright page.route notes, types.d.ts:4410-4467). Captures run against the same rules on both sides; the leaf records whether any fixture or target registers a service worker and does not silently block them.
- The API client decompresses bodies. Fulfilling decoded bytes with inherited `Content-Encoding`/`Content-Length` must be probed in the leaf.
- No "empty means failure" rule (size gate). An intentionally empty asset must pass with its exact digest.
- Unfinished requests are never awaited or credited (P-e). The capture awaits only the buffers of finished requests. A body read or fetch failure for a request that finished rejects the capture naming the URL.
- Residual under the no-clock lock: an upstream that never answers leaves its handler pending; the capture must not await it unless the browser reports the request finished.

## After B rebuttal (asset-bytes-rebuttal-B.md)
- B1 accepted (A,B): `requestfinished` decides which successful digests count, not which errors matter. A `route.fetch` or body failure before the capture closes its context rejects the capture naming the URL.
- B2 accepted and probed (A) P-f: a request whose server never sends headers keeps `route.fetch({ timeout: 0 })` pending through navigation; `context.close()` rejects it with "fetch: Request context disposed." and every handler settles. So the capture owns every handler, closes its context, then awaits all handlers. A rejection caused by that disposal is cancellation of an unfinished request. Any other rejection is a genuine failure.
- B3 accepted (A,B): 1b stays conditional on coverage. A checked: no `serviceWorker` in deploy fixtures, the astro kit or dev-build-emdash (grep 2026-10-02). The leaf proves no captured target registers a service worker; a target that does fails the capture loudly, with no silent blocking and no fallback.
- B4 accepted (A,B): the leaf criterion runs through real `captureSite` and `compareSites`: unchanged HTML and asset URL pass with unchanged `.blob()` content and fail when only that content changes.

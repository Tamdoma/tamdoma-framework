# Brief: capture-asset-bytes

## What
`captureRoute` and `captureSite` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (about lines 502-610) take each loaded asset's bytes from an intercepted fetch instead of the browser's retained response body. The capture routes every request of its context, fetches it once with `route.fetch`, hashes that buffer, fulfills the page with the same buffer, and counts the digest only when that browser request emits `requestfinished`. A real fetch or read failure rejects the capture naming the URL. The swallowing `.catch(() => undefined)` is removed.

## Why
After the hang fix 2cb00d537, the capture still reads `response().body()`. Chromium drops that body once page code consumes it with `fetch().blob()`: a 25-byte asset reads as 0 bytes on Playwright 1.63.0 and on 1.62.1 (probes in `issues/chart/capture-hang/forks/asset-bytes.md`). Live and candidate then both hash an empty body, so a changed asset passes the unchanged-output gate. Read failures are also swallowed, so an asset can drop out of the evidence silently. Both weaken the loaded-asset guarantee (`issues/closed/landing-multi-offer/offer-join-deploy/design.md:9,93`).

## Done-criteria
1. Two new compare fixtures under `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/`, picked up by the existing gate-wiring loop in `test/deploy-core.test.ts`. In both, the page reads one JSON asset with `fetch(...).then(r => r.blob())`, and live and candidate share the same HTML and asset URL. When the asset bytes are identical, the case expects `pass: true`. When only the asset bytes differ, it expects `pass: false`. The changed-bytes case passes (wrongly) on the current code, and the before/after proof is recorded in the report.
2. A test in `test/deploy-core.test.ts` runs `captureSite` against a local server that answers one asset request with a connection reset after headers. The capture rejects, the error names that asset's URL, and every route handler has settled when the rejection is observed. (A,B)
3. A test runs `captureSite` on a page that loads an intentionally empty asset. The capture resolves, and that asset's recorded digest is the SHA-256 of zero bytes.
4. A test runs `captureSite` against a local server that serves a gzip-encoded CSS asset with `Content-Encoding: gzip`. The page applies the stylesheet (checked in the page, for example through a computed style), and the recorded digest equals the SHA-256 of the decoded CSS bytes.
5. A test runs `captureSite` on a page that registers a service worker. The capture rejects with an error that names the service worker registration, and every route handler has settled when the rejection is observed. (A,B)
6. A test serves a page with a `302` redirect to an asset and a `300` response that carries a `Location` header and a body. The redirect records no digest. The target asset records the target's digest when the page loads it directly. The `300` response records the digest of its body. Bytes that arrive only through a redirect chain record no digest (operator amendment 2026-10-02, design.md). (B)
7. A test serves a page whose image request never receives response headers, then has the page navigate away. `captureSite` resolves, does not count that image, and leaves no open handler (all route handlers settle after the capture's context closes).
8. The existing `deploy-core.test.ts` gate-wiring cases, including `URL capture equals dist capture`, pass unchanged.
9. Every command in `issues/config.yaml` `checks` passes.

Credentials: none. The leaf calls no outside service.

# Plan: capture-asset-bytes

Slot A synthesis. `debate: no` in state.yaml, so this plan is written directly from the brief and the locked design (asset-bytes 1b). No positions or rebuttals ran.

## Decisions

- D1: In `captureRoute`, the capture's context routes `**/*` during navigation. Each handler calls `route.fetch({ maxRedirects: 0, timeout: 0 })`, reads `response.body()` once, computes `sha256Hex(body)`, stores `{url, sha256}` in a `Map<Request, ...>` keyed by `route.request()` (the same `Request` object that `requestfinished` later emits), and fulfills the page with `route.fulfill({ response, body })`. Verified against installed playwright-core 1.63.0: `maxRedirects: 0` becomes `-1` internally so a 302 is returned as a response, not an error (coreBundle.js:26407-26408, 26602); the returned body is already decoded when `Content-Encoding` is present (coreBundle.js:26685-26716).
- D2: Digest counting stays on the browser's `requestfinished`: `onFinished` adds document URLs by `resourceType() === "document"`, looks the `Request` up in the digest map, and pushes `{url, sha256}` when an entry exists and `url\nsha256` is not in `seen`. Redirect-status requests carry no map entry, so they record nothing. The browser follows the hop without routing the target, so redirect-delivered bytes record nothing either (operator amendment, design.md).
- D3: Redirect statuses are exactly Playwright's `redirectStatus` list `[301, 302, 303, 307, 308]` (coreBundle.js:26906). Those are fulfilled with status, headers and body unchanged so the browser follows them. A 300 with `Location` and body is not in the list: it is fulfilled like any asset and records its digest. The rule reads `response.status()`, never a caught `body()` error.
- D4: `route.fetch` returns decoded bytes while `response.headers()` still carries the original `content-encoding` and the encoded `content-length`. For Chromium the delegate forwards headers verbatim to `Fetch.fulfillRequest` (coreBundle.js:36515-36527), so a fulfilled response that kept `content-encoding` would make the browser decompress already-decoded bytes and break criterion 4. The handler removes `content-encoding` and `content-length` (case-insensitive) from the fulfill header list and lets `_innerFulfill` set a correct `content-length` from the decoded body (coreBundle.js:59798-59800). The digest is computed on the decoded buffer, matching criterion 4's expected SHA-256 of the decoded CSS. If a leaf probe shows the fulfilled page still fails to apply the stylesheet, stop and report (asset-bytes 1c is the operator's alternative, never a runtime fallback).
- D5: A deferred `fail` per `captureRoute` collects the first genuine error: a `route.fetch` or `body()` rejection, or a `context` `serviceworker` event (Chromium emits it on registration, coreBundle.js:38453, 54251). The navigation plus `Promise.all(handlerPromises)` work races `failure`, so `captureSite` rejects as soon as the error happens rather than at the 30s navigation timeout. The thrown error embeds the request URL (or the worker scope/URL for service workers) and the original error.
- D6: Handler promise bookkeeping lives in `captureRoute` and is returned to `captureSite`: each invocation is wrapped so its rejection routes to `fail(...)` and the wrapped promise is tracked in a `Set`. `captureSite` cleanup order on every exit, success or failure: `context.close()` first (pending `route.fetch` calls reject with `TargetClosedError` "Request context disposed", observed in the leaf probes and thrown from `APIRequestContext` dispose listeners, coreBundle.js:26720-26726), then await every tracked handler promise so no invocation outlives the capture. A tracked rejection matching `Request context disposed` is cancellation of an unfinished request and is ignored; any other rejection also feeds `fail`, so it can only be reported when it precedes an already-recorded failure. The original failure is the one thrown.
- D7: A `page.goto` rejection whose message is the interrupted-navigation case ("interrupted by another navigation") is tolerated per `captureRoute` navigation: the page navigated away, which is a legal capture outcome (criterion 7). Any other `goto` rejection propagates unchanged. This is scoped to the interruption message only; no catch-all.
- D8: `captureRoute` registers `context.route("**/*", handler)` and `context.on("serviceworker", ...)` at entry via `page.context()` (no signature change needed) and removes both in `finally`. Digest map, handler set and `fail` are per-route-capture locals, so a request finishing during a later route's navigation cannot leak into it. Document handling, WIDTHS, `networkidle`, HTML normalization, `nav.text()` HTML source, `seen` dedup, `compareSites`, browser launch/close and server cleanup order are all unchanged (design "Kept").
- D9: Test servers for criteria 2-7 use `node:http` `createServer` inside `deploy-core.test.ts` (same pattern as `serveDistDir` in unchanged-output.ts:111). The event loop is free while `captureSite` awaits Chromium, so in-test servers answer normally. Tests call `captureSite({ baseUrl, routes: ["/"] })`. A hung-request test server must not end the test with a live pending socket: after `captureSite` settles, servers are closed with `server.closeAllConnections()` / `destroy()` so bun:test exits cleanly.
- D10: "Every route handler has settled when the rejection is observed" (criteria 2, 5) is proven by the delayed-response negative: the fixture page loads a second asset whose server response is held pending; after `captureSite` rejects, the test flushes the pending response and attaches a `process.once("unhandledRejection")` listener for one macrotask. If handlers were not awaited before the rejection, the post-rejection `route.fulfill` on a closed context would surface as an unhandled rejection and fail the test. Assert the rejection message contains the failed asset URL. (Chromium runs each route handler serially and `route.fallback()` resolves inside the same dispatch turn, so a co-registered test hook cannot observe handler completion; D9's negative test is the observable proof.)

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureRoute` (~502-576), `captureSite` (~579-612), `serveDistDir` (111), `WIDTHS` (83), `compareSites` asset diffing (686-710).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `UNCHANGED_FIXTURES_DIR` (5758), `captureFixtureSite` (6743), fixture loop (6766-6777), `URL capture equals dist capture` (6779).
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/01-clean-added-offer/` — canonical compare-fixture layout (`expect.json`, `live/dist`, `candidate/dist`).
- `node_modules/playwright-core/lib/coreBundle.js` — 26407 (`maxRedirects: 0` → -1), 26602/26906 (redirect statuses), 26685 (decoded body), 36515 (Chromium fulfill passes headers through), 59740 (`route.fetch` = `context.request` fetch), 59788-59810 (`_innerFulfill` header handling).
- `issues/chart/capture-hang/forks/asset-bytes.md` — the recorded probes this design rests on.
- `learnings/LESSONS.md` — 2026-09-13 shim exec bit (if a test writes an executable), 2026-09-12 verbatim-criterion lesson (report must record criterion 1's before/after proof).

## Interfaces

- `captureRoute(page, url, route)` keeps its signature; gains `page.context()` routing, digest map, failure race, interrupted-navigation tolerance.
- `captureSite` keeps its signature; adds `await context.close()` + tracked-handler settle before resolve or rethrow.
- No new exports. `CapturedResponse`, `RouteCapture`, `SiteCapture` shapes unchanged.
- Test-only: a small `node:http` helper inside `deploy-core.test.ts` mapping paths to `{status, headers, body|behavior}`; behaviors needed: normal serve, connection reset after headers, gzip-encoded body, held-pending response, never-answer.

## Waves

### Wave 1 — fail-first fixture (before any library change lands)

- U1: Add fixture `30-fetch-blob-unchanged`: `expect.json` `{"mode":"compare","pass":true}`; `live/dist/index.html` + `candidate/dist/index.html` identical, each loading one JSON asset via `fetch("/assets/data.json").then(r => r.blob())`; identical `live/dist/assets/data.json` + `candidate/dist/assets/data.json`. Add fixture `31-fetch-blob-changed`: same shape, `expect.json` `{"mode":"compare","pass":false}`, only the `data.json` bytes differ between live and candidate. No `offers.yaml` needed (empty declared additions are the default). Owned paths: `test/fixtures/unchanged-output/30-fetch-blob-unchanged/**`, `test/fixtures/unchanged-output/31-fetch-blob-changed/**`. Record the fail-first proof in the report: run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "31-fetch-blob-changed"` (or the generated test title) on unmodified `unchanged-output.ts` and observe the case expecting `pass:false` wrongly pass; the identical-bytes case must already expect and get `pass:true`.

### Wave 2 — capture rewrite

- U2: Rewrite `captureRoute`/`captureSite` per D1-D8 in `scripts/libraries/unchanged-output.ts`. Owned paths: `scripts/libraries/unchanged-output.ts`. Prerequisite: U1 landed (the fail-first observation must happen on baseline code; U2 changes what those two fixture cases prove).

### Wave 3 — behavior tests

- U3: Add the criteria 2-7 tests plus the http test helper in `test/deploy-core.test.ts` near the gate-wiring block. Owned paths: `test/deploy-core.test.ts`. Prerequisite: U2 (tests exercise the new code).
  - C2: server writes headers for `/app.js` then `req.socket.destroy()`; page loads `/app.js` plus a held-pending `/slow.js`; expect rejection naming `/app.js` URL and the D10 unhandledRejection negative after flushing `/slow.js`.
  - C3: page loads a zero-byte asset (200, empty body); expect resolve and one recorded digest equal to `createHash("sha256").update(Buffer.alloc(0)).digest("hex")` for that URL.
  - C4: server gzips the CSS and sends `Content-Encoding: gzip`; page links the stylesheet; assert the applied computed style inside the page (e.g. `getComputedStyle` on a marker element via `page.evaluate` — expose a page handle only if needed; simplest is a second `captureSite`-visible signal such as an in-page `fetch("/applied-flag")` issued after style application, recorded as a digest the test asserts, or evaluate on a separate `chromium` page is out of scope — the test may instead assert the decoded digest and that the response chain carried `Content-Encoding: gzip`; pick the in-page check that works with the implemented API and record the choice).
  - C5: page calls `navigator.serviceWorker.register("/sw.js")` and holds network activity until registration lands; expect rejection naming the registration (worker URL/scope) and the D10 settle negative.
  - C6: page references `/redirected` (server 302 → `/target.txt`) and `/multi` (server 300 with `Location` and body); expect no digest for the 302 URL, a digest for `/target.txt` from a direct load, and the `/multi` body's digest recorded under `/multi`.
  - C7: page requests an image the server never answers, then (server-gated on the image request arriving) navigates to a second page; expect `captureSite` resolve, no digest for the image URL, and after the capture's context closes the never-answered socket destroyed (assert via server `connection`/`close` tracking or `getConnections` reaching zero).

## Done-criteria → proof

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 two fixtures | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t fetch-blob` | empty-body hashing regression; changed bytes passing | minutes | fixture or capture code changed |
| 1 fail-first note | same command on baseline `unchanged-output.ts` during U1 | proves 31 was a real defect test | minutes | once, recorded in report |
| 2 reset-after-headers | same file, test name for C2 | silent swallow; unsettled handlers | minutes | capture code changed |
| 3 empty asset | same file, C3 test | skip-on-empty regression | minutes | capture code changed |
| 4 gzip decoded | same file, C4 test | digesting wire bytes or double-decode in page | minutes | capture code changed |
| 5 service worker | same file, C5 test | silent worker control of captures | minutes | capture code changed |
| 6 302/300 | same file, C6 test | digesting redirects or misclassifying 300 | minutes | capture code changed |
| 7 never-answer + navigate | same file, C7 test | hang on unfinished requests; leaked handlers | minutes | capture code changed |
| 8 existing gate wiring | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (full file) | regressions across all fixtures | hours (file is large; ChCapture tests launch Chromium per case) | any owned file changed |
| 9 checks | `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` | repo-wide regressions | minutes | any owned file changed |

Note on checks: `checks.test` equals parity+contracts and `checks.test_changed` additionally requires `AKROGON_BASE`; the leaf's own heavy proof is criterion 8 above. Not a slow-run leaf: no restart boundaries needed.

## Acceptance criteria (from brief)

- Changed asset bytes through `fetch().blob()` now fail the compare; identical bytes pass (1).
- Fetch/body failures reject naming the URL, with all handlers settled at rejection (2, 5).
- Empty bodies, gzip-decoded bodies, redirect statuses and unfinished requests behave per 3, 4, 6, 7.
- All pre-existing cases unchanged (8) and configured checks green (9).

## Open limitation (from design, kept)

- Routing disables the HTTP cache on both live and candidate captures; a never-answering server leaves its `route.fetch` pending until `context.close()` — no timer ends it sooner.
- If a D1-D8 property fails its probe, stop and report; asset-bytes 1c (CDP Fetch response-stage) is the operator's alternative, never a runtime fallback.

## Docs

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` header comment: update the one sentence that says the digest comes from the loaded response body — it now comes from the intercepted fetch.
- No other agent or human doc describes the capture's byte source; SKILL.md and kit docs do not mention it (grep `captureSite|unchanged-output` across `.claude/skills/dev-cf-workers-deploy/` docs to confirm before finishing).

## Credentials

Brief: "none. The leaf calls no outside service." `akrogon status capture-asset-bytes` shows no `Missing:` lines. No blockers.

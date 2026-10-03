# Sub-brief 2: capture byte-source rewrite (plan U2, wave 2)

Leaf: capture-asset-bytes. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/capture-asset-bytes-u2`. This worktree starts from a commit that already contains the wave-1 fixtures `30-fetch-blob-unchanged` and `31-fetch-blob-changed`.

## 1. Goal

Rewrite `captureRoute`/`captureSite` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` so asset bytes come from an intercepted `route.fetch` instead of the browser's retained response body, per design decision asset-bytes 1b and plan D1-D8. After this change, `31-fetch-blob-changed` flips to its expected `pass:false` and `30-fetch-blob-unchanged` stays green; the `URL capture equals dist capture` test and all other gate-wiring cases still pass.

## 2. Acceptance criteria

1. Every context request during a route capture is routed: `route.fetch({ maxRedirects: 0, timeout: 0 })` → read `body()` once → `sha256Hex(body)` → store in a `Map` keyed by the `Request` object (`route.request()`) → `route.fulfill({ response, body, headers })` with that same decoded buffer.
2. A digest enters `responses` only when that `Request` emits `requestfinished`. Document requests still populate `documentUrls` by `resourceType()`. `seen` dedup keeps current semantics.
3. Redirect statuses 301, 302, 303, 307, 308: fulfill with the response as-is, record no digest. Status 300 with `Location`+body: record the body's digest like any asset. The check reads `response.status()`, never a caught error.
4. Fulfill headers drop `content-encoding` and `content-length` (case-insensitive) because `route.fetch` already decoded the body; the page must receive valid undecoded-labeled bytes.
5. First genuine failure rejects `captureSite` promptly, naming the request URL and the original error: a `route.fetch`/`body()` rejection, or a `serviceworker` event on the context (error names the worker registration, e.g. its URL/scope). The wait races a deferred failure — an event, not a timer — it must not wait for the 30s navigation timeout.
6. `page.goto` rejection with the interrupted-navigation message ("interrupted by another navigation") is tolerated for that width (the page navigated away); any other `goto` rejection propagates. Scope the catch to that message only.
7. Cleanup on every exit (success or failure): `context.close()` first, then await every tracked route-handler promise. A handler rejection whose message matches the context-disposal cancellation ("Request context disposed") is ignored; anything else feeds the failure. The original first failure is the error thrown.
8. Existing behavior kept: WIDTHS [390,1440], `networkidle` navigation + 30s timeout, HTML from `nav.text()` on first width, `substitutableSpans` normalization, `compareSites`, browser launch/close order, `serveDistDir`, sitemap reads. No new exports; `CapturedResponse`/`RouteCapture`/`SiteCapture` shapes unchanged.
9. Header comment on `unchanged-output.ts` updated where it describes the digest source ("response loaded at network level" → the intercepted fetch wording; one-line scope, do not rewrite the comment).
10. Fixture proof after change: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"` shows `30` green AND `31` green (now correctly `pass:false`). Also run `-t "URL capture equals dist capture"` green.

## 3. Read-first list

- `scripts/libraries/unchanged-output.ts` lines 502-612 (`captureRoute`, `captureSite`), 83-111 (WIDTHS, `serveDistDir`), the file header comment.
- `node_modules/playwright-core/lib/coreBundle.js`: 26407-26408 (`maxRedirects:0`→`-1`, so 302 is returned not thrown), 26602+26906 (redirect status list), 26685-26716 (decoded body + `Request context disposed` on dispose), 36515-36527 (Chromium fulfill forwards headers verbatim), 59740-59745 (`route.fetch` implementation), 59788-59810 (`_innerFulfill` sets `content-length` from body when absent), 38453/54251 (`serviceworker` event on registration).
- `test/deploy-core.test.ts` 6739-6800 for how captures are consumed.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `scripts/libraries/unchanged-output.ts` exclusively. Prerequisite: wave-1 fixtures (already in this worktree's history). No shared test resource.

Needed interfaces (no signature changes):
- `captureRoute(page: Page, url: string, route: string): Promise<RouteCapture>` — obtain the context via `page.context()`; register `context.route("**/*", handler)` and `context.on("serviceworker", cb)` at entry, remove both in `finally`. Return a way for `captureSite` to await the handler set — e.g. keep a per-capture `Set<Promise>` and have `captureSite` await it after `context.close()`, or expose an internal accessor; pick the smallest shape, both are internal.
- `captureSite(source: CaptureSource): Promise<SiteCapture>` — after the route loop (or on failure), `await context.close()` then settle all tracked handler promises before resolving/rethrowing.
- `Request` type: add a type-only import or reuse the existing `Chromium`-derived pattern; `@playwright/test` is already dynamically imported inside `captureSite`.

Playwright facts to trust (verified in installed 1.63.0 source): `route.fetch` uses the context's `APIRequestContext` with the browser's own headers; `maxRedirects:0` returns redirect responses; `body()` is the decoded bytes; `route.fulfill` with `{response, body}` replays status/headers/body; `context.on("serviceworker")` fires on registration; disposing the context rejects pending `route.fetch` with `TargetClosedError("Request context disposed.")`; the `Request` object in `route.request()` is the same instance emitted by `requestfinished`.

## 5. Do-not, reasons and exceptions

- Do not read `response().body()` for digests anymore and do not keep the `.catch(() => undefined)` swallow — they are the two defects this leaf exists to remove. Exception: none.
- Do not add retries, timeouts, or a redirect allow-list beyond the status check — the design forecloses them and `timeout:0` is deliberate (context disposal is the terminator). Exception: none.
- Do not touch `deploy-core.test.ts` or fixtures — wave 3 owns the test file; adding tests here creates a cherry-pick conflict. Exception: none.
- Do not `route.abort` or `route.continue` — fulfilling every request is the design; aborting breaks the byte guarantee. Exception: none.
- Do not change exports, `CaptureSource`, or capture consumers — other callers (`deploy-core.ts`, satellite captures out of scope) rely on the shapes. Exception: a revised brief from A if a signature change is provably required; return a mismatch with evidence instead.
- Restated: no retained-body reads, no swallow, no extra machinery, no test-file edits, mismatch instead of interface change.

## 6. Ordered steps

1. Re-read current `captureRoute` and the Playwright lines listed. Sketch the per-capture state: `Map<Request, {url, sha256}>`, `Set<Promise<void>>` for handlers, deferred `failure`/`fail(err)`, `documentUrls`, `seen`, `responses`.
2. Implement the handler (criteria 1-4): fetch, read body, strip `content-encoding`/`content-length` from `response.headers()`, store digest for non-redirect statuses, fulfill. Wrap the invocation so errors call `fail` and the promise is tracked.
3. Implement failure plumbing (criterion 5): deferred promise rejected by `fail`; `Promise.race` the navigation loop + settle against it; `serviceworker` listener calls `fail` naming the worker.
4. Implement interrupted-navigation tolerance (criterion 6) and the `finally` cleanup (criterion 7): unregister route+listener, `context.close()` in `captureSite`, await handlers, filter disposal rejections, rethrow first failure.
5. Update the file header comment (criterion 9).
6. Run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"` — both green (criterion 10). Then `-t "url-equality"` / the URL-capture test name — green (criterion 8).
7. Run the changed gate command below.
8. Commit only `scripts/libraries/unchanged-output.ts`; return the commit ID.

Advisory size: 1 file, under 25 turns.

## 7. Commands

- Targeted proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"` and `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "URL capture equals dist capture"`
- Changed gate: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a3d08d1e34d12959cb76b29cdda47a388fb4ca2f`

## 8. Done-when, evidence and report

Done when the rewrite lands, the two fetch-blob fixture tests are both green (30 pass:true, 31 pass:false as now-correct), the URL-capture test is green, the gate is green, and one commit contains only the library change. Report commit ID, pasted test output lines, and any deviation from D1-D8 with reason.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

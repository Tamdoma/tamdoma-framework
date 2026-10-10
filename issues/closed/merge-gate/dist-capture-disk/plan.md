# Plan: dist-capture-disk

Debate: off (`debate: "no"` in state.yaml); this synthesis is written directly from brief.md and design.md.

## Goal

For `captureSite({ distDir })` in unchanged-output.ts, answer local-origin requests from disk inside the Playwright route handler. No local http server is started for dist captures. `serveDistDir` and `route.fetch` stay for `{ baseUrl }` captures and for requests leaving the local origin.

## Decisions

- D1: Extract the server's file-resolution logic into `resolveDistFile(root, pathname): { status, body?, file? }`. `serveDistDir`'s handler calls it; the disk route handler calls it. One definition of candidates (`direct`, `direct.html`, `direct/index.html`), the traversal guard (`f.startsWith(root + path.sep)`), `existsSync + statSync().isFile()`, the MIME table and 200/404 status. The server keeps `decodeURIComponent(new URL(req.url).pathname)` as its input; the route handler decodes `new URL(r.request().url()).pathname` identically.
- D2: Fixed local origin is `http://192.0.2.1/` (TEST-NET-1, unroutable). If a disk-mode request ever escapes the route handler it dies on connection instead of silently reaching a service. `captureSite` sets `baseUrl` to this origin in dist mode and never calls `serveDistDir`; the `close` path becomes a no-op there.
- D3: `captureRoute` gains an optional `diskRoot` parameter. Inside `handle`, when `diskRoot` is set and `new URL(request.url()).origin === "http://192.0.2.1"`, resolve on disk and `r.fulfill({ status, body, headers: { "content-type": MIME[ext] || "application/octet-stream" } })`. sha256 is computed on the file bytes, identical to the server path's digest of the fetched body. Redirect replay inside `handle` applies to `route.fetch` results only; a disk resolve never yields a redirect status, so the branch is untouched.
- D4: Any other request (any origin, in either mode) takes the existing `route.fetch` path verbatim, including its redirect replay and error handling. No keep-alive/`Connection: close` change is needed on the disk path because there is no socket; 9a2eaadc1 stays for `serveDistDir`.
- D5: Observability for proof criterion 3 without schema churn: `captureRoute` keeps an internal `routeFetchCount` incremented in the `route.fetch` branch, and `captureSite` accepts an optional `observe?: { routeFetchCount: number }` object whose field is updated per route (summed). No new field is written into `RouteCapture`/`SiteCapture`/`unchanged-output.json`; `deploy-core.ts` callers pass nothing.
- D6: The url-equality fixture test ("gate wiring: URL capture equals dist capture", deploy-core.test.ts:7316) is the parity vehicle: it now runs `captureSite({ distDir })` (disk) against `captureSite({ baseUrl: served.url, routes })` (server) and gains a `documentStatus` equality assertion per route. That covers done-criterion 1 for pages, assets, missing routes (the fixture's dropped/missing cases are covered by the compare fixtures; url-equality covers digest/status parity).
- D7: Traversal refusal is tested at the resolver boundary with a real disk capture e2e: an HTML page in a temp dist links `/%2E%2E%2Fsecret.txt` (encoded dots survive Chromium normalization; the guard sees `../secret.txt` after decode and returns 404). The test asserts the response is not captured as a 200 and `documentStatus` of the traversal request is absent/not-ok. A raw `../`-containing filename unit case on `resolveDistFile` covers the lexical path.
- D8: External request in dist mode is proven by a temp dist page referencing an image served by the test's own `serveHttp` server on 127.0.0.1: the disk capture records the external URL's sha256 (route.fetch ran for it) while `routeFetchCount` equals exactly the external-request count, proving local pages never touched fetch.
- D9: Notes for review, design vs brief: (a) brief cites traversal guard at :126 — actual guard is the `f.startsWith(root + path.sep)` expression inside `serveDistDir`'s `find` callback (:124) per the design's own line correction; (b) "protected-route refusal" parity rides on `documentStatus` 404 parity — the join-prep emdash tests at :6449+ already exercise the disk path end-to-end via `captureSite({ distDir })`.
- D10: `deploy-core.ts` and its callers are untouched — the design lists them as not owned and `captureSite`'s signature stays compatible (only an optional trailing parameter).

## Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `serveDistDir` (:113), `captureRoute` `handle` (:561-600), `captureSite` distMode branch (:691-706), page origin (:724).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `serveHttp` helper (:7340), url-equality test (:7316), `captureFixtureSite` (:7277), join-prep emdash refusal tests (:6376-6475).
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/11-url-equality/` — parity fixture.
- `docs/reference-index.md` — repo map (grounding.index is not configured in akrogon.yaml; this is the de facto index).
- `learnings/LESSONS.md` — no dist-capture lesson; 2026-09-18 spawn-capture lesson explains the `realSpawn` binding pattern already in the file.

## Needed interfaces

- `resolveDistFile(root: string, pathname: string): { status: 200; file: string; body: Buffer } | { status: 404 }` — new internal export in unchanged-output.ts (export needed for the test's lexical traversal case; keep name stable for the test).
- `captureSite(source, observe?: { routeFetchCount: number })` — optional second parameter only.
- `captureRoute(page, url, route, interception, diskRoot?: string)` — internal.

## Waves

Wave 1 (1 unit):
- U1 `unchanged-output.ts`: extract `resolveDistFile`; rewire `serveDistDir` handler onto it; add `LOCAL_ORIGIN`; dist-mode `captureSite` uses `LOCAL_ORIGIN` and drops `serveDistDir`; `captureRoute` disk branch in `handle` with `routeFetchCount` instrumentation. Owns `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`.

Wave 2 (1 unit, depends on U1's exported resolver and observe hook):
- U2 `deploy-core.test.ts`: extend url-equality parity test with `documentStatus`; add traversal-refusal capture test (temp dist, encoded `..`); add external-request dist capture test with `routeFetchCount` assertions (0 for local pages, 1 for the external asset). Owns `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and temp fixtures it builds at runtime; no committed fixture files needed beyond reusing `11-url-equality`.

U2 needs U1's `resolveDistFile` export and `observe` hook, so it cannot share wave 1.

## Acceptance criteria → proof mapping

| Done-criterion | Proof | Command | Catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1. disk capture parity (digests, statuses, missing routes, external) | url-equality test asserts per-route `htmlNormalized`, response signatures, `formKeys`, `documentStatus` (new) between `{ distDir }` and `{ baseUrl }` on fixture 11; new external-request test asserts the external asset's sha256 and document status identical on both paths | `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "gate wiring"` | wrong resolver candidates, wrong MIME/status, wrong digest bytes | minutes (Chromium) | resolver or fulfill change |
| 2. protected-route refusal parity | `documentStatus` parity assertion in U2's parity extension proves a 404 document on disk = 404 on server; join-prep refusal tests (:6376-6475) rerun on the disk path unchanged | `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "join prep"` | status propagation regression in fulfill | minutes | `handle`/`captureSite` change |
| 3. no local http for local pages | `routeFetchCount === 1` (external only) in U2's external test; plus no `serveDistDir` call exists in the dist branch (code inspection + grep) | `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "disk capture"`; `grep -n "serveDistDir" unchanged-output.ts` shows only export/test use | a hidden fetch of local origin, a stray listener | seconds | `handle` change |
| 4. traversal refused | encoded-`..` e2e (404, not served) + `resolveDistFile` lexical unit case returns 404 | `bun test ./.claude/skills/dev-cf-workers-deploy/test/ -t "traversal"` | dropped `startsWith` guard, decode-order bug | minutes | resolver change |

Repo check for the leaf: `bun run test:cf-workers-deploy` (package.json:48, `bun test ./.claude/skills/dev-cf-workers-deploy/test/` — needs `--timeout` per design Taken 2 context; the test file already carries per-test 300000 ms budgets) and `test:migrate-deploy-workers:typecheck` (tsc covers unchanged-output.ts via deploy-core.ts import chain). No merge_checks or whole-suite run is added as a criterion.

Fail-first (standing design): the new/extended tests run against current HEAD first — parity `documentStatus` may already pass (server path still exists at HEAD, so parity is symmetric; the fail-first signal is instead the disk path existing at all), so the meaningful red proof is: traversal/external tests fail on HEAD because `{ distDir }` still starts a server (the observe hook and resolver do not exist → test compile/behavior red). A bug-fix repair elsewhere in the leaf follows 5a: reproduce-red then pass, or path removal plus equivalence test.

## Notes

- No credentials, env values, grants or produces are involved (`readiness.yaml` all empty; `akrogon status` shows no `Missing:` lines).
- Docs affected: none — code comment at unchanged-output.ts:561 ("Every context request is re-fetched through route.fetch…") must be amended in-place by U1 to describe the two-branch dispatch; no other doc references this mechanism.
- Restart boundaries: the leaf is one small file plus one test file; a slow run (`test:cf-workers-deploy`, ~minutes) restarts at the test-file level; no partial-state risk.

# Sub-brief 3: capture behavior tests (plan U3, wave 3)

Leaf: capture-asset-bytes. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/capture-asset-bytes-u3`. This worktree starts from a commit containing the wave-1 fixtures and the wave-2 `route.fetch` capture rewrite.

## 1. Goal

Add the done-criterion 2-7 tests to `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: real `captureSite` calls against local `node:http` servers exercising connection reset, empty body, gzip, service worker, redirect-by-status, and never-answered request. Plan decisions D5-D10.

## 2. Acceptance criteria (one test each unless noted)

1. C2 reset: page loads `/app.js` (server sends headers then `req.socket.destroy()`) and `/slow.js` (held pending). `captureSite` rejects with an error whose message contains the `/app.js` URL. Settle proof: after the rejection, flush `/slow.js` and attach `process.once("unhandledRejection", spy)` for a macrotask; any unhandled rejection (e.g. the late `route.fulfill` on a closed context) fails the test. This proves handlers settled before the rejection surfaced.
2. C3 empty: page loads a zero-byte asset with 200. `captureSite` resolves; the recorded `responses` entry for that URL has sha256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` (SHA-256 of zero bytes — compute it with `createHash` in the test, not the literal, so the expectation is derived).
3. C4 gzip: server gzips CSS and sends `Content-Encoding: gzip`. The page must apply the stylesheet — check inside the page (e.g. a marker element's computed style). If `captureSite` exposes no page handle, the acceptable in-page check is a follow-up `fetch("/style-applied")` the page issues only after reading `getComputedStyle(el)`, which shows up as a recorded digest the test asserts; if neither is workable, return a mismatch — do not weaken the "page applies it" requirement to digest-only. The recorded CSS digest equals SHA-256 of the decoded CSS bytes.
4. C5 service worker: page calls `navigator.serviceWorker.register("/sw.js")` and keeps network busy until registration (e.g. pending fetch). `captureSite` rejects naming the registration (worker URL or scope). Same settle proof as C2 via a held request + unhandledRejection spy.
5. C6 redirect statuses: server sends 302 with `Location: /target.txt` for `/redirected`, and 300 with `Location` + body for `/multi`. `captureSite` resolves; no digest is recorded for `/redirected`, the digest of `/target.txt` is recorded, and the `/multi` body digest is recorded under the `/multi` URL.
6. C7 unfinished: page requests an image the server never answers; once the server sees that request it releases a page-side gate (`/gate` held until the image request arrives) and the page navigates to a second served page. `captureSite` resolves, records no digest for the image URL, and the never-answered socket is destroyed once the capture's context closes (assert via `server.getConnections` reaching zero or a `close` handler on the socket).
7. Each test closes its server in `finally` with `server.closeAllConnections()`/`server.close()` so hung sockets cannot keep bun:test alive. Servers bind `127.0.0.1` port 0 like `serveDistDir`.
8. Tests live in `deploy-core.test.ts` near the gate-wiring block, use `captureSite({ baseUrl, routes: ["/"] })`, and give each test the same 300000 timeout the other capture tests use.

## 3. Read-first list

- `test/deploy-core.test.ts` lines 1-60 (imports — `https` is imported, add `http` similarly), 5756-5800 (`createFixture`), 6739-6830 (`captureFixtureSite`, fixture loop, URL-capture test) — place new tests in this region.
- `scripts/libraries/unchanged-output.ts` `captureRoute`/`captureSite` (read the wave-2 implementation as it exists in this worktree before writing assertions against it).
- `node_modules/playwright-core/lib/coreBundle.js` 26602 (redirect statuses the implementation uses), 26720-26726 (disposal error text "Request context disposed").
- `learnings/history/2026-09-26-fixture-serve-worker-thread.md` — in-test `http.createServer` is fine here (the event loop is free while `captureSite` awaits Chromium); that lesson only applies to blocking `spawnSync` children.
- This skill folder's `ponytail.md` — smallest server and page per test; share one `createServer` helper.

## 4. Change list and needed interfaces

Owned path: `test/deploy-core.test.ts` exclusively. Prerequisite: wave 2 landed (the new capture code). No shared test resource beyond the file itself.

Needed interfaces:
- `captureSite({ baseUrl: string, routes: string[] }) → Promise<SiteCapture>`; `SiteCapture.routes["/"].responses: {url, sha256}[]`.
- A tiny per-test helper: `const serve = (handler: (req, res) => void) => Promise<{url, server, close}>` modeled on `serveDistDir` (unchanged-output.ts:111), plus `node:http` import.
- SHA-256 expectations via `createHash("sha256").update(...).digest("hex")` (import from `node:crypto`, or reuse if already imported).

## 5. Do-not, reasons and exceptions

- Do not modify `unchanged-output.ts` — if a criterion cannot be tested against the landed implementation as-is (e.g. no page handle for C4), return a mismatch with evidence instead of editing the library. Exception: none.
- Do not modify fixtures — wave 1 owns them. Exception: none.
- Do not add a fake-page or unit-mock test — the standing design requires real Chromium + real local servers (a fake cannot show Chromium dropping consumed bodies or reset semantics). Exception: none.
- Do not use timers to assert settlement — the proof is the post-rejection unhandledRejection negative plus server connection state, both event-driven. Exception: a short `setTimeout(0)`/macrotask yield to let a flushed response attempt its fulfill is allowed; it bounds a happened-or-not observation, not a wait-for-event.
- Do not swallow errors in the test to make red green.
- Restated: library and fixtures untouched, real servers and real Chromium, event-driven settlement proof, mismatch instead of scope change.

## 6. Ordered steps

1. Read the landed wave-2 capture code; confirm the actual error messages it produces (URL naming, service worker naming) and write assertions to the real strings (substring matching on the URL and "service worker" semantics, not exact wording).
2. Add the `http` import and the `serve` helper.
3. Write tests C2-C7 in order, each in the gate-wiring region (criteria 1-6). Derive expected digests with `createHash`.
4. Run each new test alone: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "<test name>"`. Then all six together via a shared name prefix (name them `capture <behavior>` so `-t "capture "` selects them).
5. Run the changed gate command below.
6. Commit only `test/deploy-core.test.ts`; return the commit ID.

Advisory size: 1 file, under 30 turns.

## 7. Commands

- Targeted proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture "` (the six new tests)
- Changed gate: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a3d08d1e34d12959cb76b29cdda47a388fb4ca2f`

## 8. Done-when, evidence and report

Done when all six tests exist, each passes against the landed implementation, the gate is green, and one commit contains only the test-file change. Report commit ID, pasted test results, the exact error strings observed for C2/C5, and how C4's in-page check was realized.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

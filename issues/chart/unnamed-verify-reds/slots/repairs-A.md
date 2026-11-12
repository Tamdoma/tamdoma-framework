# Fork notes A: repairs

Slot A, 2026-11-11, main `5450d748cf`. Written before reading repairs-B.md. (A) is read or run by the door. (agent) came from a read-only fact agent, with the cited lines the pick depends on rechecked by A where marked.

## Q1 Remote-image (C1)

- Pick 1a. Reason: a request addressed to the recorder itself is by its own headers not a download through the recorder. The rule is exact, it holds whoever the sender is, and a build client that wrongly sent a path-only request for a remote host would still carry the remote Host and still count. Cost: a build step that talks to the proxy's own address as a server is not counted. That is not a remote download.
- Rejected 1b: one more diagnostic-only leaf. The test stays red about 1 run in 40 until a second chart. capture-settle-trace took that path for C3 and four more flips followed.
- Rejected 1c: the sender may be outside this repo. A free-port poller in a neighbour test needs the kernel to hand the recorder the same port out of about 28,000, which cannot explain 14 reds in about 310 runs (inference, not measured).
- Evidence:
  - better-than-training, `run.js` (agent, A rechecked the log lines): the recorder binds 127.0.0.1 port 0 before the build, records `method url` only, discards Host, User-Agent and the remote address, answers 502, and lives for the build, about 1 to 2 s in the red log n02 (A).
  - better-than-training, `package.json` (agent): `test:remote-image` is `node proxy-control.js && node run.js`, in the sequential lane rest-d, which runs beside rest-a, rest-b, rest-c and the other core members.
  - better-than-training, probe P1 (A, 2026-11-11, Node v26.13.0) and probe P2 (A, 2026-11-11, Node v26.13.0, Bun 1.4.4, curl 8.23.0), both free and local, scratch folder deleted. A recording proxy on 127.0.0.1 port 0 that logs method, URL, Host and User-Agent. Children with the proxy environment `run.js` sets. Result through the proxy: Node `GET http://example.invalid/a.png host=example.invalid`, `CONNECT example.invalid:443`, `GET http://127.0.0.1:<port>/direct host=127.0.0.1:<port>`. Bun the same three shapes with `ua=Bun/1.4.4`. curl `GET http://example.invalid/c.png`. Stray requests from processes without the proxy environment: `GET / host=127.0.0.1:<port>` from curl and from Node. Limits: three clients, no other request construction inside the build, and it does not say who sent the two `GET /` in the red logs.
- Witnesses. Intact: a clean build with a plain request fired at the recorder on purpose during the build passes and prints the request with its sender facts. Broken: the planted build fetch (`proxy-control.js`) is still red, and a path-only request carrying another Host is red.
- Pitfalls: a request with no Host header. Removed by the rule's default: anything not equal to the recorder's own address counts. The carried scope decision asks for the sender before a fix. 1a attributes the addressee by header and prints the sender facts for the next occurrence, it does not name the past sender. B may hold that this is not enough.
- Question the fork does not ask: none.

## Q2 Font browser (C2)

- Pick 2a. Reason: the helper already owns a private profile, a private port and its own shutdown, and scopes its blepsis calls through `BLEPSIS_RUNTIME_DIR`. Using it deletes the unscoped lifecycle instead of guarding it. The file stops being both a victim and a killer of other browsers. Cost: the helper must resolve the same pinned Chromium the capture records.
- Rejected 2b: a second copy of ownership logic the helper already has.
- Evidence (agent, A saw the quit and launch lines in the earlier map read): `capture-chain-evidence.ts` `assertSiteFonts` runs `blepsis quit` (181), `launch` (183), reads the port from stdout, `open_tab` per page (189), `connectOverCDP` (193), `browser.close` (208), `quit` (212). `chromeVersion` runs `quit` (267), `launch` (269), `<binary> --version`, `quit` (279). No call passes a profile, port or runtime argument. `page-measure.mjs` `launchIsolatedBrowser` (1010-1031) returns `{ runtimeDir, realDir, binaryPath, port, child }`, spawns Chrome with `--remote-debugging-port=0` and a profile under a minted runtime folder, resolves the binary from `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then the Playwright-managed Chromium. `closeBrowser` (1033-1044) stops it and removes the runtime. Both font tests import the functions directly and run a real browser.
- Witnesses. Intact: two font checks whose browser lifetimes overlap on purpose both give the right verdict, and a browser session another owner started before the check is still alive after it. Broken: the five font negatives still refuse naming the font, and the overlap witness is red against the old unscoped quit.
- Pitfalls: the capture records a Chrome version as provenance. Removed by a design line: the version comes from the binary the private launch used. `main` sets `process.env.CHROME_PATH`, which the helper honours second. Open for the plan: `CDP_BROWSER_BINARY` wins over it in the helper.
- Recorded only: `run-formspark-build-wiring-proof.ts:1420` also runs an unscoped `blepsis launch` (agent). It is not in the verify suite.

## Q3 Capture settle (C3)

- Pick 3a. Reason: in the 2026-11-05 trace the second navigation's own document request also reached Node about 1.9 s after its `goto` start, at the same instant as the late `/a` request, while page tasks kept round-tripping. The whole request path lagged and a page task is not a barrier for it. Any fixed window is the same defect with another number. Cost: the two bound tests keep their rare reds.
- Rejected 3b: `capture fails its settle bound ... load-blocking request` failed because Node had seen no request when a 1 s bound fired. No message can name a request Node has not seen, so its repair is a test-design question, a wall-clock bound shorter than the lag. `capture enforces its settle bound ... load handler` measured 2,404 ms against 1,800 ms and has no shown mechanism. One flip each.
- Evidence:
  - better-than-training, `unchanged-output.ts` `captureRoute` (A, read 2026-11-11): `pending` holds only requests whose Playwright `request` event arrived (687-689). `settle` loops a page task (`page.evaluate` with `setTimeout 0`) and returns once `loaded && pending.size === 0` held for `settleQuietWindowMs = 100` (732-749). The comment at 728-731 states the gap itself: the request event rides a different emitter and can arrive after a page task under load. Every request is intercepted by `context.route("**/*")` (720).
  - better-than-training, red log of ranked-window-assignment, 2026-11-05, read through `akrogon log` (A): `+46ms goto start`, `+60ms load`, `+164ms goto start`, `+2099ms request /a?w=390`, `+2100ms main-document request`, `+2109ms request /a?w=1440`. The first-width digest is missing.
  - better-than-training, `deploy-core.test.ts` 10118-10339 (A): the fixture page starts `fetch('/a')` from an inline script, before load.
  - practitioner, Martin Fowler, "Eradicating Non-Determinism in Tests", 2011-04-14, read 2026-11-11: never a bare sleep, wait on the condition. A quiet window is a bare sleep.
- Witnesses. Intact: with the observation of a started request delayed past the old window in a controlled way, both widths still record `/a`, `/b` and `/loaded.txt`. Broken: the same delay is red against the old window, and a request that never finishes still fails the capture at its bound.
- Pitfalls: the plan finds no ordered barrier. Removed by a design line: the leaf then stops and says so, it does not ship a longer window. A barrier that changes what the page loads. Removed by a done-criterion: the recorded responses of an untouched fixture are byte-equal before and after.
- Question the fork does not ask: whether a barrier exists at all. One candidate A sees, unproven: a marker request the page sends after its page task, fulfilled locally, observed through the same `request` path, so every earlier request of that frame was observed before it.

## Q4 Kit teardown (C4)

- Pick 4a. Reason: the library already removes each fixture root at process exit, where no hook deadline applies. The `afterAll` in `local-dev.test.ts` repeats that work under a 5 s deadline. Deleting it removes the mechanism and adds nothing. The other two files and their guard are a blocking check, and their removal is the operator's. Cost: the guard and two 60 s timeouts stay until that review.
- Rejected 4b: deletes a blocking test without the operator.
- Rejected 4c: the 2026-10-20 fix again. A source-text guard with a file list misses the next file, as it missed this one.
- Evidence:
  - better-than-training, `fixture-install/index.mjs` `createFixtureRoot` (A, read 2026-11-11): `process.on('exit', dispose)` at 66, `dispose` is `fs.rmSync(root, { recursive: true, force: true })` at 62, the root is a `mkdtemp` under `os.tmpdir()` at 29, installed with `bun install --backend=copyfile` at 45.
  - better-than-training, `local-dev.test.ts` (A): one `afterAll` with no timeout that disposes every root, 14-16. Three tests create a fixture each (agent).
  - better-than-training, `teardown-timeout.test.ts` (A): a text scan of `cache-response.test.ts` and `worker-response.test.ts` that requires at least one `afterAll` with a numeric timeout in each.
  - better-than-training, red log u02 (A): `(fail) (unnamed) [6139.57ms]` in `test:emdash-kit`. `package.json`: `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/` (agent). Bun 1.4.4, no timeout in `bunfig.toml` (agent).
- Witnesses. Intact: after `test:emdash-kit` exits, none of its fixture roots is left. Broken: a removal held longer than the default hook deadline is red against the old `afterAll` and green without it.
- Pitfalls: the exit removal may not run for every file under `--isolate`. Open for the plan, with the intact witness as its proof. If it does not run, the plan names another place without a hook deadline. A fixture's dev server still running at exit. The tests stop it in `finally`. The agent saw one test reassign `server` without stopping the first (local-dev.test.ts 129, 136, low confidence). Open for the plan.
- Question the fork does not ask: none.

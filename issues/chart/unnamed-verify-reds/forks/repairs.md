# Repairs

## Question

One question per cause leaf the scope fork kept. Each asks what the leaf promises, not how it is coded. Paths are under `.claude/`.

Q1. What does the remote-image leaf (C1) change? The recorder in `skills/dev-build-astro/test/remote-image/run.js` counts every request that reaches its port, and red logs show two `GET /` nobody has attributed.

- 1a The recorder stops counting a request addressed to the recorder itself: origin-form (a path, not a full URL) with a Host header equal to the recorder's own address. It prints such a request with its sender facts (User-Agent, Host, remote port) and does not fail. Every full-URL request, every `CONNECT` and every origin-form request with another Host still fails the test.
- 1b The recorder only adds the sender facts to its failure line. The test keeps failing on a stray request. The fix waits for a red log that names the sender.
- 1c The leaf finds the sender and stops it where it is sent. The recorder is unchanged.

Q2. How does the font check (C2) get its own browser? `workflow/scripts/capture-chain-evidence.ts` `assertSiteFonts` and `chromeVersion` run `blepsis quit` and `blepsis launch` with no profile, port or runtime argument.

- 2a The file takes a privately owned browser from the existing helper (`launchIsolatedBrowser` and `closeBrowser` in `skills/_shared/libraries/page-measure.mjs`) for the font check and the Chrome version read. Every unscoped `quit`, `launch` and `open_tab` in the file is deleted.
- 2b The file keeps its own launch sequence and scopes each blepsis call to a private runtime folder through the environment, without the helper.

Q3. What does the capture settle leaf (C3) promise? `skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` `captureRoute` leaves a width after 100 ms in which Node saw no pending request. The 2026-11-05 trace (slots/map-B.md V70) shows a request the page had started reaching Node about 2 s later.

- 3a The fixed quiet window is replaced by an ordering proof: a width is left only after a barrier that travels the same path as the page's requests shows that no earlier request is still unobserved. No wall-clock constant decides settle except the settle bound. The leaf covers the two digest tests (`capture waits for the current document load...`, `capture waits for a fetch chained...`, 11 flips). The two bound tests (`capture fails its settle bound ... load-blocking request`, `capture enforces its settle bound ... load handler`, 1 flip each) are recorded as unresolved in Off route.
- 3b The same as 3a, and the two bound tests are also in the leaf.

Q4. How does the kit teardown (C4) stop running past the hook deadline? `skills/dev-build-astro/test/emdash-kit/local-dev.test.ts` removes up to three installed fixture folders in an `afterAll` with Bun's default deadline. `skills/_shared/libraries/fixture-install/index.mjs` `createFixtureRoot` already registers the same removal on process exit.

- 4a `local-dev.test.ts` stops removing fixture folders in a hook and relies on the library's process-exit removal. The other two test files and the guard `teardown-timeout.test.ts` stay as they are. Their redundancy is carried to framework-check-review, where the operator decides removals.
- 4b The same removal of hook disposal in all three test files, and the guard `teardown-timeout.test.ts` is deleted with them in this leaf.
- 4c `local-dev.test.ts` keeps its `afterAll`, gets the explicit 60 s hook timeout the other two files have, and joins the guard's file list.

### Carries

- Scope fork Taken (forks/scope.md): C1 to C4 are one leaf each in one issue. A leaf is a bounded outcome ready for planning, not a prescribed implementation. C1 attributes the `GET /` sender in a bounded local witness before a fix and does not ignore `GET /` without that attribution. No longer sleep for C3, no larger default timeout for C4. Each leaf names its write surface and its intact and broken witness. A witness uses private resources and exercises the concurrency its mechanism needs. Owning-suite evidence and the aggregate verify stay required.
- verify-revisit cut-rules Q5 (issues/chart/verify-revisit/forks/cut-rules.md): fix the cause or fold into a proven survivor. No quarantine, no reruns, no blanket timeout raise. Leaf proof: mechanism removed, intact and broken cases give expected verdicts, aggregate verify green.
- Signposts (forks/signposts.md `## Taken`): class of repeat failures first. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. Operator, 2026-11-11: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks.
- Map: slots/map-merged.md, slots/map-A.md, slots/map-B.md.

## Findings

Slots: blind notes in slots/repairs-A.md and slots/repairs-B.md, merged in slots/repairs-merged.md. B's rebuttal is slots/repairs-rebuttal-B.md (RR1, RR2). B's final-shape check is slots/repairs-final-check-B.md (F1). Tags cite a line that slot wrote.

Q1 remote-image (C1)
- better-than-training, `run.js`, read 2026-11-11 (A,B): the recorder binds 127.0.0.1 port 0 before the build, records `method url` only, answers 502, and discards Host, User-Agent and the remote address. The verdict is `no network attempts during build`, true only for zero recorded requests. The build child gets `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY=''`, `NODE_USE_ENV_PROXY=1`. The recorder lives about 1 to 2 s.
- better-than-training, `package.json`, read 2026-11-11 (A): `test:remote-image` is `node proxy-control.js && node run.js`, in the sequential lane rest-d, beside the other core members.
- Probes P1 (forks/scope.md), P2 and P3 below (A).
- 1a holds whoever the sender is (A). 1a accepts self-addressed traffic from every sender, build subprocesses included, so it changes the zero-request blocker and is the operator's decision (B RR1). The rule must name both Host forms, `127.0.0.1:<port>` and `localhost:<port>`, and must not widen to all local-looking addresses (B RR2). A agrees with both.
- 1c is no longer a repo repair: the sender is a user service outside this repo (A, B RR1).

Q2 font browser (C2)
- better-than-training, `capture-chain-evidence.ts`, read 2026-11-11 (A,B): `assertSiteFonts` runs `blepsis quit`, `launch`, reads the port from stdout, `open_tab`, `chromium.connectOverCDP`, `browser.close`, `quit`, none scoped to a runtime folder. `chromeVersion` runs `quit`, `launch`, `<binary> --version`, `quit`. `main` sets `process.env.CHROME_PATH`.
- better-than-training, `page-measure.mjs`, read 2026-11-11 (A,B): `launchIsolatedBrowser` returns `{ runtimeDir, realDir, binaryPath, port, child }`. `closeBrowser` stops only that runtime and removes its folder. `bc` passes the runtime through `BLEPSIS_RUNTIME_DIR`. Binary order: `CDP_BROWSER_BINARY`, `CHROME_PATH`, Playwright Chromium.
- Probe P4 below (A).
- A restored unscoped quit need not reach a private runtime, so "restore one unscoped quit" is not a reliable broken witness. The witness must show the cross-owner failure itself (B F1). A agrees.
- Recorded only: `run-formspark-build-wiring-proof.ts` runs an unscoped `blepsis launch`, outside the verify suite (A).

Q3 capture settle (C3)
- better-than-training, `unchanged-output.ts` `captureRoute`, read 2026-11-11 (A,B): `pending` is filled by Playwright's `request` event. `settle` loops a page round-trip and returns when `loaded && pending.size === 0` held for `settleQuietWindowMs = 100`. `context.route("**/*")` intercepts every request.
- better-than-training, red log of 2026-11-05 read through `akrogon log` (A,B; slots/map-B.md V70): `+46ms goto start`, `+60ms load`, `+164ms goto start` for the next width, `+2099ms request /a?w=390`. The first width's digest is missing. Page round-trips kept answering while the request observation was 2 s late, so a page round-trip does not order against request observation (A,B).
- practitioner, Martin Fowler, "Eradicating Non-Determinism in Tests", 2011-04-14, https://martinfowler.com/articles/nonDeterminism.html, read 2026-11-11: no bare sleeps, wait for the condition. Agrees with both picks.
- better-than-training, `deploy-core.test.ts`, read 2026-11-11 (A,B): five capture settle cases: chained fetch, load-blocking bound (bound 1000 ms, expects `/hang.img` named), hung after load, bound while the load handler blocks (bound 500 ms, asserts under 1800 ms), previous-document load.
- Open, not proven at charting (A,B): which stream supplies the order. A's candidate is a marker request the page sends, fulfilled locally, observed through the same `request` path. No probe at charting could force the 2 s delay in the browser, so the candidate has no measurement.

Q4 kit teardown (C4)
- better-than-training, `local-dev.test.ts`, read 2026-11-11 (A,B): one `afterAll` disposes every fixture root with no timeout of its own. Each allocating test has a 300,000 ms lifetime.
- better-than-training, `fixture-install/index.mjs` `createFixtureRoot`, read 2026-11-11 (A,B): `dispose` is a synchronous recursive removal, also registered on process `exit`.
- Probes B-P2 and B-P3 below (B). They refute 4a. A withdrew 4a.
- `worker-response.test.ts` `afterAll` also awaits `mf.dispose`, which a root removal does not replace (B).

Probe P2 (A, free, local, 2026-11-11)
- Command: a recording HTTP server on 127.0.0.1 port 0 logging method, URL, Host and User-Agent. Children with the proxy environment `run.js` sets: `node` fetch, `bun` fetch, `curl`, each on an http URL, an https URL and the server's own port. Then plain requests to the port from `curl` and `node` without that environment.
- Identity: the local user, no key. Versions: Node v26.13.0, Bun 1.4.4, curl 8.23.0.
- Result: through the proxy, Node `GET http://example.invalid/a.png host=example.invalid`, `CONNECT example.invalid:443`, `GET http://127.0.0.1:<port>/direct host=127.0.0.1:<port>`. Bun the same three shapes. curl `GET http://example.invalid/c.png`. Without the proxy environment: `GET / host=127.0.0.1:<port>`.
- Cleanup: scratch folder deleted.
- Limits: three clients. It does not test other request construction inside the build.

Probe P3 (A, free, local, 2026-11-11, started 15:44:27Z)
- Command: a `node` script opening a fresh HTTP listener on 127.0.0.1 port 0 every 3 s, each alive 3 s. For each request it logged method, URL, Host, User-Agent and the peer process, found from the peer port with `ss -Htnp "sport = :<port>"` and `/proc/<pid>/cmdline` with parents. A self-test request from `curl` was attributed correctly.
- Identity: the local user, no key. Versions: Node v26.13.0, `ss` from iproute2.
- Result: four cycles (15:44:48Z, 15:45:33Z, 15:46:21Z, 15:47:09Z), each exactly two requests to the listener open at that moment: `GET / host=127.0.0.1:<port>` and `GET / host=localhost:<port>`, `ua=Go-http-client/1.1`, peer `/home/ivan/.local/bin/moshi-hook serve <- systemd --user`. No other sender. This corrects slots/repairs-merged.md, which was written after the second cycle.
- Cleanup: scratch folder deleted, probe process stopped.
- Limits: a few minutes on one machine. Not tested with the service stopped. It shows this sender makes the exact red signature at a fitting rate, not that every historical red was this sender.

Probe P4 (A, free, local, 2026-11-11T15:54:13Z, HEAD 1a3c6108f2)
- Command: a `node` script importing `launchIsolatedBrowser` and `closeBrowser` from `.claude/skills/_shared/libraries/page-measure.mjs`. It launched two browsers, read `http://127.0.0.1:<port>/json/version` on each, closed the first, read both again, closed the second.
- Identity: the local user, no key. `CDP_BROWSER_BINARY` and `CHROME_PATH` unset. Versions: Node v26.13.0, blepsis 0.1.0, Chrome/153.0.8010.12 from `~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome`.
- Result: two different runtime folders under `/run/user/1000/` and two different ports. After the first close the first port refused and the second still answered. Both runtime folders were gone after their own close. Exit 0.
- Cleanup: both browsers closed by the script, scratch folder deleted.
- Limits: it shows the helper's private ownership with both binary variables unset. It does not show which binary the helper picks when `CDP_BROWSER_BINARY` and `CHROME_PATH` differ, and it does not run the font check.

Probe B-P2 (B, free, local, 2026-11-11, full record in slots/repairs-B.md `## Local probe record`)
- Command: the repo's pinned Bun, `node_modules/bun/bin/bun.exe`, run as a direct script, `test`, `test --isolate` and `test --isolate --parallel=2` on generated children that call the real `createFixtureRoot(seed, { installs: [] })` and do not dispose. The parent checks the recorded roots after child exit.
- Identity: the local user, no key. Versions: Bun `1.4.3-canary.1+620b50f6a` (pinned) and system Bun 1.4.4.
- Result: the direct script left 0 of 1 roots. Every `bun test` mode left 2 of 2, on exit 0 and on a module throw.
- Cleanup: the parent deleted the scratch directory and checked it absent.
- Limits: tiny fixtures without installs. No installed-folder deletion time, no forced kill.

Probe B-P3 (B, free, local, 2026-11-11, same record)
- Command: the same pinned Bun with `test --isolate` on children whose single test uses the real helper and calls `dispose` in `finally`.
- Result: passing case 0 of 1 left. Deliberate throw inside `try` 0 of 1 left. Empty `finally` 1 of 1 left.
- Cleanup and limits: as B-P2. It does not prove cleanup after a test timeout or a forced kill.

Probe P5 (A, free, local, 2026-11-11T15:59:56Z, after the round was answered, evidence for the C3 plan)
- Command: a `node` script using the repo's `playwright-core`. It launched its own headless Chromium with `chromium.launchServer`, found that browser's network process (`network.mojom.NetworkService`) with `ps`, and routed every request with `context.route("**/*")` like `captureRoute`. Round 1, for each of fetch, image, stylesheet, script and XHR: `SIGSTOP` the network process, start one request `/a` in the page, run page round-trips (`setTimeout 0`) for 300 ms, start a marker `fetch('/__m')` in the page, wait 1.5 s, `SIGCONT`. Round 2, 100 runs: the page runs `fetch('/a').then(() => fetch('/b'))`, and Node starts the marker in the page when it sees `/a` finish.
- Identity: the local user, no key. Versions: Node v26.13.0, playwright-core's Chromium 153.0.8010.12.
- Result, round 1: while the network process was stopped the page answered 494 to 925 round-trips in 300 ms and Node saw no request, for all five kinds. After resume Node saw `/a` first and the marker second, for all five kinds. Result, round 2: the marker was never seen before `/b`, 0 of 100.
- What it shows: stopping the network process of a private browser reproduces the 2026-11-05 red order on demand (page round-trips continue, request observation stalls). A marker request started in the page after an earlier request is observed after it.
- Cleanup: the script closed its browser, scratch folder deleted.
- Limits: one machine, one Chromium version, one frame, five request kinds, an idle host in round 2. Not covered: service workers, frames, requests the page starts later from style or layout, and whether a marker fits `captureRoute`'s recorded responses. It is a measurement for the plan, not a chosen mechanism.

Probe P6 (A, free, local, 2026-11-11T15:57:34Z to 16:00:32Z, HEAD 1a3c6108f2): the owning cases at the base
- Command, the repo's pinned Bun `node_modules/.bin/bun` (`1.4.3-canary.1+620b50f6a`), one after another:
  - `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts ./.claude/workspaces/seo/satellite-network/test/chain-capture-refresh.test.ts`
  - `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "capture"`
  - `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts ./.claude/skills/dev-build-astro/test/emdash-kit/teardown-timeout.test.ts`
- Identity: the local user, no key.
- Result: exit 0 three times. 10 pass in 2 files (74.2 s), 23 pass in 1 file (38.9 s), 11 pass in 2 files (64.2 s).
- Cleanup: logs in the door's scratch folder, deleted at the end of the pass. The tests clean their own folders.
- Limits: this host, one run. It shows the cases the leaves must keep are green before the leaves start, nothing about the leaves' code, and one green run says nothing about the flake rate.

Later finding, C4 (A, `local-dev.test.ts` read 2026-11-11): the third allocating test (`startLocalEmDash listens on the requested origin when the project already has a server`) starts two servers and stops only the second in its `finally`. Whether the second start ends the first is not read. `dispose` is safe to call twice (`fixture-install/index.mjs` `createFixtureRoot`).

Later finding, C2 (A, `capture-chain-evidence.ts` read 2026-11-11): `chromeVersion` takes the binary path from what `blepsis launch` prints and runs `<binary> --version`. Its only caller is `main`, which stores the result as the manifest's `versions.chrome`. `main` sets `process.env.CHROME_PATH` to playwright-core's Chromium before that. `assertLighthouseChromium` refuses with `CHAIN_CHROMIUM_MISMATCH` and compares against `installedChromium().browserVersion`, not against `chromeVersion`. Launch and navigation failures of the font check refuse with `CHAIN_FONT_REFUSED`, version discovery failures with `CHAIN_VERSION_DISCOVERY`.

Later finding, C2 binary (A, after B's leaf review L2, read 2026-11-11): blepsis's own `launch` picks `CDP_BROWSER_BINARY`, else the first Chrome-family browser on PATH (blepsis `SKILL.md`, `scripts/cdp-core.mjs`). It does not read `CHROME_PATH`. So today the font check and the version read run in the machine's desktop Chrome. On this machine that is `/usr/bin/google-chrome-stable`, Google Chrome 156.0.8078.79, and the committed capture manifest (`fixture-network/homepage-chain/audit-evidence/manifest.json`) records `versions.chrome: 156.0.8078.79` beside `versions.chromium: 1243`. The helper picks `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium, never a browser found on PATH (`page-measure.mjs` `resolveBrowserBinary`). No code compares `versions.chrome`: the recording is bound by `versions.renderer_version`, `versions.lighthouse_version` and `versions.chromium_revision` (`chain-evidence.ts`), and the tests read `renderer`, `lighthouse`, `blepsis` and `chromium`.

## Taken

A's pick under autopilot, 2026-11-11: `1a 2a 3b 4d`, as printed in the round. Not operator words. The final shape was checked once by B (slots/repairs-final-check-B.md), and its one finding is adopted under Q2.

Q1 — 1a. No C1 leaf in this chart. The repair proposal is carried to framework-check-review for the operator.
- Reason: the proposed rule changes what a blocking check accepts. Signpost: the operator decides every change to what blocks.
- The proposal carried: the recorder stops counting, from every sender, a path-only request whose Host is the recorder's own listener in exactly two forms, `127.0.0.1:<recorder port>` and `localhost:<recorder port>`, and prints each one with method, URL, Host, User-Agent and remote port. Every full-URL request, every `CONNECT`, every path-only request with another Host or port, and a request with no Host still fail. Stated cost: a build step that sends a path-only request to the recorder's own address is no longer counted. Proof asked of a later leaf: both P3 requests together pass and are printed, another Host and another port are red, the planted build fetch stays red. Evidence: P1, P2, P3.
- Rejected 1b in the round's wording (A decides the fix now): B's standing position is that this is the operator's decision. A agrees.
- Rejected, diagnostics only (the fork's first 1b): the sender is already attributed, so more diagnostics buy nothing.
- Rejected 1c: the sender is `moshi-hook`, a user service outside this repo. Stopping it there is the operator's machine setup, and the next port checker breaks the test again.
- Correction to forks/scope.md Taken Q2: C1 is not a leaf of this chart. Appended there with this date.
- Cost accepted: `test:remote-image` keeps failing about 1 run in 40 until the operator answers.

Q2 — 2a. The font check and the Chrome version read use the existing private-browser helper.
- Reason: it removes the shared part instead of guarding it. Signposts: class of repeat failures first, and a fragile part may be replaced by a simpler one when its existing proofs still pass.
- Rejected 2b: a second owner for the same job.
- Binding: `assertSiteFonts` and `chromeVersion` take their browser from `launchIsolatedBrowser` and release it with `closeBrowser`. No unscoped `blepsis quit`, `launch` or `open_tab` stays in `capture-chain-evidence.ts`, error and finally paths included. The recorded Chrome version is the version of the binary the private launch used. The lighthouse-major mismatch refusal stays. Every font negative, the refresh refusal, `document.fonts.ready` and the platform-font evidence stay.
- Binding, witness: two font checks held overlapping by a barrier, once with both passing and once with the first refusing a font. The held one finishes its own check. Private runtime folders are gone after their owners finish. Broken witness (B F1, adopted): the cross-owner failure itself must be observed, by restoring shared ownership or by pointing the first owner's cleanup at the held owner. A particular unscoped call spelling is not required.
- Open for the plan: the expected binary when `CDP_BROWSER_BINARY` and `CHROME_PATH` differ.

Q3 — 3b. The quiet window is replaced by an order proof, and the bound cases stay in the leaf.
- Reason: the repair changes the wait the bound tests use, so a leaf without them could call itself done without showing the bound still works. Signpost: class of repeat failures first. A moved from 3a to B's 3b.
- Rejected 3a: smaller, but leaves the bound unproven after the change.
- Binding: the fixed quiet window is removed. A width is left only after an order proof on the request-observation path that feeds `pending`. No wall-clock constant decides settle except the settle bound. Witness: a controlled delay of that observation past the old window is red against the old rule and green against the replacement, with `/a`, `/b` and `/loaded.txt` recorded at both widths.
- Binding, bounds: once a hung request is observed, the capture fails at its bound naming route, width and URL. With page work held blocked, the bound rejects without that page task finishing, with no unhandled rejection, and the barrier is cancelled. A request that never reached observation is not invented in the message. No existing case is weakened, the under-1800 ms assertion included, and the continued-ping case stays.
- Not promised: that the two live bound tests never go red again on a starved host. The door reads them in later merge runs.
- Open for the plan: which stream supplies the order. If the plan cannot show an order proof with a local witness, the leaf stops and reports. It ships no longer window.

Q4 — 4d. Each test removes its own fixture folder.
- Reason: the short hook deadline no longer applies and no new number is added. Signpost silent, operator value: removing over adding.
- Rejected 4a: refuted by B-P2. Rejected 4b: removes a blocking guard without the operator. Rejected 4c: a larger hook budget and a longer hand-kept list.
- Binding: the aggregate `afterAll` in `local-dev.test.ts` is deleted. Each allocating test calls the fixture's `dispose` in its own `try/finally`, inside its existing 300,000 ms lifetime, so that a failed server start still disposes and a started server is stopped first. `cache-response.test.ts`, `worker-response.test.ts` and `teardown-timeout.test.ts` are unchanged.
- Binding, witness: a parent runs an isolated child test with the real helper and no installs, and finds no root after success, an ordinary failure and a start rejection. A child without the per-case dispose passes its own assertion and the parent's leftover check is red.
- Not claimed: cleanup after a test timeout or a forced kill.
- Recorded only, for framework-check-review: the library's process-exit removal does not run under `bun test`, and the other two files' hooks with their guard.

Cut: one issue, three leaves, C2, C3 and C4, no dependency between them.

Consultant dissent: none standing. B's RR1 (authority for 1a) and RR2 (both Host forms) are adopted in Q1. B's F1 is adopted in Q2.

Correction by A under autopilot, 2026-11-11, to Q2, after B's leaf review (slots/leaves-B.md L2). Not operator words. The open question "the expected binary when `CDP_BROWSER_BINARY` and `CHROME_PATH` differ" is closed: the font check and the version read take the helper's existing order, `CDP_BROWSER_BINARY`, then `CHROME_PATH`, then playwright-core's Chromium. Stated consequence: on a machine without `CDP_BROWSER_BINARY` the font check moves from the desktop Chrome found on PATH to the pinned Chromium, and a later capture records that Chromium's version as `versions.chrome`. The committed manifest keeps its recorded value and the leaf re-records nothing. Reason: the accept and refuse rule of the font check does not change, the browser stops depending on what the machine has on PATH, and the existing font cases must still pass (signpost 3a). No reader compares `versions.chrome`.


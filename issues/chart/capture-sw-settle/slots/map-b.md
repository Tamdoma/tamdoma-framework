# Map (B), 2026-11-29: capture-sw-settle and emdash-start-flakes

## What I ran

All from scratch files outside the repo, no repo edit. The door stopped my load loop; nothing of mine is still running and the scratch files are deleted.

- R1: the two "settles every handler" tests alone, 40 runs under 64 busy loops (2x CPU oversubscription): 40 pass.
- R2: the whole `deploy-core.test.ts` (468 tests) with a preloaded `unhandledRejection` logger: 1 unloaded run (25 s) and 7 runs under 96 busy loops (35 to 44 s each): all pass, zero unhandled rejections logged. An 8th run was stopped.
- R3: `createFixtureRoot` of the emdash-kit site under that load: 320 ms for 931 MB. The install is not a cost.
- R4: "startLocalEmDash rejects at its deadline" alone under that load: pass in 5.6 s.
- R5: start, first fetch, `stop()` twice on one fixture under that load: start 5.2 to 7.6 s, first fetch 13.7 to 19.2 s, `stop()` 0.6 s, no process left in the fixture folder after `stop()`.

Meaning: 3x CPU oversubscription reproduces neither flake. Either the cause needs much deeper starvation (the repo's `CPUQuota=15%` rule slowed a cold start from about 6 s to 62-109 s), or it needs the real neighbouring lanes.

## Chart 1: capture-sw-settle

### 1. Causes

No cause is proven. Evidence tier for all three: code read, not reproduced.

- K1, product race, most likely. `captureRoute` in `scripts/libraries/unchanged-output.ts` learns of a service worker only from the browser's `serviceworker` event (`onServiceWorker`). The refusal races two wall clocks in the same function: `page.goto(..., timeout: 30_000)` and the settle bound (`DEFAULT_SETTLE_TIMEOUT_MS`, 30 s). The test holds `/hold` open, so settle can never finish. If the worker target attaches later than 30 s, the capture rejects with `capture did not settle ... unfinished requests: <base>/hold`. That text has no `/sw.js`, so `expect(message).toContain(served.url + "/sw.js")` goes red. Starting a service worker is the heaviest browser step in this file, which fits this test flipping 5 times and its sibling once. Trigger: starvation. Fault: a clock decides which message wins.
- K1b, same race, product-only side. Without a held request, settle can finish before the worker target attaches, and `captureSite` resolves a site that registers a service worker. The test's `/hold` hides this. A real site could pass the gate this way.
- K2, late rejection charged to this test. Playwright's server half runs inside the test process (`createInProcessPlaywright` in `playwright-core/lib/coreBundle.js`, 1.63.0). `expectNoUnhandledRejection` listens for any process-wide rejection for 10 timer turns. I found no uncaught path: every promise in `captureRoute` and `captureSite` has a handler attached at creation, and the `CRServiceWorker` constructor catches its sends. R2 logged none. Class: leaked handle, if it exists.
- K3, ruled out by reading: the `/hold` and `/sw.js` route handlers cannot change the asserted text. A `/sw.js` handler failure also names `/sw.js`, and a `/hold` failure after the refusal does not replace `firstFailure`.

### 2. Forks

- F1 how the capture learns of a registration.
  - 1a (pick) count `navigator.serviceWorker.register` calls in the existing `addInitScript`, beside the fetch and XHR counters, and read the count and script URL in `pageTask`. The refusal then rides the page round-trip settle already makes, so no clock and no target-attach timing decides it. Keep `onServiceWorker` as a second source. Cost: small product change. Could break: a page that replaces `navigator.serviceWorker`. The init script runs first, same as the fetch proxy.
  - 1b raise the bounds. Foreclosed by signpost 2a unless a measured floor shows it, and it leaves K1b.
  - 1c test only: drop `/hold`. Makes the test hit K1b and resolve. Wrong.
- F2 which message wins when both a registration and a bound are true. Pick: the registration, checked before the settle-bound rejection is built. Cost: one read in the bound path.
- F3 the 10-turn window in `expectNoUnhandledRejection`. Pick: leave it until the probe shows a late rejection. Changing it now would be a guess.

### 3. Pitfalls

- The fix lands and the flake stays because the real text was K2. Removed by the door's probe before the leaf opens.
- A page-side counter misses a worker registered from an iframe or another worker. Removed by keeping `onServiceWorker` and counting in frames the way `pageTask` already sums frame counters.
- `deploy-core.test.ts` is 11,400 lines and many leaves touch it. Removed by a narrow owned region: the two "settles every handler" tests and one new test.

### 4. Family

- "capture reset asset rejects naming its URL and settles every handler" shares the helper but not K1. Its text comes from a route handler failure, not from a browser event. F1 does not fix it. Its one flip (2026-11-23) stays unexplained, and only K2 would cover both.
- Any real site that registers a service worker (K1b).

### 5. Proof and probe

- Proof for F1 and F2: a test that delays the worker target. Wrap `sharedCaptureBrowser.newContext` (the file already does this) so the context's `serviceworker` event is withheld, serve a page that registers `/sw.js` with no held request, and expect the rejection to name `/sw.js`. Red on main (the capture resolves), green after. A second case with `/hold` and `settleTimeout: 500` expects `/sw.js` in the text, red on main with "did not settle".
- Probe for the door: `bun run test:cf-workers-deploy` (the real script, `--parallel=3`) looped under the `CPUQuota=15%` rule with a preloaded `unhandledRejection` logger kept outside the repo, logs kept for every red run. If that stays green, loop it beside `bun run framework:verify:core`. Read which assertion fails: the text check (K1) or `expect(late).toEqual([])` (K2).

### 6. Leaves

- L1 sw-register-signal: F1 and F2 in `unchanged-output.ts`, the two proof tests. Opens only if the probe shows K1, or records "link to field failure unproven" per signpost 3a.
- L2 opens only if the probe shows K2, aimed at the rejection the logger names.
- Overlap: no open leaf owns these files. static-head-and-urls (check.repair) works in emdash paths.

## Chart 2: emdash-start-flakes

### 1. Causes

- E1, test budget tighter than the work, most likely for the two-start tests. Tier: measured numbers, arithmetic, not reproduced. The 2026-11-19 leaf measured a cold start at 62 to 109 s under `CPUQuota=15%` and sized the launcher deadline at 240 s. Three tests do two starts inside one 300 s bun timeout: "resolves after listen on 127.0.0.1 and localhost", "listens on the requested origin when the project already has a server", "a same-port restart waits for the replacement Astro server". Two starts at the measured floor are 218 s before any fetch. Each test then does an unbounded first `fetch`, a cold page compile that R5 shows costs about 2.5 times a start. Fault: starvation, with test budgets that the repo's own sizing rule does not cover.
- E2, timeout cascade. Tier: code read. When bun times out one of these tests, its `finally` (`server.stop()`, `root.dispose()`) runs late or not at all. An Astro group can outlive the test and load or fail the next test in the file, and then `test:e2e:emdash-kit`, which runs next in `framework:verify:rest-a`. This fits several emdash rows flipping in one run (2026-11-24 page-data-derivation at 18:38Z and 19:48Z).
- E3, port reuse race in the tests. Tier: code read. `freePort()` closes its probe socket, and Astro binds the port seconds later. A neighbouring lane can take it. Astro then moves to the next port, `ownsDevLock` never sees the requested port, and the start runs to its 240 s deadline. `local-dev-replace.test.ts` does the same with `Bun.listen` then `stop`.
- E4, `stop()` on the success path. Tier: code read, clean in R5. The returned `stop()` runs `astro dev stop`, which sends SIGTERM to the lock's PID only, waits `GRACEFUL_SHUTDOWN_TIMEOUT` (5 s, `astro/dist/cli/server.js` `stopExistingServer`), then SIGKILLs that one PID. Under load the 5 s can pass, the `workerd` child is orphaned inside the fixture, and `root.dispose()` deletes a folder a live process writes to. `stopChild` on the failure path kills and waits for the whole group. The success path does not. Class: leaked handle in product code. `--force` replacement goes through the same `stopExistingServer`.
- E5, "rejects at its deadline and leaves no child on the port" (4 flips, the most). Tier: code read, R4 clean. Its only clock is `expect(rejectedAfterMs).toBeLessThan(CONFIG_WAIT_MS)`: a 5 s deadline plus `stopChild` (a `ps -A` loop) must end inside 31 s. I see no other load-sensitive assertion in it. An early child exit would fail `toContain("deadline")`, and I found no reason for one. This test also sits second in its file, so E2 from the first test can hit it.
- Not a cause: the fixture install (R3).

### 2. Forks

- G1 the success-path stop.
  - 1a (pick) `stop()` ends the process group and waits for its members, the same code as `stopChild`, then removes the config. Astro's lock is removed by the dying server or by `astro dev stop` run first. Removes E4 and makes "leaves no live child" true on both paths. Cost: product change in `local-dev.ts` and its byte-identical site copy, under the Node shim. Could break: the "stop leaves no server" test, which reads `astro dev status`. Keep the `astro dev stop` call ahead of the group kill.
  - 1b leave `stop()`, make tests wait for the group. Leaves the leak in consumer projects.
- G2 the two-start budgets.
  - 2a (pick) one start per test. Split the two-host test into two tests, and size any remaining two-start test's timeout from a measured floor under the `CPUQuota=15%` rule, as signpost 2a allows. Cost: more tests, same coverage.
  - 2b raise 300 s without a measurement. Foreclosed.
- G3 the first fetch.
  - 3a (pick) keep it, since "a request sent right after resolve gets an HTTP response" is the criterion, and include it in the measured floor of G2.
  - 3b swap it for a TCP connect. Weakens the criterion.
- G4 the port.
  - 4a (pick) the tests stop choosing a port early. Pass a port only where the test is about the port, and elsewhere hold the reservation until just before spawn, or have the launcher fail fast when Astro's lock names another port instead of waiting 240 s. The fast failure is the smaller change and turns a 240 s hang into a clear message.
  - 4b leave it. Keeps a rare 240 s red.
- G5 the 31 s clock assertion in the deadline test. Pick: delete that one line. The message check `reached its 5000 ms deadline` already proves the deadline fired. Show it red on a launcher that ignores `deadlineMs` (signpost 5a bar).
- G6 failure evidence. Pick: the launcher's error carries the tail of the dev log, because every test deletes the fixture, and the log with it, in `finally`. Cost: a few lines in product code. This is why both charts start blind on the Astro side.

### 3. Pitfalls

- A fix aimed at E1 lands while the field failure was E3 or E4. Removed by the probe text and by G6 from then on.
- `local-dev.ts` must stay byte-identical to the site copy and free of unshimmed `Bun.*` (hard limit). The file already calls `Bun.write`, `Bun.spawn`, `Bun.spawnSync`, so reuse those and add none.
- `startProductionEmDash` already stops by group, so G1 does not apply to it. G6 does.
- Splitting tests raises the start count per run. R5 puts one start plus fetch near 25 s unloaded, so the lane grows by under a minute.

### 4. Family

- All `startLocalEmDash` cases in `local-dev.test.ts`, `local-dev-deadline.test.ts`, `local-dev-replace.test.ts`.
- `(script) test:e2e:emdash-kit` and `(unnamed) test:emdash-kit` rows: `e2e.spec.ts` starts through the same launcher three times with 300 s timeouts.
- `dev-build-emdash` tests and scripts that call the launcher (`fill-local`, `crawl-compare`, `export`, `e2e.spec.ts`) gain from G1 and G6, and `test:emdash-routes` (3 flips, 2026-11-25) may share E4. Recorded only, per signpost 1a.

### 5. Proof and probe

- G1: after `stop()` resolves, no live process has its working directory in the fixture (the `processesIn` helper the deadline test already has), with a `SIGTERM`-ignoring child injected through the fixture config so Astro's 5 s grace is forced to fail. Red on main, green after.
- G4 fast failure: occupy the requested port before the start. Red on main (240 s deadline text, run with a short `deadlineMs`), green with the new message naming the port Astro took.
- G5: the launcher with `deadlineMs` ignored turns the kept assertions red.
- G2 has no red-first test. Its proof is the measured floor recorded in the leaf report, as on 2026-11-19.
- Probe for the door: `bun run test:emdash-kit` under `CPUQuota=15%`, once, logs kept. Read whether the red is a bun timeout (E1), a deadline message (E3), an error thrown from `finally` (E4), or the 31 s assertion (E5). Then the same beside `bun run framework:verify:core` if green.

### 6. Leaves

- M1 stop-ends-the-group: G1 and G6 in `kit/emdash/local-dev.ts` and the site copy, plus the G1 proof test.
- M2 start-test-budgets: G2, G3, G4, G5 in the three `local-dev*.test.ts` files. Depends on M1 only if G4's fast failure goes into the launcher. Otherwise independent.
- Overlap: static-head-and-urls (check.repair, blocked by the merged production-compare) names `test/emdash-kit/e2e.spec.ts`, `worker-redirects.test.ts` and `adapters.test.ts`. M1 and M2 stay off those three files. production-compare merged today and changed `local-dev.ts`, so M1 starts from current main.

## Across both charts

The fixes I can defend from reading are K1 with K1b, and E4, because each is a real product gap whatever the probe shows. Everything else waits on the failure text.

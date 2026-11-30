# Map rebuttal (B), 2026-11-29

Short reads only for this pass: two commit dates, one grep of Astro's dist, the merged map.

## Evidence

D1. Quote: "It shows the shared-browser cascade path, not the field flip, which failed alone in 4 of 5 runs (A)."
- Fact: failing alone does not rule that path out. Commit bbc90fb60a (2026-11-22T21:07Z, "relaunch the shared capture browser after a test timeout kills it") added the `beforeEach` in `deploy-core.test.ts` that opens a context and relaunches on failure. From that commit on, a shared browser that dies during one test fails that test only, and the next test gets a new browser. The surviving red log is dated 2026-11-22, before or at that commit. All five field flips are later (first 2026-11-24).
- So `Target page, context or browser has been closed` is still a candidate field text for the lone flips. That text has no `/sw.js`, so the same assertion goes red.
- What goes wrong as written: the leaf builds Q1a for K1, the probe reader looks only for "did not settle" or a late rejection, and a browser death during the service worker test stays unfixed. Add it as cause K4 (browser or context lost during the test, unproven) and have the probe match that text too. I have no evidence of what would kill the browser in a lone flip.

D2. Quote: "'rejects at its deadline' flipped 4x on 11-24/25 and has not flipped since commit 281bc01bfa".
- No disagreement with the line. It retires my own E5: that commit made the failure path wait for the process group, so the red assertion was most likely `processesIn(...)` not empty, not the 31 s clock. Treat E5 and G5 as withdrawn. Deleting the 31 s line would be a change with no failure behind it.

## capture-sw-settle

D3. Quote: "C3, test order: `/sw.js` and `/hold` race; `holdRes?.end()` sits outside `finally` (C)." and "3a gate `/sw.js` on `/hold` in flight, `end` in `finally` (C 1.3a)".
- Fact: no order of those two requests changes either assertion. If the worker event arrives before `/hold` reaches the server, `holdRes` is undefined and `?.` skips the call. `interception.firstFailure` keeps the first error, and a `/sw.js` handler failure also names `/sw.js`. `served.close()` already runs `closeAllConnections()` in `finally`, so the held response is released either way. Source: `captureRoute` and `captureSite` in `unchanged-output.ts`, `serveHttp` in the test file.
- What goes wrong as written: Q3a has no red-first proof, because no ordering turns the test red on main. Signpost 3a then cannot be met for it. Drop C3 and Q3a. A's own note already says the order stops mattering under Q1a.

D4. Quote: "2a on `interception.failed` call `settleCancel()`, clear the timer, stop the width loop and await `navigate()` after `context.close()`, swallowing only errors after `closing` is set (C 1.1a)".
- Fact one: the timer is not left armed today. After `context.close()` the pending page call rejects, the inner `finally` in `navigate` runs `clearTimeout(timer)` and `settleCancel()`, and `navigate()` rejects into the outer `Promise.race`, which already holds its handler. My 7 whole-file runs with a rejection logger recorded none. So C1 describes work that ends a few turns late, not a rejection.
- Fact two: `settleCancel()` alone makes `settle()` return quietly, the inner race resolves, and the `for (const width of WIDTHS)` loop moves on to `setViewportSize` and `goto` on a closing page. The line does say "stop the width loop". That part must not be dropped, or 2a adds the stray calls it means to remove.
- Fact three: awaiting `navigate()` after `context.close()` makes `captureSite` wait on a promise that today cannot block it. If any page call fails to reject on close, a late settle becomes a hang until the 300 s test timeout.
- What goes wrong as written: a leaf could ship 2a with no failing test behind it and add a hang path. Keep my 2b unless the probe shows a late rejection. If A takes 2a anyway, require a red-first test that observes work after `captureSite` rejects, and bound nothing with a clock.

Causes K1, K1b, the family line and the single leaf: no disagreement.

## emdash-start-flakes

D5. Quote: "also stop a live server from another group before a replacement start (B G1, C 2.1a)".
- Fact: I did not propose that part, and it is the risky one. The only handle on the other server is the PID in Astro's lock. Astro checks only that the PID is alive, so a stale lock can name a reused PID that belongs to an unrelated process. The lock's process may also share a group with the caller when it was started without `detached` (a consumer's terminal task, or a harness), and a group kill then takes the caller with it. `startLocalEmDash` is copied into consumer projects, so this runs outside tests.
- What goes wrong as written: the launcher kills an unrelated process group, or its own.
- Smaller version that keeps the gain: the launcher ends only groups it created. For a replacement, let Astro's `--force` stop the old PID as today, then wait until the old lock PID is gone before resolving. Orphan cleanup of the old group belongs to the `stop()` of the handle that started it. The "already has a server" test never calls the first handle's `stop()`, so the test should call it.

D6. Quote: "E2 cascade: a bun-timed-out test skips its `finally`, leaving a group that loads the next tests".
- Fact: this is my line and I did not verify it. The comment above `beforeEach` in `deploy-core.test.ts` says bun kills every child process of the test process on a timeout. If that holds here, the direct child (`bunx`) dies and what is left is its descendants (`node`, `workerd`), not an intact group, and Astro's lock stays behind naming a dead or dying PID.
- What goes wrong as written: a proof test written for "a live group survives" may never go red. Mark the line unverified and let the probe log show what survives a timeout.

D7. Quote: "G5 delete the 31 s line (B) against 'quiet since 281bc01bfa' (C)".
- Withdrawn by me, see D2. C is right.

E1, E3, Q2, Q3, G6 and the leaf split: no disagreement. On the split I hold no strong view. One launcher leaf is fine if Q3a goes into the launcher, since the test changes then depend on it.

## Where slots differ

- Cause weight for A1: I no longer put K1 clearly first. K1 and K4 (D1) both fit a lone red with no `/sw.js` in the text. Only the probe text separates them.

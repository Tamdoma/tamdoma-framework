# Fork notes (B), 2026-11-29: clock-proofs Q1

Reads only, no runs. Sources: the fork's `## Question` and `## Findings`, the two tests in `deploy-core.test.ts`, `captureRoute` in `unchanged-output.ts`.

## 1. Pick

P1. Block the page until the capture is over, and prove the property by order, not by time.

Shape:
- The load handler blocks on something the test controls and never releases during the capture. The 2500 ms busy loop and both `toBeLessThan(1800)` lines go.
- First choice of blocker: `alert()` in the load handler, with a `dialog` listener attached in a `newContext` wrapper that never dismisses. No request is added, so the first test keeps its "nothing pending" shape and its `not.toContain("capture-order")` check.
- The wrapper also wraps `page.goto` so it returns only after the block is seen (the `dialog` event). `captureRoute` arms the settle timer after `await page.goto`, so the page is blocked before the bound starts counting. The file already wraps `newContext` and `page.goto` this way in "capture waits for the current document load after a previous document loads during goto".
- Assertions: the block was seen, `captureSite` rejects with the bound message (`"/"`, `390`, and `/hang.txt` in the sibling), the block was never released before the rejection, `expectNoUnhandledRejection()` stays.
- Deliberate break: a capture that waits for the page task never rejects, because the task never ends. The test goes red on its 300 s timeout.

Reason: with an unbounded block there is no second clock to race. The only timer left is the capture's own 500 ms bound, and no assertion compares it to anything. This meets signpost 2a (wait on a real event) and keeps the property proven.

Cost:
- Two tests rewritten, about 2 s faster each on the good path.
- A real regression shows as a 300 s timeout, not a quick assertion. Bun then kills the shared browser, and the `beforeEach` relaunch (bbc90fb60a) limits that to one test.
- Unverified, one single run by the leaf settles it: that an open `alert()` in the headless shell stalls `page.evaluate`, and that `context.close()` succeeds with the dialog open. If either fails, use the fallback blocker: a synchronous `XMLHttpRequest` to `/block` that the server holds, with `goto` gated on the server seeing `/block`. That adds one pending request to the bound message, so the first test would assert `/block` is named and lose its "nothing pending" shape.

## 2. Rejected

- O2 raise 1800 or size it from a measured floor. Still a constant against load. The probe read 3203 ms, and the next heavier run needs a new number.
- O3 start the clock later, as the sibling does. The fork's own finding: it still compares Node timer latency to 1800 ms.
- O4 keep the 2500 ms loop, drop the elapsed check, and assert the server never saw a request the page sends after the loop. Two clocks still race: the page's 2500 ms against Node's 500 ms timer plus its latency. A starved Node process loses and the test goes red.
- O5 fake timers for the bound. Playwright's server half runs in the test process (`createInProcessPlaywright`, `playwright-core/lib/coreBundle.js`) and uses real timers and sockets. Faking them risks hangs elsewhere in the capture.
- O6 a fallback timer that releases the block and sets a flag, as "capture cancels a fetched response disposed during its own context close" does with 5000 ms. It turns the hang into a quick assertion, but it is a clock a slow correct run can trip. The 300 s test timeout already covers the hang.
- O7 delete one or both tests under signpost 5a. No other test proves the bound fires while the page is blocked. "capture defaults its settle bound to the current 30 s" says the timeout path is covered by these two.

## 3. Evidence

- E1, observed by the door, 2026-11-29: under `CPUQuota=15%` the first test read 3203 against 1800 (fork Findings). Tier: measured.
- E2, field, 2026-11-20T23:56Z: one flip of the same test (`akrogon flaky`, fork Findings). Tier: recorded.
- E3, code read, 2026-11-29: the first test's `started` is taken before `captureSite`, so it includes the sitemap fetches, `newContext`, `newPage`, the CDP session and `page.goto`. The sibling's `hangStarted` is set in the server handler for `/hang.txt`.
- E4, code read, 2026-11-29: in `captureRoute` the bound timer is created after `await page.goto(url, { waitUntil: "commit" })`. This is what makes gating `goto` enough to order "blocked" before "bound armed".
- E5, code read, 2026-11-29: these two lines are the only elapsed-time assertions in `deploy-core.test.ts`. The other `toBeLessThan` uses compare event indexes.
- E6, not verified: dialog behaviour in the headless shell (see Cost).

## 4. Pitfalls

- The bound fires before the page reaches its load handler, and the test passes without the block in place. Today's tests have this hole too. Removed by gating `goto` on the block event and asserting the block was seen.
- No `dialog` listener attached: Playwright dismisses the alert at once and the page is never blocked. Removed by the same "block was seen" assertion plus a count of dismiss calls equal to zero.
- failed-exit 1a makes `captureSite` await `navigate()` after `context.close()`. If a page call pending behind the dialog does not reject on close, the good path hangs. Removed by running this test on the head of that leaf. It then also guards the "Playwright rejects pending calls on close" reliance that fork states.
- Two leaves editing the same capture functions and the same test file. Removed by putting this change in the capture-sw-settle leaf, or a `blocked-by` on it.
- A break that waits for the page task in a bounded way (for example waits 1 s then gives up) would still pass. The current tests would also pass it below 1800 ms, so nothing is lost, but the fork should say the property is "does not wait", proven against an unbounded block.

## 5. Questions the fork does not ask

- Q2. Do the two tests stay distinct? The first is "nothing pending, page blocked" and the sibling is "one request pending, page blocked". Under the fallback blocker both have a pending request, and one becomes a candidate for removal under 5a.
- Q3. Which leaf carries this: capture-sw-settle, or its own with `blocked-by`?
- Q4. Is a 300 s timeout an accepted way for the deliberate break to go red, given that it kills the shared browser for that file's next test?
- Q5. Is this the field cause of the handed service worker test? No evidence says so. The probe found a different test, so signpost 3a's "link unproven" still applies to the service worker fix.

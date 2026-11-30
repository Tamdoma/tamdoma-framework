# Plan: capture-sw-settle

Written by slot A, plan.synthesis, 2026-11-29. Worktree for live code: `/home/ivan/.akrogon/worktrees/framework/capture-sw-settle`. Base `AKROGON_BASE`: eb70443fa4d4d34505a06b0abb758e7039902a8a.

## Acceptance criteria (from brief.md, restated)

1. A page registering a service worker is refused naming the worker's absolute script URL even when the browser `serviceworker` event never arrives.
2. The settle bound names a still-pending registration by its script URL in the bound message.
3. A rejected `register()` (404 script) never refuses the capture, and page code receives the rejection.
4. A load-handler fetch on a `distDir` capture (insecure origin, no `navigator.serviceWorker`) is recorded and awaited.
5. After an early refusal, zero page calls are issued once `context.close` has begun; `captureSite` rejects without hanging.
6. The settle bound rejects without waiting for a blocked page task, with a request pending (named) and with nothing pending (empty list, no marker), proven by order with no wall-clock limit, the test driving the bound itself.
7. `bun run framework:verify:cheap` passes.

## Decisions

- D1. Entry recording shape: the init script installs counters and the load flag first, then wraps `navigator.serviceWorker.register` only when `navigator.serviceWorker` exists. The wrapper is a direct property assignment `navigator.serviceWorker.register = function (arg) {...}` capturing the original bound function first, resolving the URL as `new URL(String(arg), document.baseURI).href`, recording a per-call entry `{ url, state }` in a shared `regs` array synchronously at call time with state `pending`, attaching both handlers with one `.then(ok, fail)` that flips that same entry object in place to `resolved` or `rejected`, and returning the original promise unchanged. The `regs` array rides inside the counts object (`counts.regs`), so main-frame and subframe reads return it in one shape.
- D2. Node-side merged record: `Map<key, state>` per route capture, keyed by the URL with the fragment removed (`key = href.split("#")[0]`); the refusal text uses the recorded URL with fragment intact. Fold precedence over every observation of one key: resolved > pending > rejected (resolved is final, never replaced; pending outranks rejected, so a fresh in-flight call defers). Page-side observations merge in array order; subframe reads merge the same way as counters.
- D3. Attach decisions: `onServiceWorker` records `{ url, pollsAtEvent }` and never fails by itself. A monotonic `pollsIssued` increments once per main-frame `page.evaluate` issue inside `pageTask`. An attach event is ripe when `pollsIssued > pollsAtEvent` (a poll issued after the event was recorded has run). An unripe attach holds the page not quiet, so `settle` cannot return before its deciding poll. At the deciding poll: resolved entry for the key or no entry at all refuses; rejected entry excuses the attach (decided, never refused); pending entry defers until its resolve or reject decides it later.
- D4. Refusal mechanics: `settle()` checks resolved entries and ripe unexcused attaches on every completed `pageTask` poll, before the quiet check. A refusal calls `interception.fail(new Error("service worker registered during capture: " + recordedUrl))` — same message shape as today — which also triggers the failed-exit abort wiring (D7). Pending entries hold the page not quiet. The bound message is built on the Node side from the latest `pageTask` answer (kept in a variable updated per poll) plus the `pending` map: `capture did not settle for route "<route>" at <width>px within <ms>ms; unfinished requests: <urls>` with `; pending service worker registrations: <urls>` appended only when the latest answer holds pending entries — absent when none, so the two criterion-6 tests keep an empty-list assertion meaningful.
- D5. Insecure origins: `LOCAL_ORIGIN` (`http://192.0.2.1`) is not a secure context, so `navigator.serviceWorker` is undefined there and the wrapper never installs; counters, load flag and `regs` are unaffected. The emdash kit never registers a service worker (grep of `dev-build-emdash` and `dev-build-astro` sources: zero matches), so `dev-build-emdash` consumers at `127.0.0.1`/hub origins keep passing; their refusal contract is unchanged in shape.
- D6. Entry lifetime across frames and widths: entries are read per frame like counters on each poll and merged into the Node record immediately at poll completion, so a frame that later navigates away has already handed over what it registered while live. `page.goto` resets page-side entries each width, so the Node record carries cross-width state (an attach event of width 390 arriving in width 1440 is excused by the width-390 rejection). Documented limitation: a `register()` that is pending when its frame is destroyed before the next poll leaves no entry; its attach is then decided as "no entry" and refuses. No test depends on this corner.
- D7. Failed-exit: on `interception.fail` the failure itself triggers the abort. Wiring: the abort flag is set inside the `fail` implementation (the single funnel every early failure passes through), and `settleCancel()` runs at the same point. The flag is checked at width-loop entry, right after `page.goto` (before the timer is armed or `nav.text()`/`settle()` run), before the `NAVIGATED_AWAY` `continue`, and before each subframe `frame.evaluate` in `pageTask`. Settle's existing `if (settleCancelled) return` after each poll is the loop guard and needs no additional check. The `navigate()` promise is captured in `captureRoute` and awaited in `captureSite`'s per-route `finally` only after `await context.close()` and the handler drain, inside a catch-all whose outcome never propagates (recorded failures keep their existing propagation path through `routeError ?? interception.firstFailure`). `captureSite`'s catch mirrors `routeError` into `interception.fail(err)` so `handle()` can apply the shutdown rule.
- D8. Shutdown rule in `handle()`: when `interception.closing` is set and `interception.firstFailure` is already recorded, a handler error is teardown noise — return early and never take the `r.fulfill({ status: 500 })` fallback. A clean capture's teardown keeps today's `isContextDisposed` filter unchanged (per leaf-review-c item 3).
- D9. Test-driven bound: criterion-6 tests and criterion 2's test pass a sentinel `settleTimeout` (distinct values per test file, in the 1.5–1.6 billion ms range, unused anywhere else in-process) and wrap `globalThis.setTimeout`. The wrapper passes every call through unchanged except calls whose delay exactly equals the sentinel: those are caught (the real callback never scheduled), counted, and a real timer handle is returned from a passed-through no-op call (unref'd so an undelivered clearTimeout cannot hold the process) so the product's `clearTimeout(timer)` works. The caught callback runs in a later turn via the real `setTimeout` once the test's conditions are met — never synchronously inside the wrapped `page.evaluate` (B T1) — and the test asserts the delay was caught exactly once (B T2). The wrap is restored in `finally`.
- D10. Held page task: criterion-5 and criterion-6 tests spy `sharedCaptureBrowser.newContext`, and inside `context.on("page")` wrap `page.evaluate` so the first main-frame call (the `pageTask` probe after `goto`) is held on a deferred promise — the real browser call is never issued — recording `entered`; later calls pass through to the real implementation. `context.close` is wrapped so the release resolves the deferred with the valid answer `{ counts: { fetch: 0, xhr: 0 }, loadDone: false }` after the original close resolves (optionally the rejecting form "Execution context was destroyed"; the resolving form is chosen for criterion 5 per N2), with a `finally` release as backstop. Criterion-6 tests release the same way, since failed-exit needs close to end held page calls.
- D11. Withholding the `serviceworker` event: inside the `newContext` spy, `context.on`/`addListener` are wrapped so listener registration for the event name `serviceworker` is dropped (never reaches the emitter). The product's refusal path through the init script entries then stands alone. Criterion 3 delivers the event normally.
- D12. Criterion-2 determinism: the bound is driven through D9, fired after (a) the server has seen the held `/sw.js` request and (b) two `pageTask` evaluates have completed since that sighting. The inline `<script>` runs in a parser task before any evaluate task can execute, and the first evaluate after the sighting reads page state at-or-after entry creation, so the second completed poll guarantees the latest answer carries the pending entry — on base and head alike, since pending entries settle nothing. No wall clock is involved. Live-probe facts behind this: `/sw.js` passes through `context.route` but never appears in `page.on("request")` events (verified 2026-11-29), so it cannot appear in `unfinished requests`; only the registration segment can carry it, keeping the test red on base.
- D13. Criterion-5 failure timing: the route-handler failure is held off until the held `evaluate` is entered — the server holds `/app.js` and destroys its socket only after the test signals `entered` — so `interception.fail` never lands before the first poll. This removes the lost-cancel race from the proof entirely and makes base and head deterministic. The failure mirrors the "capture reset asset" shape (`flushHeaders` then `socket.destroy()`), so the refusal message names `/app.js`.
- D14. Criterion-6 rewrite: both existing settle-bound tests drop the busy loop and the `toBeLessThan(1800)` line. The page of the load-handler test still starts `fetch("/hang.txt")` in its load handler (server holds it) — the load handler keeps its role in the scenario while the page task is blocked by the held evaluate. The order-proof test's page is passive. Assertions: `entered` true, the call still held when `context.close` ran, message names `"/"` and `390`, the hang test names `/hang.txt`, the order-proof test has an empty unfinished-requests list and never names `capture-order`, `expectNoUnhandledRejection()` passes, and the sentinel delay was caught exactly once.
- D15. Deliberate break for criterion 6: temporarily edit `unchanged-output.ts` so the settle-bound rejection is gated on a completed `pageTask` — e.g. the timer callback only records `boundFired` and calls `settleCancel()`, while the rejection is thrown inside the settle loop after `await cancelled(pageTask(), null)` returns — with the test's own timeout argument lowered for that demonstration run only (a per-test timeout wins over the CLI value). The capture then waits forever on the held page task and the test goes red at its timeout. The edit is discarded before any product commit.
- D16. Service worker test (2a coverage guard): the existing "capture rejects naming a registered service worker and settles every handler" test holds `/sw.js` until the server has seen `/hold` in flight, asserts `holdRes` was set, and ends `holdRes` in `finally`. No red-first claim; the test otherwise keeps its shape.
- D17. Event-firing facts verified by live probe 2026-11-29 (probes discarded): (a) a `register()` whose script 404s still fires the context `serviceworker` event at target attach, and the page's promise rejects — so criterion 3 is red on base through the existing `onServiceWorker` refusal, and the excusing logic is live behavior, not dead code; (b) a held `/sw.js` still fires the attach event (the target exists before the script body arrives); (c) `/sw.js` passes through `context.route` but emits no `page.on("request")` event.
- D18. Refusal reachability is load-independent: the entry exists synchronously at the `register()` call inside the parser task, so every poll answer either shows the entry pending/resolved or predates nothing that matters; while pending the page is never quiet, and on resolve the next poll refuses. Settle can never complete in between. No timing assumption enters tests 1 and 3.

## Interfaces needed

- `__captureCounts` global type gains `regs` on the counts object: `{ fetch: number; xhr: number; regs: Array<{ url: string; state: "pending" | "resolved" | "rejected" }> }`. Node treats a missing `regs` as empty (the N2 valid answer carries no `regs`).
- `pageTask` answer shape gains the registration entries per frame (merged flat): `{ starts, loadDone, regs }`.
- No new exports; `DEFAULT_SETTLE_TIMEOUT_MS` stays `30_000` with its pin untouched.
- No new test machinery class files: the sentinel wrap, held evaluate and event withholding are per-test helpers in `deploy-core.test.ts` beside the capture tests, using existing `sharedCaptureBrowser`, `serveHttp` and the `newContext` spy pattern (standing-design compliant: the existing runner, fixture and cleanup helpers are reused).

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `captureSite`, `captureRoute`, the init script, `pageTask`, `settle`, `cancelled`, the bound timer, `onServiceWorker`, `handle`, `isContextDisposed` (owned).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — capture tests, `serveHttp`, `expectNoUnhandledRejection`, `captureTrace`, the `newContext` spy pattern (owned).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2168` — dist-dir consumer calling `captureSite` twice per gate run (read-only).
- `.claude/skills/dev-build-emdash/scripts/lib/site-capture.ts`, `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` — secure-context consumers (read-only).
- `issues/chart/capture-sw-settle/forks/*.md` and `slots/final-check-b.md`, `slots/final-check2-b.md`, `slots/leaf-review-c.md`, `slots/leaf-review2-b.md` — binding corrections (B S1–S5, B X1–X3, B T1–T2, B G1–G3, C, N1, N2).
- `docs/reference-index.md` — repo map.

## Implementation waves

One product file is owned by all implementation work, so no two units can share a wave: every wave holds exactly one unit and the run is serial-solo — implement A implements the plan itself with no workers.

### Wave 1 — U1: registration signal

Paths owned: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`.
Implements D1–D6, D18: init-script wrapper, `regs` in page reads, Node merged record, poll sequencing and attach ripeness, settle refusal and pending-not-quiet, Node-side bound message, `onServiceWorker` as record-only.
Shared test resources: none. Depends on: nothing.

### Wave 2 — U2: failed exit

Paths owned: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`.
Implements D7–D8: abort flag funnel in `interception.fail`, `settleCancel` on failure, the four check points, captured `navigate()` promise awaited after close and drain, `routeError` mirroring, `handle()` shutdown rule.
Shared test resources: none. Depends on: U1 landed first (same file, serial order).

## Verification plan

Proof command for criteria 1–6: `bun run test:cf-workers-deploy` (exists at base in `package.json`; no new proof machinery — the repo's existing runner and helpers suffice). Per-test commands use `bun test` on the file with `--test-name-pattern`; the suite command is the criterion-level proof, the per-test commands are the red-first and iteration evidence. All runs go through `akrogon run-check --name <label> -- <cmd>` in the leaf worktree.

| # | Test (name, all in `deploy-core.test.ts` beside the capture tests) | Proves | Red evidence expected |
|---|--------------------------------------------------------------------|---------|------------------------|
| T1 | "capture refuses a page-side service worker registration when the event never arrives" | C1, C-D1a, C-D1b | red on base: capture resolves → the `.then` guard throws |
| T2 | "capture's settle bound names a pending service worker registration by its script URL" | C2, C-D2 | red on base: message is the bare bound text naming `/hold` only |
| T3 | "capture is not refused for a service worker whose register() rejects" | C3, C-D3 | red on base: `onServiceWorker` refuses (probe: event fires for the 404 script) |
| T4 | "capture records a load-handler fetch on a dist capture with no service worker API" | C4, C-D4 | green on base and head (guard); violation-injection red recorded below |
| T5 | "capture issues no page call after close begins when a route handler failure refuses early" | C5, C-D5 | red on base: follow-up `page.evaluate` and width-1440 `setViewportSize` counted after close begins |
| T6a | rewrite of "capture enforces its settle bound while a load handler blocks page tasks" | C6 (pending half), C-D6a | deliberate break: timeout red |
| T6b | rewrite of "capture enforces its settle bound while a page task blocks the order proof" | C6 (empty half), C-D6b | deliberate break: timeout red |

### Criterion-to-observation mapping

- C1 — boundary: `settle()` poll in `captureRoute`. Before: refusal comes only from the context event. After: resolved entry refuses at the poll. Product failure caught: a real site registering a worker passes the gate when the attach event is late or never arrives. Command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --timeout=30000 --test-name-pattern "event never arrives"` inside `akrogon run-check --name t1-sw-no-event`. Size: seconds. Rerun trigger: any change to `unchanged-output.ts`, the test file, or Playwright/browser versions.
- C2 — boundary: the bound timer in `navigate`. Before: message lists only `pending` map URLs. After: message appends pending registration URLs from the latest poll answer. Failure caught: a slow-starting worker masks the real cause behind "did not settle". Command: `akrogon run-check --name t2-sw-pending-bound` with pattern "pending service worker registration". Size: seconds. Trigger: same as C1.
- C3 — boundary: the entry/attach decision at the settle poll. Failure caught: a deploy halted because a page probed a dead worker script. Command: `akrogon run-check --name t3-sw-rejected` with pattern "register() rejects". Size: seconds.
- C4 — boundary: the init script's install order and presence check, exercised on a real `distDir` capture at `LOCAL_ORIGIN`. Failure caught: every dist capture hanging or dropping scripted fetches because the wrapper threw or never installed — that is the production gate path (`deploy-core.ts` captures dist dirs). Command: `akrogon run-check --name t4-dist-no-sw` with pattern "no service worker API". Size: seconds.
- C5 — boundary: `captureSite`'s per-route teardown and the width loop. Failure caught: page calls issued into a closing context after the caller was told the capture failed. Command: `akrogon run-check --name t5-failed-exit` with pattern "no page call after close". Size: seconds.
- C6 — boundary: the bound timer's independence from page-task completion, order-proven. Failure caught: under load a blocked page task delays the bound past any latency budget (the 2026-11-20 field flip and the 3203 ms probe failure). Command: `akrogon run-check --name t6-bound-order` with pattern "enforces its settle bound". Size: seconds each.
- C7 — `bun run framework:verify:cheap` — the configured `cheap` check; rerun in implement under its own rule. Size: minutes. Trigger: any leaf diff.

The suite-level criterion proof for 1–6 remains `bun run test:cf-workers-deploy` through `akrogon run-check --name cf-workers-deploy-suite` at implement end (the whole file shares `sharedCaptureBrowser` and the lane's parallelism, so the suite is the honest environment the criteria must survive).

### Conditions traced against the criteria (violation-injection record)

| Decision | Condition it could break | Case | Red shown at planning by |
|----------|--------------------------|------|--------------------------|
| D4/D1 refusal on resolved entry | C1 must hold even with the event withheld | T1 | base behavior: capture resolves (no refusal exists without the event) — the red is the base run |
| D4/D12 pending URL in the bound message | C2: named by script URL, not by request bookkeeping | T2 | base behavior: the message never carries `/sw.js` (probe: no page request event for the script) |
| D3 rejected-entry excuse | C3: never refuse a rejected register, event delivered | T3 | base behavior: `onServiceWorker` refuses unconditionally; live probe 2026-11-29 confirms the event fires for a 404 script, so the base run is red |
| D1/D5 install order and presence check | C4: counters and load flag live on insecure origins | T4 | temporary edit: init script throws after counter install as if the wrapper ran without a presence check → `loadDone` never sets → capture hits the bound → red |
| D7 abort checks | C5: zero page calls after close begins | T5 | base behavior: follow-up evaluate + 1440 `setViewportSize` counted |
| D9/D14 bound independence | C6: rejection regardless of task completion | T6a/T6b | deliberate break per D15: timeout red |
| D9 sentinel caught exactly once | the proof itself stands | count assertion in T6a/T6b | traced: a capture that never arms the bound already fails every assertion because nothing rejects — the test cannot pass silently |
| D3 attach-before-poll race (N1) | a poll issued before the event must not decide it | structural, inside T3/T1 | traced: poll sequencing (D3) makes the wrong decision unreachable — ripeness is defined as pollsIssued strictly greater than pollsAtEvent; the violation would require rewriting the ripeness comparison itself, which the D15-style break of criterion 6 does not cover; no separate injection — the condition is a comparison operator inside one expression |

### Test notes per criterion

- T1: page `/` registers `/sw.js` and starts no other requests; `/sw.js` served immediately with valid worker script. Event withheld per D11. Assert rejection message contains `<baseUrl>/sw.js`, plus `expectNoUnhandledRejection()`.
- T2: page registers `/sw.js` and fetches `/hold`; both responses held (`flushHeaders`, never answered until cleanup). Sentinel-driven bound per D9/D12 fired after `/sw.js` sighting plus two completed polls. Assert message contains `/hold` and `<baseUrl>/sw.js` and the sentinel duration. Release both responses in `finally`.
- T3: `/sw.js` answers 404. Page records the rejection visibly: `.then(() => fetch("/sw-resolved"), () => fetch("/sw-rejected"))`. Capture resolves; assert no `/sw-resolved` in responses, `/sw-rejected` present at both widths (`w=390`/`w=1440` via `innerWidth` in the fetch URL), `documentStatus` 200. Base color: red (probe-verified).
- T4: dist fixture with `index.html` running `addEventListener('load', () => fetch('/late.txt?w=' + innerWidth))`, `late.txt` on disk. Assert `/late.txt` digests at both widths like the sibling baseUrl test. Violation injection as in the table.
- T5: page fetches `/app.js` and `/slow.js`; `/app.js` held until `entered`, then socket-destroyed (D13); `/slow.js` held to prove handler drain. Held first evaluate per D10. Assert: entered true, zero wrapped `page.evaluate`/`page.setViewportSize`/`page.goto` calls with invocation time after close began, rejection message names `/app.js`, no hang, `expectNoUnhandledRejection()` passes; end `/slow.js` in `finally`.
- T6a/T6b: per D9/D10/D14. The fire conditions: T6a — entered plus server sighting of `/hang.txt`; T6b — entered alone. The callback runs in a later turn through the real timer. Timeout lowered to 30 s argument only in the deliberate-break demonstration run.
- T2a-guard: the existing service worker test modified per D16.

### Deliberate-break and injection runs (planning evidence)

Recorded below in `## Run log` as they are executed: T1 red, T2 red, T3 red, T4 injection red, T5 red, T6a/T6b green plus break-demonstration red.

## Doc checklist

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — checked: describes the gate in outcome terms only; no settle or service-worker contract documented. Not affected.
- `.claude/skills/dev-cf-workers-deploy/subroutines/` — checked: no capture/settle/service-worker content. Not affected.
- `unchanged-output.ts` header comment — describes settle semantics in general terms that stay true (a page that does not settle fails naming route, width and unfinished requests; the refusal and registration behavior is not stated there). One line may be added with implementation if the init script's registration recording belongs in the module contract; decide at implement.
- No other agent or human doc references the capture settle behavior. Net: no doc file is affected beyond the owned sources.

## Open limitations (preserved)

- The link between these mechanisms and the field flips is unproven (signpost 3a; the probe record is in `forks/load-budget.md`); the leaf states this in its report.
- A `register()` pending in a frame destroyed before the next poll leaves no entry; its attach is refused as "no entry" (D6).
- Held disagreement recorded in the design: no field failure is tied to the early-exit path, so the failed-exit change may not move the flake rate.

## Brief/design conflicts

None found. The design's corrections are consistent with the brief's criteria; where the brief says criterion 6 "the order proof's marker not named", the fork's parenthetical maps `/hang.txt` to the load-handler test and the empty-list assertion to the order-proof test, matching criterion 6's own sentence order.

## Serial-solo determination

Every implementation unit owns `unchanged-output.ts`; no wave can hold two units. The run is serial-solo: implement A implements the plan itself with no workers.

## Budgets

No paid operations: all tests run local headless Chromium and local HTTP servers; no model, account or outside write. No grants needed or used. Playwright Chromium is already installed for the suite. `AKROGON_SESSIONS`/`AKROGON_SESSION_MINUTES` budgets: not applicable (no paid test). Suite timing reference: `cf-workers-deploy` green runs in `issues/timings.jsonl` run 49–98 s; run-check timeout headroom is the harness default.

## Run log

Tests committed on the leaf branch: `960a087878` (tests only; product file untouched — deliberate-break and injection edits were reverted before the commit, verified by `git diff` empty on `unchanged-output.ts`).

| Run | Command (via `akrogon run-check`) | Result | Kept log |
|-----|-----------------------------------|--------|----------|
| T1 base | `bun test …/deploy-core.test.ts --timeout=30000 -t "event never arrives"` | red 76 ms: `captureSite resolved despite the withheld service worker event` — the base capture resolves with no held request and no event, exactly K1b | `check t1-sw-no-event: 1 …/implementation/check-t1-sw-no-event-1795974691734-4017253.log` |
| T2 base | same, `-t "pending service worker registration"` | red 79 ms: message was `capture did not settle for route "/" at 390px within 1523456789ms; unfinished requests: http://127.0.0.1:PORT/hold` — bound fired test-driven, `/sw.js` absent, exactly K1 | `check t2-sw-pending-bound: 1 …/implementation/check-t2-sw-pending-bound-1795975007825-4026440.log` |
| T3 base | same, `-t "not refused for a service worker"` | red 67 ms: `service worker registered during capture: http://127.0.0.1:PORT/sw.js` thrown from `onServiceWorker` (`unchanged-output.ts:715`) — the exact violation criterion 3 forbids | `check t3-sw-rejected: 1 …/implementation/check-t3-sw-rejected-1795975015167-4026955.log` |
| T4 base | same, `-t "no service worker API"` | green 168 ms (guard, green by design) | `check t4-dist-no-sw: 0 …/implementation/check-t4-dist-no-sw-1795975019297-4027366.log` |
| T4 violation injection | temporary init-script edit `void navigator.serviceWorker.register;` before the load listener (simulates the wrapper running without its presence check on insecure origins), same command, reverted after | red 30.1 s at the settle bound: `capture did not settle for route "/" at 390px within 30000ms` — the load flag never installs, every dist capture hits the bound; the criterion-4 product failure | `check t4-dist-no-sw-violation: 1 …/implementation/check-t4-dist-no-sw-violation-1795975087878-4030672.log` |
| T5 base | same, `-t "no page call after close"` | red 112 ms: `hold.callsAfterClose()` was 1 — one follow-up `page.evaluate` issued after `context.close` began on the base | `check t5-failed-exit: 1 …/implementation/check-t5-failed-exit-1795975095701-4035729.log` |
| T6a/T6b base | same, `-t "enforces its settle bound"` | both green (114/69 ms) — the rewritten tests prove existing behavior, as the criterion requires | `check t6-bound-order: 0 …/implementation/check-t6-bound-order-1795975103722-4038007.log` |
| T6 deliberate break | product edit: timer callback sets a flag instead of rejecting, the rejection moves inside the settle loop after `await cancelled(pageTask(), null)`; both test timeouts lowered 300000→15000 for the demonstration run only; reverted after | both red at 15.0 s own-timeout — a capture that waits for the page task never reaches close and the test fails loudly | `check t6-deliberate-break: 1 …/implementation/check-t6-deliberate-break-1795975173033-4047477.log` |
| Cluster clean state | one run over all 8 leaf tests after reverts | the 4 guard/behavior tests pass, the 4 red-first proofs fail exactly as recorded above (base state), including the modified existing service worker test passing at 174 ms | `check capture-cluster-clean: 1 …/implementation/check-capture-cluster-clean-1795975187007-4052218.log` |

Live browser probes (discarded, in `/tmp/sw-probe`, removed): (a) a `register()` whose script 404s still fires the context `serviceworker` event and the page's promise rejects — proves criterion 3 is red on base and the excusing logic is live; (b) a held `/sw.js` still fires the attach event, passes through `context.route`, and never emits `page.on("request")` — proves the `/sw.js` URL can only reach the bound message through the registration segment, so T2 cannot pass vacuously on base.

### Deviations and refinements found while writing the tests

- T2 originally awaited the server's `/sw.js` sighting before calling `captureSite` — a self-deadlock (the server cannot see the request before the capture runs). Removed; the fire logic needs only the handler-side flag, which the evaluate wrapper reads. The first run of T2 was killed by the harness timeout mid-deadlock and printed no `check` line; recovery in `implementation/cleared-498fc0a3-7e1a-4b70-87b4-e2b728911f70.md`.
- T5's red evidence came out as one follow-up call (a second `page.evaluate` after close began), not two: the first follow-up's rejection matches `NAVIGATED_AWAY`, and the width-1440 `setViewportSize` error shape varies — either way the count is non-zero, which is what the assertion locks. No plan change: the criterion locks zero after close begins.
- The `Test-Change` trailer on the test commit cites brief done-criteria 1–6, clock-proofs 1a and registration-signal 2a, since the two rewritten tests change existing expectations.

### Proof-command note

The per-test commands above are the red-first/iteration evidence. The criterion-level proof command stays `bun run test:cf-workers-deploy` (base `package.json` lane) run through `akrogon run-check --name cf-workers-deploy-suite` at implement end; criterion 7 is the configured `cheap` check `bun run framework:verify:cheap` run by `akrogon verify`.

## Implementation notes

- 2026-11-29 (check.fix A, plan corrections before repair — review-B F1–F4):
  - **Corrected decision: dist captures move to a secure origin.** `LOCAL_ORIGIN` becomes `https://capture.invalid`: probed 2026-11-29 — `isSecureContext` is true, `register()` resolves against routed fulfillment, and the origin is unresolvable by RFC 2606 so escaped traffic dies in DNS exactly as the unroutable `192.0.2.1` did. Reason: review-B F1 proved the leaf's whole mechanism inert in dist mode — `http://192.0.2.1` is not a secure context, registration cannot run, so the join-prep gate passes registering builds with `pass: true` (trace `check-review-b-classic-and-module-1795976415233-4157034.log`), defeating the brief's outcome that a registering site can no longer pass the unchanged-output gate. Criterion 4's proof obligations are preserved in full: a `distDir` capture, `navigator.serviceWorker` absent, the load-handler fetch recorded and awaited — the absence is now produced by a test-controlled deletion of `Navigator.prototype.serviceWorker` in a first init script (probed: deletion sticks for the document and init scripts run in registration order, so the test's deletion precedes the product wrapper), which exercises the identical conditional-wrapper path the insecure origin exercised. The conditional wrapper itself is untouched: insecure-origin `baseUrl` captures of plain-http sites still exist in the real world and still need it. This corrects D1/D18's premise, not the locked design: the design names `LOCAL_ORIGIN`'s insecurity as an observation motivating the presence check, never as a decision to keep it insecure. Executable check: the reproduction tests below run red on head `37f97fc1a2` and green after the repair.
  - **Corrected rule for D1 (F2):** the wrapper forwards `register()`'s options argument; the design's "returns exactly what the native call returns" already demanded outcome transparency and the probe showed a module worker with a static `import` rejects as classic but resolves with `{ type: 'module' }`. Executable check: the module-worker reproduction test.
  - **Corrected decision for D2/D3 (F3):** the merge is replaced by a per-poll fold — within one poll, one URL's state is resolved else pending else rejected across all live frames — and the Node-side record becomes memory only for entries absent from the current poll (dead frames, width resets), with resolved absorbing. The one-by-one cross-poll fold is gone: a terminal observation can never overwrite a different live call's outcome. Executable check: the pending-sibling reproduction test.
  - **Corrected decision for D7 (F4):** the abort check set gains the document-read boundary — after `await nav.text()`, before `settle()` is entered. Executable check: the failure-before-polling reproduction test.
  - `deploy-core.ts` stays untouched: the F1 repair lands entirely in `captureSite`'s dist mode, so the plan's scope constraint holds.
  - **Corrected decision, second round (review-B F5):** the secure origin stays the *default* for dist captures — the honest simulation of a deployed site and the only way the join-prep gate refuses registering builds with `deploy-core.ts` read-only — and `captureSite` gains an opt-in insecure dist capture, because criterion 4's protected scenario is a *real* insecure capture: the deletion shim violated the test rule in spirit (it mocked the environment rather than exercising a real absence, and it leaned on init-script ordering the Playwright docs do not guarantee). The T4 rewrite drops the shim entirely: the test captures at the insecure origin and proves natural absence behaviorally — the page's load handler fetches `/sw-absent` or `/sw-present` by the real `'serviceWorker' in navigator` check — alongside the criterion's `/late.txt` digests. Nothing locked is weakened: the wrapper still runs only where `navigator.serviceWorker` exists, criterion 4's distDir/absent-API/recorded-load-fetch obligations all hold on a real scenario, and F1's refusal keeps working at the default. Executable check: T4 red on the pre-repair head (no insecure option exists, the capture runs secure, `/sw-present` is fetched instead) and green after.
- 2026-11-29 (implement A): D2's fold as planned — "pending outranks rejected" with no rule for a terminal rejection retiring a pending observation — held a rejected registration open forever: T3 failed at the 30 s settle bound naming `/sw.js` as pending on the first implementation run. Corrected in the product: a `rejected` observation retires `pending` (the call's own lifecycle), while `pending` still supersedes `rejected` (a fresh call defers to its own outcome) and `resolved` stays final. This refines D2, no locked decision touched: the design's own words already require the decision to defer to the entry's resolve or reject.
- 2026-11-29 (implement A): the bound message's pending list is sourced from the merged Node record rather than the latest `pageTask` answer literally: the record is monotonic and is exactly the fold of every polled answer, so it names the same pending URLs at every reachable state while staying correct when a frame dies mid-observation. The design's means ("latest `pageTask` answer") is refined, its result — the pending URL in the message with no page call after cancel — unchanged.

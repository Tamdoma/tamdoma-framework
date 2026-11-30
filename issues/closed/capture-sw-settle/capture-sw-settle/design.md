# Design: capture-sw-settle

## Binding decisions, verbatim

### Signposts (issues/chart/capture-sw-settle/forks/signposts.md, A's picks 2026-11-29), the parts that apply

- 1a: the scope unit is the mechanism family. The capture family is `captureSite`, `sharedCaptureBrowser`, `expectNoUnhandledRejection`, including "capture reset asset rejects naming its URL and settles every handler". Every other flake is recorded only.
- 2a: remove the cause. No retries, no global `--timeout`, no blind timeout raise. A budget changes only when a measured floor under `CPUQuota=15%` shows it is tighter than the work it wraps, and a race or leak has been ruled out.
- 3a: the leaf proves its fix with a deterministic red-first test. Repeated runs are for diagnosis only. With no field repro, the leaf states that the link to the field failure is unproven.
- 4a: fix where the cause lives. Production contracts are never weakened.
- 5a: a test may be deleted only if a named survivor is shown red on the bug.
- Hard limits: the merge rerun stays and a rerun pass never counts as fixed; no leaked processes or scratch files; no consumer repo edits; no live deploy.

### registration-signal (forks/registration-signal.md), A's pick 1a with correction

1a. The init script wraps `navigator.serviceWorker.register`. Each call records its absolute script URL (`new URL(String(arg), document.baseURI).href`) as pending. On resolve the entry becomes registered; on reject it is kept with a rejected state. `pageTask` reads the entries across frames like the counters. A registered entry refuses the capture naming its URL. A pending entry keeps settle from calling the page quiet and is listed by URL in the bound message as unfinished work. `onServiceWorker` stays as a second source. Reason: it removes the clock from the decision (2a) and closes the live gate gap (4a); a rejected `register()` never halts a deploy and the message always names the URL. Rejected: holding settle only and leaving the refusal to the event (the event's timing still decides the text); counting calls (false halts on rejected calls, no URL); test-only (fixes nothing in product).

Correction, binding: the counters and load flag are installed first and the wrapper runs only when `navigator.serviceWorker` exists (dist captures at `LOCAL_ORIGIN` are not a secure context); the wrapper attaches both handlers with one `.then(ok, fail)` and returns the original promise unchanged; the decision is made at the settle boundary: a resolved entry refuses, a rejected entry is ignored together with its attach event, an attached worker with no entry refuses; entries are read per frame; Node keeps its own record by URL across the widths, since each `page.goto` resets page-side entries and an attach event from an earlier width can arrive later; `settle()` checks resolved entries and attached workers with no entry on every `pageTask` poll, before the quiet check, so a held request cannot delay the refusal; `onServiceWorker` records the attached URL for that check and no longer refuses alone for a URL whose entry rejected; "attached with no entry" refuses only on a poll issued after the attach event was recorded; a pending entry defers the decision to its resolve or reject; an attach event that has not yet been decided by a poll issued after it holds the page not quiet, so `settle()` cannot return before that poll runs (B G1, C); URLs are compared with the fragment removed on the entry side, the refusal text keeping the recorded URL (B G2); for one URL a resolved state is final and a later rejection never replaces it (B G3).  the bound message is built on the Node side from the latest `pageTask` answer, adding no page call after cancel; the refusal text keeps naming the absolute script URL; no settle or navigation timeout changes.

2a. The test holds `/sw.js` until `/hold` is in flight, asserts `holdRes` was set, and ends it in `finally`. A coverage guard, not a flake fix.

### failed-exit (forks/failed-exit.md), A's pick 1a with correction

1a. On `interception.failed`, set an abort flag; `settleCancel()` runs; the flag is checked at width-loop entry, right after `page.goto` (before the timer is armed or `nav.text()`/`settle()` run), before the `NAVIGATED_AWAY` `continue`, and before each subframe `frame.evaluate` in `pageTask`. The `navigate()` promise is kept on the interception and awaited in `captureSite`'s `finally` only after `await context.close()`, with the handlers. A rejection while `interception.closing` is set is shutdown, never the 500 fallback, only when a failure (`routeError` or `interception.firstFailure`) is already recorded; a clean capture's teardown keeps today's `isContextDisposed` filter. No clock is added; the bare awaits (`goto`, `nav.text()`, `setViewportSize`, marker session) rely on Playwright rejecting pending calls on close. A failure recorded before `closing` is set still reaches the caller unchanged. Rejected: waiting for a probe to show a late rejection (leaves a known defect in the family).

### clock-proofs (forks/clock-proofs.md), A's pick 1a

Both tests ("capture enforces its settle bound while a page task blocks the order proof", "capture enforces its settle bound while a load handler blocks page tasks") drop the busy loop and the `toBeLessThan(1800)` line. Through the file's existing `newContext` wrapper, the `page.evaluate` that `pageTask` issues after `goto` is held on a deferred promise and released only from the `context.close` wrapper (plus a `finally` release). The tests assert the held call was entered, the call was still held when `context.close` ran, the existing message checks and `expectNoUnhandledRejection()`. Correction, binding: the test drives the bound itself: the capture gets a `settleTimeout` value no other code uses, the test wraps `setTimeout` to catch the one call with that delay and runs its callback only after the held call was entered (and, in the pending-request test, after the server saw `/hang.txt`); all other calls pass through and the wrap is restored in `finally`. Order is then fixed: entered, bound fires, rejection, `context.close`, release; the caught bound callback runs in a later turn after the test's "entered" promise resolves, never synchronously inside the wrapped `page.evaluate` (B T1, C); the wrap returns a real timer handle for the caught call so the product's `clearTimeout` still works, and the test asserts the delay was caught exactly once (B T2). The deliberate break is shown by lowering the test's own timeout argument for that demonstration run only (a per-test timeout wins over the CLI value). Reason: removes the clock instead of moving it (2a), no unverified browser behaviour, no CPU burn, works with failed-exit 1a. Both tests stay (5a). Rejected: `alert()` blocker, long busy loop with an end beacon, sync XHR, raising or moving the clock. No settle budget changes.

### load-budget (forks/load-budget.md), A's pick

No budget or lane change in this chart. The probe showed no capture budget starving; the service worker test passed under the quota, so the leaf states that the link to the field failure is unproven. The four non-capture timeouts are outside the capture family and recorded only.

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Here: each criterion's test is the red-first proof of a mechanism found by reading, kept in `deploy-core.test.ts` beside the capture tests; no new runner or fixture factory (the existing `sharedCaptureBrowser`, `serveHttp` and context wrappers are reused); no test is deleted.

## Held disagreements

- not a decision, the decision stands. Against failed-exit 1a. Fact: no field failure is tied to the early-exit path, and B's 7 loaded whole-file runs logged no late rejection. Consequence: the change may not move the flake rate. Raised by B; unanswered by the operator, A kept the pick under autopilot.

## Leaf architecture

Owned: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`captureSite`, `captureRoute`, the init script, `pageTask`, `settle`, the bound message, `onServiceWorker`, `handle`, `isContextDisposed`) and, in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, the two "settles every handler" tests, the two settle-bound tests, and the new proof tests.

Consumers of changed state:
- `deploy-core.ts` live unchanged-output gate calls `captureSite`; its refusal contract (reject naming the cause) is kept, with registrations now refused earlier and more often (K1b closed).
- `.claude/skills/dev-build-emdash/scripts/lib/site-capture.ts` and `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` (used by `end-offer.test.ts`) call `captureSite` against `127.0.0.1`, a secure context, so the wrapper is live there. Same kept contract; their existing tests stay green in the full verify. Open for the plan: whether the emdash kit site registers a service worker (if it does, those flows now refuse, which is the gate's contract).
- `DEFAULT_SETTLE_TIMEOUT_MS` stays `30_000`; its pin in `deploy-core.test.ts` is untouched.
- The `__captureCounts` global type at the top of `unchanged-output.ts` gains the registration entries. Open for the plan: the exact shape of the entries and how frames that navigated away are treated beyond "an attached worker with no entry refuses".

Exclusions: `package.json` lanes and `--parallel` (load-budget fork); `sharedCaptureBrowser` relaunch logic; files under `.claude/skills/dev-build-astro/` (chart emdash-start-flakes).

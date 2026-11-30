# What happens to the page work when a capture fails early

## Question

Q1. When `interception.failed` wins in `captureRoute`, does the in-flight `navigate()` keep working on a closing page, and must `captureSite` stop it and wait for it before it rejects?

### Carries

- Locks: [signposts](signposts.md) `## Taken` 1a, 3a, 4a, hard limits.
- Related: [registration-signal](registration-signal.md).

## Findings

- C1 (C), code read: `captureRoute` returns through `interception.failed` without `settleCancel()` or clearing the settle timer, and `captureSite` never awaits `navigate()`. If close destroys the context mid-call, `NAVIGATED_AWAY` can send the width loop on to 1440 px on the closing page. `isContextDisposed` matches three strings, so another close-time transport error on a streamed `r.fetch` takes the `r.fulfill({ status: 500 })` path.
- B rebuttal D4: the timer does get cleared a few turns late when the pending page call rejects on close; B logged no late rejection in 7 whole-file runs under load. `settleCancel()` alone would let the width loop go on, so the loop must stop too. Awaiting `navigate()` adds a wait that today cannot block the capture.
- A, 2026-11-29: B's facts say the work ends late, not never; C's say it keeps issuing page calls after the caller was told the capture failed. Both describe the same defect. Playwright rejects pending page calls when the context closes, which is what bounds the added wait.

Options:
- 1a: on `interception.failed`, set an abort flag; the width loop and settle loop stop issuing page calls when it is set; call `settleCancel()`; `captureSite` awaits `navigate()` after `context.close()` with the handlers; a rejection while `interception.closing` is set is shutdown, never the 500 fallback. (C 1.1a, with B's loop point)
- 1b: leave it until a probe shows a late rejection. (B)

## Taken

A's pick under full autopilot, 2026-11-29.

1a. Reason: signpost 1a puts the capture family in scope and 4a says fix where the cause lives; the defect can be shown red-first, so 3a is met. It removes work that outlives the call instead of guarding it. Binding: no clock is added; the wait relies on Playwright rejecting pending calls on close; a genuine failure recorded before `closing` is set still reaches the caller unchanged. Proof (red on main, green after): a test that holds a page call while the registration refuses, then counts page calls issued after `captureSite` rejects; zero after the fix. Rejected: 1b leaves a known product defect in the family because the current logger cannot see it.

Standing dissent (B): no field failure is tied to this path; awaiting `navigate()` could hang if a page call fails to reject on close. Answer kept: such a hang shows as a red test timeout, not a silent pass, and the leaf's link to the field flip is stated as unproven unless the probe shows it.

Correction (A, 2026-11-29, after final checks [B](../slots/final-check-b.md), [C](../slots/final-check-c.md)), binding for 1a:
- The abort flag is checked at width-loop entry, right after `page.goto` (before the timer is armed or `nav.text()`/`settle()` run), before the `NAVIGATED_AWAY` `continue`, and before each subframe `frame.evaluate` in `pageTask`. (C 2, B X2)
- `settleCancel()` runs before the await. The `navigate()` promise is kept on the interception and awaited in `captureSite`'s `finally` only after `await context.close()`. The bare awaits (`goto`, `nav.text()`, `setViewportSize`, marker session) still rely on Playwright rejecting on close; this is stated in the design. (B X1, C 2)
- Proof shape: hold the `page.evaluate` inside `pageTask` and release it from a `context.close` wrapper (as "capture cancels a fetched response disposed during its own context close" does), resolving it or rejecting with "Execution context was destroyed". Main then issues a follow-up page call or the 1440 px `setViewportSize` (red); after the fix, zero follow-up calls and no deadlock. The refusal in this proof comes from a route handler failure, not from the held call. (C 1, B X1, X3)

Correction (A, 2026-11-29, after leaf review [C](../slots/leaf-review-c.md) 3): the "shutdown, never the 500 fallback" rule in `handle` applies only when a failure (`routeError` or `interception.firstFailure`) is already recorded. A clean capture's teardown keeps today's `isContextDisposed` filter.

Correction (A, 2026-11-29, after [B re-review](../slots/leaf-review2-b.md) N2): the close wrapper releases the held call with a valid answer (`{ counts: { fetch: 0, xhr: 0 }, loadDone: false }`) or rejects with "Execution context was destroyed"; resolving with `undefined` ends `navigate` on the base too.

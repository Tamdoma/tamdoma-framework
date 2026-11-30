# Wall-clock bounds in the settle-bound tests

## Question

Q1. Two capture tests prove "the settle bound does not wait for a blocked page task" with `expect(elapsed).toBeLessThan(1800)` against a 2500 ms busy loop in the page's load handler: "capture enforces its settle bound while a page task blocks the order proof" and "capture enforces its settle bound while a load handler blocks page tasks" (`deploy-core.test.ts`). How should they prove that property so load cannot turn them red?

### Carries

- Locks: [signposts](signposts.md) `## Taken` 1a, 2a, 3a, 5a.
- Related: [load-budget](load-budget.md) (the probe that found it).

## Findings

- Door probe 2026-11-29 (`direct/capture-a1-lane-q15-*-err.log`), `bun run test:cf-workers-deploy` under `CPUQuota=15%`: "capture enforces its settle bound while a page task blocks the order proof" failed `expect(elapsed).toBeLessThan(1800)`, received 3203. Its `elapsed` starts before `captureSite`, so it includes context creation and `page.goto`.
- Field: the same test flipped once, 2026-11-20T23:56Z (`akrogon flaky`).
- The sibling's clock starts at the server seeing `/hang.txt`, so it excludes navigation but still compares Node timer latency under load against a 1800 ms constant.

## Taken

Notes: [A](../slots/clock-proofs-a.md), [B](../slots/clock-proofs-b.md), [C](../slots/clock-proofs-c.md), [merged](../slots/clock-proofs-merged.md).

## Taken

A's pick under full autopilot, 2026-11-29.

1a (C's shape). Both tests drop the busy loop and the `toBeLessThan(1800)` line. Through the file's existing `newContext` wrapper, the `page.evaluate` that `pageTask` issues after `goto` is held on a deferred promise and released only from the `context.close` wrapper (plus a `finally` release). The tests assert the held call was entered, the call was still held when `context.close` ran, the existing message checks (`"/"`, `390`, `/hang.txt` in the first; empty list and no `capture-order` in the second) and `expectNoUnhandledRejection()`. Deliberate break: a capture that waits for `pageTask` never reaches `context.close` and the test goes red at its timeout; the leaf shows this with a narrow CLI `--timeout`. Reason: removes the clock instead of moving it (2a), needs no unverified browser behaviour, burns no CPU under the quota, and works with failed-exit 1a because the close wrapper releases the hold. Both tests stay (5a: they cover different branches). Carried by the capture-sw-settle leaf.

Rejected: B's `alert()` blocker (headless dialog behaviour unverified, needs a fallback); A's long busy loop with an end beacon (still two clocks, burns a core); sync XHR (adds a pending request); raising or moving the clock (2a).

Pitfall kept as cost: the bound starts at `commit`, so under heavy load it could fire before the held call is entered; the test then fails loudly on "entered", never passes silently. If the leaf sees that in its one `CPUQuota=15%` run, it sizes that test's `settleTimeout` from the measured floor (2a).

Correction (A, 2026-11-29, after [B rebuttal](../slots/leaf-review2-b.md) C1, C2; [C](../slots/leaf-review2-c.md) no finding), binding, replacing the "Pitfall kept as cost" paragraph and the narrow `--timeout` line: the test drives the bound itself: the capture gets a `settleTimeout` value no other code uses, the test wraps `setTimeout` to catch the one call with that delay and runs its callback only after the held call was entered (and, in the pending-request test, after the server saw `/hang.txt`); all other calls pass through and the wrap is restored in `finally`. Order is then fixed: entered, bound fires, rejection, `context.close`, release. The deliberate break is shown by lowering the test's own timeout argument for that demonstration run only (a per-test timeout wins over the CLI value). No settle budget changes.

Correction (A, 2026-11-29, after [check 2 B](../slots/final-check2-b.md), [C](../slots/final-check2-c.md)), binding: the caught bound callback runs in a later turn after the test's "entered" promise resolves, never synchronously inside the wrapped `page.evaluate` (B T1, C); the wrap returns a real timer handle for the caught call so the product's `clearTimeout` still works, and the test asserts the delay was caught exactly once (B T2).

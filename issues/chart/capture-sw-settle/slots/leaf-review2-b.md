# Clock-proofs rebuttal and leaf re-review (B), 2026-11-29

Reads only, no runs. Code facts are from `captureRoute` and `captureSite` in `scripts/libraries/unchanged-output.ts` and the two settle-bound tests in `deploy-core.test.ts`.

## Part 1: clock-proofs rebuttal

I accept C's blocker over my `alert()`. It needs no unverified browser behaviour. Two disagreements remain.

C1. Quote: "Reason: removes the clock instead of moving it (2a)" and "Pitfall kept as cost: the bound starts at `commit`, so under heavy load it could fire before the held call is entered".
- Fact: in `navigate`, the 500 ms timer is armed right after `await page.goto`. The held call is entered only after `await nav.text()` and the first `pageTask()`. So the test still races a 500 ms clock against one browser round trip. Under the same `CPUQuota=15%` probe that read 3203 ms for the whole capture, that round trip can pass 500 ms.
- Fact: the first test has the same race on a second assertion. Its message must name `/hang.txt`, and that needs the page's request event to reach Node before the bound fires. The cost line covers only "entered".
- What goes wrong as written: the leaf ships tests that still go red under load, now on "entered" or on the `/hang.txt` check. The stated remedy then resizes `settleTimeout` from a measurement, which is a budget change in a fork meant to remove the clock.
- Fix without a clock: the test drives the bound itself. Give the capture a `settleTimeout` no other code uses, wrap `setTimeout` in the test to catch the one call with that delay, and run its callback only after the held call was entered (and, in the first test, after the server saw `/hang.txt`). Order is then fixed: entered, bound fires, rejection, `context.close`, release. No latency can reorder it. The wrap is restored in `finally`.
- If A keeps the pick as written, the cost line should name both assertions, and criterion 6 should not say "no wall-clock threshold in the proof" without the qualifier.

C2. Quote: "the leaf shows this with a narrow CLI `--timeout`".
- Fact: both tests pass `300000` as their own timeout argument. A per-test timeout wins over the CLI value. The lane already runs with `--timeout=30000` while these tests are allowed 300 s. From reading, not run.
- What goes wrong as written: the deliberate-break demonstration waits the full 300 s, or the implementer concludes the break does not turn the test red.
- Fix: say the break is shown by the test's own timeout, lowered for the demonstration run only, or by waiting it out once.

Other lines of the merged notes and the Taken text: no disagreement.

## Part 2: leaf re-review

First-review items R1 to R6 are fixed in the draft. Remaining or new:

N1. New timing race inside criterion 3.
- Text, design correction: "`settle()` checks resolved entries and attached workers with no entry on every `pageTask` poll, before the quiet check".
- Fact: a poll can be in flight when the attach event arrives. Its page-side answer may predate the `register()` call, so Node sees an attached worker and no entry and refuses. If that `register()` then rejects (the 404 case), the capture was refused for a worker that never registered.
- Effect: criterion 3, with the event delivered, passes or fails by timing. That is a new flake in the leaf's own proof.
- Fix: "attached with no entry" refuses only on a poll issued after the attach event was recorded. A pending entry defers the decision to its resolve or reject.

N2. Criterion 5 is not red on the base for one of its two release forms.
- Text: "released from a `context.close` wrapper by resolving it (or rejecting with 'Execution context was destroyed')".
- Fact: `pageTask` reads `main.counts` from the resolved value. Resolving with `undefined` throws there, `settle` rejects, `navigate` rethrows (the error is not `NAVIGATED_AWAY`), and the base issues no further page call. The proof is then green on the base.
- Fix: resolve with a valid answer that keeps the loop going, `{ counts: { fetch: 0, xhr: 0 }, loadDone: false }`, or use the rejecting form only.

N3. Criterion 4 still names no proof (was R7).
- Fact: the existing "capture settles a fetch the page starts inside its own load handler" runs on `baseUrl`, a secure origin. No named test covers a load-handler fetch on a `distDir` capture, which is the only place the wrapper's presence check matters.
- Fix: add "proven by an own test on a `distDir` capture, green on base and head" (a guard, not a red-first proof).

N4. Criterion 6 carries C1 and C2.
- "with no wall-clock threshold in the proof" is not true while the 500 ms bound races the held call's entry. "shown with a narrow `--timeout`" does not shorten a test that sets its own 300 s.
- Fix: as in C1 and C2.

No finding on: criteria 1 and 2, the consumers list, the load-budget section, owned surfaces, the held disagreement, criterion 7.

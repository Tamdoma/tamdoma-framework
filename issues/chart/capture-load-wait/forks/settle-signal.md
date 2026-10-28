# Capture settle signal

## Question

Q1. What tells the unchanged-output capture that a page visit is complete, in place of Playwright's `networkidle`?

Q2. What happens when a page never settles?

Q3. Which layer owns the fix: the capture code, or the tests that run it?

Q4. Does the leaf start with a diagnosis step for the historical stall?

### Carries

- Intake #470 verbatim; Playwright 1.63.0 marks `networkidle` DISCOURAGED for testing.
- Related open chart issues/chart/merge-verify-time (verify duration); not re-charted.

## Findings

[map-merged.md](../slots/map-merged.md) E1-E6 and the two rebuttals. Corrections from rebuttals: B ranks no mechanism above the others (pending fetch, unprocessed completion, lifecycle delay all open); contention is correlated, not proven causal; a handler-set drain alone is not sufficient because digests land on `requestfinished` (B); a single empty check allows a one-sided live/candidate race, so settlement re-checks after a page tick (C).

## Taken

A's pick under autopilot, 2026-10-28.

- Q1: after `load`, the capture settles when every request the page started has finished or failed in the browser's own events (`requestfinished`, `requestfailed`), then lets the page run one more task and checks again, repeating until a check finds nothing new and nothing pending. Contract boundary: requests started up to load plus their response-driven chains; requests abandoned by a navigation away are excluded as today; requests first started by a timer after the capture settles are not captured, on both sides alike. The exact accounting is open for the plan but must pass the delayed-chain proof. Reason: the capture already sees every request; this measures the property the gate needs instead of wall-clock quiet. Rejected: `load` alone (loses chained fetches, B's scratch proof), longer timeout or retry (keeps the heuristic, hides the next defect), fixed sleep, partial capture on timeout, static enumeration, a site readiness marker. Consultants: (A,B,C).
- Q2: fail within the existing 30 s per-width bound, naming the route, the width and each unfinished request URL. Reason: fail-closed as today, and the error becomes the diagnosis the current one lacks. Consultants: (A,B,C).
- Q3: the capture code in unchanged-output.ts, since production join prep runs the same capture. Consultants: (A,B,C).
- Q4: no mandatory diagnosis or stress step; the leaf reports the historical cause as unproven, and the Q2 message diagnoses any future occurrence. Consultants: (A,C); B agrees provided uncertainty is recorded and no stress campaign or reproduction blocker is required.
- Proof shape: a page that keeps fetching every 100 ms after load (never quiet: red today, deterministic) and a delayed chained fetch (green today, red for `load` alone) are separate proofs (A,B,C). Leaf proof is the deploy suite plus configured checks; full verify stays the merge's job (A,B,C).

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F13 and leaf-review-C.md F1, F2)

- Coverage contract, bounded (B F13): the capture records every request it observed up to settlement. Settlement: a check finds nothing pending and nothing started since the previous check, with one page task run between the two checks (C F1). So a chained fetch that starts from response handling before the next check is waited for; work a page starts after an unrelated async gap or a timer is captured only if it starts before settlement, on both sides alike. The design promises nothing wider.
- Never-quiet proof without a load race (C F1): criterion 1 uses a page that starts a request more often than every 500 ms (networkidle never fires) but with gaps far longer than one request takes from disk, for example every 400 ms; it asserts the page assets are recorded and the capture finishes, not a ping count.
- Failure-case cost (C F2): `captureSite` gains a settle bound in its existing `CaptureSource` options, defaulting to the current 30 s, so the criterion 3 case runs with a bound of about 1 s and adds about 1 s to the deploy suite; production keeps 30 s.
- Bound scope (C F3, slots/leaf-recheck-C.md): the settle bound covers the whole wait after `goto` commits, the `load` wait and settlement together, and a timeout in either stage throws the same error naming the route, the width and each unfinished request URL, including a request that blocks `load`.

# Design: capture-settle-signal

## Binding decisions, verbatim

### settle-signal (issues/chart/capture-load-wait/forks/settle-signal.md)

#### Taken

A's pick under autopilot, 2026-10-28.

- Q1: after `load`, the capture settles when every request the page started has finished or failed in the browser's own events (`requestfinished`, `requestfailed`), then lets the page run one more task and checks again, repeating until a check finds nothing new and nothing pending. Contract boundary: requests started up to load plus their response-driven chains; requests abandoned by a navigation away are excluded as today; requests first started by a timer after the capture settles are not captured, on both sides alike. The exact accounting is open for the plan but must pass the delayed-chain proof. Reason: the capture already sees every request; this measures the property the gate needs instead of wall-clock quiet. Rejected: `load` alone (loses chained fetches, B's scratch proof), longer timeout or retry (keeps the heuristic, hides the next defect), fixed sleep, partial capture on timeout, static enumeration, a site readiness marker. Consultants: (A,B,C).
- Q2: fail within the existing 30 s per-width bound, naming the route, the width and each unfinished request URL. Reason: fail-closed as today, and the error becomes the diagnosis the current one lacks. Consultants: (A,B,C).
- Q3: the capture code in unchanged-output.ts, since production join prep runs the same capture. Consultants: (A,B,C).
- Q4: no mandatory diagnosis or stress step; the leaf reports the historical cause as unproven, and the Q2 message diagnoses any future occurrence. Consultants: (A,C); B agrees provided uncertainty is recorded and no stress campaign or reproduction blocker is required.
- Proof shape: a page that keeps fetching every 100 ms after load (never quiet: red today, deterministic) and a delayed chained fetch (green today, red for `load` alone) are separate proofs (A,B,C). Leaf proof is the deploy suite plus configured checks; full verify stays the merge's job (A,B,C).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Real browser at the real boundary: every proof runs headless Chromium through `captureSite`/`captureRoute` with the existing test helpers (`serveHttp`, the shared capture browser, unchanged-output fixtures); no mocked browser events. These helpers are the repo's existing test fixtures, not new machinery.
- Criterion 1 is the red-first reproduction of the bug class (a never-quiet page times out on the base); criterion 2 is a deliberate break (`load` alone) for the evidence the gate exists to compare; criterion 3 shows the new failure message.
- Existing tests that guard criterion 5 stay as they are; no duplicate cases.
- Expected digests in criterion 2 are computed from the bytes the test serves, not from a capture.

## Leaf architecture

Owned surface: `captureRoute`'s navigate loop and the request accounting it uses, and a settle-bound field on `CaptureSource` (default 30 s) passed from `captureSite`, in unchanged-output.ts; new cases in the deploy skill's existing test file beside the capture tests.

Consumers of the changed state:
- `captureSite` closes each route's context after `captureRoute` returns and drains `interception.handlers`; settling earlier must leave that drain and the `interception.failed` race unchanged.
- `onFinished` records digests on `requestfinished`; settlement waits for browser completion events, not route-handler exit, so no digest is dropped (B).
- deploy-core.ts join prep (`captureSite({ distDir })` for live and candidate) and the URL-mode capture both call `captureRoute`.
- The "interrupted by another navigation" handling in the loop: the extra page task must tolerate a page that navigated away, as goto already does (C).

Open for the plan: the exact accounting (which page events count a request as started and settled, how a request abandoned by navigation leaves the count) and how the "one more page task" is run; it must pass criterion 2 and the existing navigation-away case.

Exclusions: `WIDTHS`, per-width re-navigation, the 30 s production default, other skills' waits, verify lanes. The criterion 3 case sets the shorter bound; no other caller changes it.

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F13 and leaf-review-C.md F1, F2)

- Coverage contract, bounded (B F13): the capture records every request it observed up to settlement. Settlement: a check finds nothing pending and nothing started since the previous check, with one page task run between the two checks (C F1). So a chained fetch that starts from response handling before the next check is waited for; work a page starts after an unrelated async gap or a timer is captured only if it starts before settlement, on both sides alike. The design promises nothing wider.
- Never-quiet proof without a load race (C F1): criterion 1 uses a page that starts a request more often than every 500 ms (networkidle never fires) but with gaps far longer than one request takes from disk, for example every 400 ms; it asserts the page assets are recorded and the capture finishes, not a ping count.
- Failure-case cost (C F2): `captureSite` gains a settle bound in its existing `CaptureSource` options, defaulting to the current 30 s, so the criterion 3 case runs with a bound of about 1 s and adds about 1 s to the deploy suite; production keeps 30 s.
- Bound scope (C F3, slots/leaf-recheck-C.md): the settle bound covers the whole wait after `goto` commits, the `load` wait and settlement together, and a timeout in either stage throws the same error naming the route, the width and each unfinished request URL, including a request that blocks `load`.

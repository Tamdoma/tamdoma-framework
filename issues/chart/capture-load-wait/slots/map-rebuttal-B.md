# Slot B disagreement-only rebuttal

2026-10-28. Read only map-merged.md for this exchange. T1 means retained runtime observation, T2 source behavior, T3 unconfirmed inference.

## Evidence

none

## Mechanism

“Most likely (B,C): no real request is pending” overstates my position. I left an unfinished startup fetch and a fulfilled request awaiting browser completion open alongside lifecycle accounting delay. The failing log records load and the timeout, but neither pending requests nor the failing route or width. It cannot rank “no real request pending” above those alternatives. Evidence: T1, `issues/open/merge-verify-time/chain-evidence-capture/implementation/check-verify-1793184788378-3867299.log`, observed 2026-10-28. My preferred mechanism remains T3: request accounting or lifecycle completion stalls after ordinary load, with the precise state unknown.

## System view

“Every response the page started is recorded” needs a completion boundary. Capture deliberately excludes unfinished requests abandoned by navigation and cannot cover arbitrary future timers. Otherwise the target contradicts the retained navigation-away test. Evidence: T2, `captureRoute` records only `requestfinished`; existing test “capture resolves past a request the server never answers”, inspected 2026-10-28.

“Fails under exactly the load merge verify creates” presents contention as established causation. The failures occurred during parallel verification, but no retained trace proves contention caused them. Evidence: T1, the failing verify log and the 2026-10-23 attempt in `issues/closed/satellite-homepage-design/home-display-copy/review-B.md`; causal explanation remains T3 as of 2026-10-28.

## Options

I prefer explicit startup settlement, but did not endorse a page tick and recheck as an already sufficient algorithm. Handler settlement precedes browser `requestfinished`, and a tick must be shown to include response-driven chained starts. Keep that implementation choice subject to the delayed-chain proof. Evidence: T2, `captureRoute` handler tracking versus `onFinished`; T1, scratch delayed-chain diagnostic, `/tmp/capture-load-wait-map-B-evidence-a5p6pk5b/probe.log` and traces, 2026-10-28.

## Pitfalls

none

## Points where slots differ

**D-a correction:** My diagnosis-first position does not require a stress loop or successful reproduction before fixing readiness. Inspect the available evidence first, add a targeted scratch diagnostic when it resolves a material uncertainty, and preserve uncertainty if the historical stall cannot be reproduced. I did not propose blocking the leaf solely because reproduction fails.

**D-b clarification:** The delayed-chain case passes current networkidle and fails load-only. It guards against a replacement losing evidence. It is not a red-first reproduction of #470. A periodic-fetch case can separately demonstrate removal of the quiet-window requirement, provided its expected capture boundary is explicit.

**D-c correction:** “Lifecycle checks” did not mean a separate full verify beyond the repository's required workflow. There is no disagreement if the deploy suite runs in the leaf and full verify runs at merge as configured.

## Final positions

- **D-a:** Evidence-first diagnosis, without a mandatory stress campaign or reproduction blocker.
- **D-b:** Both cases, with delayed-chain coverage and removal of the quiet-window requirement treated as distinct proofs.
- **D-c:** Run the deploy suite and required lifecycle checks, leaving full verify to merge when that is the configured workflow.

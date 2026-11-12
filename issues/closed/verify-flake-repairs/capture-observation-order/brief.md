# Brief: capture-observation-order

## What

`captureRoute` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` leaves a width only after an order proof on the request-observation path: proof that no request the page started earlier is still unseen by the capture. The fixed 100 ms quiet wait (`settleQuietWindowMs`) is removed. The settle bound stays and is the only clock in the settle decision.

If the plan cannot show such an order proof with a local witness, the leaf stops and reports what it found. It ships no longer wait.

Observable outcome: a request whose observation arrives late is still recorded at its width.

Kept, none loosened and none deleted: every capture settle case that exists today keeps its expectation. These are the chained fetch, the current-document load after a navigation, the load-blocking request at the bound, the request hung after load, the bound under a blocked load handler with its under-1800 ms limit, pings past load, the default 30 s bound, and the reset-asset and service-worker rejections. (A,B)

Not promised: that the two live bound cases never go red again on a starved host. The chart door reads them in later merge runs.

## Why

Four capture cases went red and green again 13 times between 2026-10-28 and 2026-11-05, four of them after the diagnostic leaf `capture-settle-trace`. The trace of 2026-11-05 shows the order: `load` at +60 ms, the next width's navigation started at +164 ms, and the first width's request `/a?w=390` seen at +2099 ms. The first width's digest was missing.

The capture moves on when it saw no open request for 100 ms. In that red run the page kept answering while the browser's request events arrived 2 s late, so "no open request" was true too early. Any fixed wait has this fault with another number.

## Done-criteria

1. With request observation stalled past the old 100 ms wait while the page keeps answering, the capture still records the page's requests at both widths: the chained pair `/a` and `/b`, and the current document's `/loaded.txt`. The same stall against the rule before this leaf loses a request.
2. No fixed quiet time is left in the settle decision. The settle bound is its only wall-clock value.
3. A request that was observed and never finishes fails the capture at its settle bound, and the message names the route, the width and the request URL.
4. With page work held blocked, the settle bound rejects without waiting for that page work to finish, leaves no unhandled rejection and cancels the pending order proof.
5. The bound message names only requests the capture observed.
6. Whatever the order proof itself sends or receives never appears in the capture's result: not in the recorded responses, digests or counts.

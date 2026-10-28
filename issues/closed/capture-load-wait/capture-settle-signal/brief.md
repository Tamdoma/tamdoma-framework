# Brief: capture-settle-signal

## What

`captureRoute` in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` stops waiting for Playwright's `networkidle` after each navigation. After `load` it settles when every request the page started has finished or failed in the browser's own events, lets the page run one more task, and settles when a check finds nothing pending and nothing started since the previous check (A,B,C). One settle bound (default 30 s) covers the `load` wait and settlement together; a page that does not settle within it fails naming the route, the width and each unfinished request URL.

## Why

Tamdoma/tamdoma-framework#470: join prep tests in `test:cf-workers-deploy` intermittently time out on `waitForLoadState("networkidle")` after `load` already fired, each time costing a full merge verify retry (about 21 min on the serial lane). Playwright 1.63.0 marks `networkidle` as discouraged for testing: it waits for 500 ms of network quiet, a wall-clock property, while the gate needs every started response recorded. The current error names no pending request, so each occurrence is retried, never diagnosed.

## Done-criteria

1. A capture of a page that starts a request more often than every 500 ms after load, with gaps far longer than one request takes, finishes and records that page's assets at both widths; on the base it times out (A,B,C).
2. A response from a chained fetch (a request started from a `.then` of an earlier response, each answered after a delay) is recorded at both widths with its expected digest; a capture that waits only for `load` misses it.
3. A request that never finishes on a page that stays put, whether or not it blocks `load`, makes the capture fail at its settle bound, naming the route, the width and that request's URL; the bound defaults to the current 30 s and a caller can set it shorter (A,C).
4. No capture step waits on a window of network quiet.
5. Existing capture behaviour holds: the unchanged-output gate gives the same results for every existing fixture case, a page that navigates away from a hung request still resolves, and redirect, service-worker refusal, decoded-body digest and disk-versus-server parity behaviour are unchanged.
6. The report states that the historical stall's cause was not reproduced and stays unproven.

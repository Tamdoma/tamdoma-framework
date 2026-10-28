# Merged map: capture-load-wait

Sources: map-A.md, map-B.md, map-C.md (blind).

## Evidence

- E1 (A,B,C) Failing log: domcontentloaded and load fired, then 30 s with no networkidle, candidate capture (deploy-core.ts:2107). Same line on the closed home-display-copy attempt. `akrogon flaky` lists two join prep test names once each on 2026-10-28.
- E2 (A,B,C) Join prep captures in dist mode: every local request is fulfilled from disk by the capture's own route handler; no fixture server, no outside request. Fixture page: css, js, two pngs, one `fetch('/assets/shared.json')`.
- E3 (A,B,C) Playwright 1.63.0 marks networkidle DISCOURAGED for testing. B: its implementation starts a 500 ms timer when tracked requests empty, also needs child frames idle (coreBundle `_startNetworkIdleTimer`).
- E4 (A) Probe at load 0.5 and nice 19: 26 visits clean in 2.5 s; no favicon request; no reproduction.
- E5 (B) Scratch: `load` alone captured the fixture's resources but lost both responses of a delayed chained fetch (`/first` then `/second`, 150 ms each); networkidle captured both.
- E6 (C) Existing tests guarding nearby behaviour: "URL capture equals dist capture", "capture resolves past a request the server never answers" (navigates away while a request hangs), service-worker refusal, context-disposal and handler-settlement cases.

## Mechanism

- Most likely (B,C): no real request is pending; the networkidle accounting stalls or is delayed under load. Possible (B,C): one fulfilled request whose browser completion is not processed. Rejected (B,C): fixture-server traffic (no server in dist mode).
- Unconfirmed by all slots; no trace of the stuck state exists.

## System view (A,B,C)

- Target mismatch: the gate needs "every response the page started is recorded"; the sensor is wall-clock network quiet, which fails under exactly the load merge verify creates.
- Retry loop hides it: unchanged-head retry passes, costs about 21 min, produces no owner or diagnosis.
- Sensor gap: the timeout message names no pending request (A,B,C); flaky counts split by test name so no single count grows (C).

## Options

1. Completion signal
   - load only (rejected A,B,C): loses fetch responses (E5).
   - load, then settle on the capture's own accounting, re-checking after a page tick so chained starts are seen (A,B,C pick). A: count browser `request` vs `requestfinished`/`requestfailed`. C: drain the route-handler set plus a tick and recheck. B: handler set alone is not enough, digests land on `requestfinished`.
   - longer timeout, retry, fixed sleep, partial capture, static enumeration, site readiness marker (rejected).
2. On no settlement: throw within the existing 30 s bound naming each pending URL (A,B,C).
3. Layer: capture code in unchanged-output.ts, since production join prep runs the same capture (A,B,C).

## Pitfalls

- Coverage shrink for requests first started by a timer well after load: symmetric live/candidate, stated in the capture's contract (C); networkidle only covered starts inside its quiet window.
- `requestfinished` lag after handlers empty: settle on browser completion events, not handler exit (B,C).
- Navigation-away pages and abandoned requests: keep "capture resolves past a request the server never answers" passing (B,C).
- Calling one green stress run proof of the historical cause: report it as unproven (B).

## Points where slots differ

- D-a: B and C put a diagnosis step first in the leaf (scratch instrumented loop under load; C would stop the leaf if a URL stays pending). A drops it: the new timeout message is the diagnosis for any future occurrence, and no reproduction was found at charting.
- D-b: C proposes a red-first case of a page that fetches every 100 ms after load (networkidle never settles, deterministic red today). B proposes a delayed chained fetch case where `load` alone goes red. A: both.
- D-c: B: run lifecycle checks and the deploy suite; C: deploy suite only, full verify is the merge's job.

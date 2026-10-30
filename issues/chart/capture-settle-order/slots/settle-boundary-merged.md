# settle-boundary, merged notes (A, B, C)

Sources: settle-boundary-A.md, settle-boundary-B.md, settle-boundary-C.md.

## Measurement (A, 2026-10-30, scratch worktree with event trace in captureRoute)

- Named case alone, 20 loops plus 12 CPU burners, about 5 minutes: 3216 green, 0 red. Every traced run shows main-document `request` before its `framenavigated`.
- Whole deploy-core.test.ts, 16 parallel loops: stopped by the operator's CPU complaint after 16 green runs. No red trace exists. Further stress runs are off unless the operator asks.

## Q1 options

- Read loaded from the page: pageTask returns `document.readyState === "complete"`; delete `loaded`, `onLoad`, the load listener and the reset in onFramenav; keep the commit prune (A,C). Cost: none beyond one value per round trip; pageTask's navigation-interrupted throw becomes the sole gate (C P4).
- Playwright's document-bound load state: `page.waitForLoadState("load", {timeout: 0})` inside the existing race (B; C runner-up). Same deletion. Cost: a second waiter beside the race.
- Also source `pending` and the nav marker from the route `invoke` instead of `page.on("request")` (C). B E2: Playwright `FrameManager.requestStarted` emits `request` before route handling, so `invoke` is not earlier than `onRequest`.
- Rejected by all: unconditional reset on framenavigated (breaks same-document navigation, C R1), wider window, retries, serialised verify, init-script fetch wrappers (C R5).

## Cause: points where slots differ

- A and C: stale `loaded` when the main-document request event reaches Node after framenavigated.
- B E2 (installed Playwright 1.63.0 source) and A's trace: under `context.route("**/*")` the main-document `request` event precedes route handling, and commit needs the route fulfilment, so that order cannot occur for the intercepted document. If B holds, the stale-flag path is not the failure.
- Remaining live mechanism (C P1, and the code's own comment): the load handler's `fetch('/loaded.txt')` request event reaches Node more than 100 ms after a pageTask round trip already saw load with nothing pending; settle returns, the next width's navigation prunes the request, and the digest is missing ("received undefined"). Neither readyState nor waitForLoadState removes this; it is the quiet-window bet 8f093c9246 made.

## Q2 proof

- No deterministic red-first exists today. The retained reds prove the bug (C) but are not a test. A forced late event via a spy models an order the stack may forbid (B O6) unless it matches the real mechanism.
- Evidence under loaded full verify, not isolated greens (A,B,C). C: loop on the leaf head under parallel-verify load with a stated count; B: one representative full verify, log and SHA recorded.
- No new runner, stress harness or test command (A,B,C).

## Open questions

- Q3 (B): does a failing trace show stale load state or correct load followed by a missed request? Unanswered; no red trace.
- Q4 (B): which trace event separates base red from fixed green?
- C: after a cross-document navigation mid-capture, should the visit wait for the second document or end?
- C: `pending` vs `interception.handlers`: one sentence in the leaf on why they stay separate.

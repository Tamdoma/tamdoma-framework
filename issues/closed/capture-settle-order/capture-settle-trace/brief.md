# Brief: capture-settle-trace

## What

Tests only, in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. The two capture-settle cases, "capture waits for the current document load after a previous document loads during goto" and "capture waits for a fetch chained off a delayed response at both widths", record the ordered Node-side events of the capture visit and print them in the failure only when an expected digest is missing. Recorded events, each with a millisecond timestamp: main-document request, main-frame framenavigated, load, each request start and finish with its URL, each width's navigation start, the page close, and the moment `captureSite` returns. The cases reach the page through the existing `newContext` spy (the chained case gains the same spy). One helper inside the test file serves both cases. Product code (`unchanged-output.ts`) is unchanged.

## Why

GitHub Tamdoma/tamdoma-framework#495: the "previous document" case flipped red then green in full merge verify three times after the covering repair 8f093c9246 (runs 35769d81, 74191bf1, 07b2d190 on 2026-10-29), each red showing only `/loaded.txt` expected, `undefined` received. The chart ruled out a stale load flag and found no fix that removes the remaining hypothesis (the load handler's request reaching Node after the quiet window) without new machinery, and no faithful deterministic red-first. The next ordinary merge-verify red must show the event order so a follow-up chart can choose the fix; #495 stays open until then.

## Done-criteria

1. With a deliberate break in the implementer's working tree (settle forced to return before load, not committed), each of the two cases fails and its failure output lists the recorded events in order with timestamps, ending with the page close and the `captureSite` return; on the restored code both cases pass.
2. A passing run of either case prints no recorded-event text.
3. The two cases keep their existing fixtures and digest assertions, and `unchanged-output.ts` is unchanged.

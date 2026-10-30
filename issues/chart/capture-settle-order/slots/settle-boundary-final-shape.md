# settle-boundary final shape (A's autopilot pick 1a)

Leaf `capture-settle-trace`, repo framework, tests only.
- [new] Both named cases in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` ("capture waits for the current document load after a previous document loads during goto", "capture waits for a fetch chained off a delayed response at both widths") record, through the page they already reach via the existing `newContext` spy (the chained case gains the same spy), the ordered Node-side events of the visit: main-document request, framenavigated (main frame), load, each request start and finish with URL, and each width's navigation start, with millisecond timestamps.
- [new] The events are printed in the failure only when an expected digest is missing; a passing run prints nothing extra; assertions and fixtures unchanged.
- [new] One shared helper inside the test file serves both cases (no new file, runner or command).
- Product code (`unchanged-output.ts`) unchanged; `startedSeq` cleanup out of scope.
- Done-criteria: (1) with a deliberate break (settle forced to return before load) each case fails and its message shows the event order, then passes on the restored code; (2) a green run's output carries no trace text.
- #495 not in sources; pending step: once a traced red of either case appears in a merge-verify log (`akrogon flaky`), open a chart door on #495 with that trace.

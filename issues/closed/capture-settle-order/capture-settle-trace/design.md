# Design: capture-settle-trace

## Binding decisions, verbatim

### settle-boundary (issues/chart/capture-settle-order/forks/settle-boundary.md), A's autopilot pick 1a, 2026-10-30

The leaf changes tests only: the two named capture-settle cases record the ordered Node-side page events of the visit (main-document request, framenavigated, load, every request start and finish with URL, the next width's navigation start, millisecond timestamps) and print them in the failure only when a digest is missing, so the next ordinary merge-verify red names the mechanism at no extra CPU; product code unchanged; a follow-up chart picks the fix from that trace. Reason: every seat agrees no fix within the limits (no stress harness, no new machinery, no wider timer) removes the remaining hypothesis and no faithful red-first exists; a load-source swap repairs a path all seats ruled out; recording #495 a third time without a trace learns nothing.
Rejected: readyState or waitForLoadState as the fix (closed path); sentinel barrier or in-page recording (new product machinery, unproven order, CSP and session gaps); wider quiet window (cost on every route and width, still a bet); retries or serialised verify (hide the defect).
Binding: #495 stays out of leaf `sources`; a pending step opens a chart on #495 once a traced red exists.
Final-shape correction (C, adopted): the event list also records the page close and the `captureSite` return, so a last-width (1440) red can be ordered against the end of the visit.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, current interpretation: no test is added; two existing regression cases gain failure output. The deliberate break is the proof that the trace appears (one known-good pass, one deliberate break failing), done in the working tree and not committed. No runner, stress loop, command or machinery is built; `checks.cheap` does not run this suite, so the implementer runs the two cases directly (`bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture waits for (the current document load|a fetch chained)'`) and merge verify runs them again. No live run, model call or outside call.

## Leaf architecture

- Owned surface: the two named tests in `deploy-core.test.ts` and one helper in that file.
- Event source: listeners the test attaches to the page it receives through the `sharedCaptureBrowser.newContext` spy (`context.on("page")`); the test's listeners register before `captureRoute`'s, on the same page emitter, so they see the order capture sees. The test's listeners stay attached after `captureRoute` removes its own, which is why the page close and the `captureSite` return are recorded as end markers.
- Output: only on a missing digest; the existing digest `expect` keeps its expected value. How the text reaches the failure (assertion message or thrown error) is Open for the plan, provided the failure still names the missing digest.
- The doc-load case already wraps `page.goto`; the wrapper's navigation to `/previous` is part of the recorded order.
- Exclusions: `unchanged-output.ts` (settle logic, `startedSeq`) belongs to the follow-up chart on #495; other capture tests unchanged.
- Dependencies: none.

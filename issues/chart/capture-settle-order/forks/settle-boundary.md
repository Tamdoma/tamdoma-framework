# Settle boundary

## Question

Q1. Where does "the current document has loaded" come from in `captureRoute` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`), so a load of an earlier document can never let the visit settle before the current document's load and the requests its load (or a response to them) starts?

Q2. What proves the fix: which red-first reproduction, and what evidence under the loaded full-verify conditions that produced the retained failures?

### Carries

- Destination (CHART.md): settle at both widths only after the current document's load and every request that load, or a response to it, starts, whatever order browser events reach Node; both named cases stop flipping under loaded full verify (B rebuttal 2: chained requests stay in scope).
- B rebuttal 1: an isolated pass is not closure evidence; verify under the conditions that produced the retained failures.
- Off route for this fork: retries, widened windows or serialised verify that hide the order (B map R1/R2).
- Related: closed chart capture-load-wait, leaf issues/closed/capture-load-wait/capture-settle-signal; commits 635efdf583, 48237645d3, 8f093c9246.

## Findings

Notes: slots/settle-boundary-A.md, -B.md, -C.md, merged slots/settle-boundary-merged.md, rebuttals slots/settle-boundary-rebuttal-B.md and -C2.md (C restarted by the operator before its rebuttal).

- Measured (A, 2026-10-30, scratch worktree with an event trace in captureRoute): the named case alone, 20 loops plus 12 CPU burners, 3216 green, 0 red; every trace shows the main-document `request` before its `framenavigated`. A whole-file loop (16 parallel) was stopped at the operator's CPU complaint after 16 green runs. No red trace exists.
- Stale-flag cause closed (A,B,C after rebuttal): under `context.route("**/*")` Playwright 1.63.0 emits `request` inside `FrameManager.requestStarted` before route handling, and commit needs the route fulfilment, so `docNavSinceFramenav` is always set before the main document's `framenavigated` (B E2, C rebuttal 1; better-than-training, installed coreBundle.js, 2026-10-30). Moving `pending` into `invoke` is not earlier (C rebuttal 1, CRNetworkManager pairing).
- Remaining hypothesis, unverified (A,B,C): the load handler's request reaches Node more than 100 ms after a page task already saw load with nothing pending. readyState and waitForLoadState do not touch it; networkidle is the same accounting behind a 500 ms timer (C, `Frame._startNetworkIdleTimer`). Only a barrier on the network path or in-page request recording removes it, both new machinery with CSP and session gaps (C, model-knowledge).
- Red-first (A,B,C): no faithful deterministic red exists; a test-side delay of the listener or route handler is red on today's code but models a lag downstream of Playwright's pairing, so it cannot drive a fix (C rebuttal 3, B rebuttal B3).
- Way forward (B rebuttal B3): obtain the distinguishing trace during an ordinary existing full verify.

## Taken

A's autopilot pick, 2026-10-30: 1a. The leaf changes tests only: the two named capture-settle cases record the ordered Node-side page events of the visit (main-document request, framenavigated, load, every request start and finish with URL, the next width's navigation start, millisecond timestamps) and print them in the failure only when a digest is missing, so the next ordinary merge-verify red names the mechanism at no extra CPU; product code unchanged; a follow-up chart picks the fix from that trace. Reason: every seat agrees no fix within the limits (no stress harness, no new machinery, no wider timer) removes the remaining hypothesis and no faithful red-first exists; a load-source swap repairs a path all seats ruled out; recording #495 a third time without a trace learns nothing.
Rejected: 1b readyState or waitForLoadState as the fix (closed path); 1c sentinel barrier or in-page recording (new product machinery, unproven order, CSP and session gaps); 1d wider quiet window (cost on every route and width, still a bet); retries or serialised verify (hide the defect).
Binding: #495 stays out of leaf `sources` (the leaf does not deliver its expected behavior); a pending step opens a chart on #495 once a traced red exists.
Standing dissent: none.

# Intake: in-phase-repair

## Scope

Destination: framework. Errors an agent finds in its own work during a phase or subphase (writing, composition, extraction, analysis, render) go back to the producing agent under the framework's repair rules and are rechecked, instead of halting to the operator. Lifecycle gates, phase-boundary checks, credentials, approvals, payments and real business decisions stay out of scope. Prefer cutting and simplifying shared rules over adding per-site loops.

## Provenance

- Operator: 2026-10-22, door pane wA:pMT, two messages below.

## Source: operator 2026-10-22 question

All of the bug fixes we did in the last 2 weeks here, are they all pointing the agent to fix the mistakes automatically, or forcing the stop and then the user has to continue? Look it up, and use both consultants to see if there are holes where the system stops when the error is found (example, something wrong in the writing) and then passed to the user instead of auto fixed. I'm not talking about the gates, and checks in phases, but asking about work during the phase/subphase.

## Source: operator 2026-10-22 autopilot switch-on

/chart-issues make sure to wait for the consultant responses and then go on autopilot to chart all these out. The key is to not include the human if the errors are discovered during phases, instead they need to go to the agent itself (whatever is the framework rules) to fix those and then recheck. Do it in the most elegant possible way, don't just cram and stack more code, see if you can cut something and make it simpler and easier to maintain first. Just do your due diligence.

watch-framework is the watcher tab in this herdr.

## Agent findings

- Audit brief: slots/stop-audit-brief.md. 304 leaf briefs dated since 2026-10-08, split B (slots/briefs-B.txt) and C (slots/briefs-C.txt).
- B's return: slots/stop-audit-B.md, 21 hole families H1-H21 and 11 unclear U1-U11 on main 1e3ac76d0.
- C's return: slots/stop-audit-C.md.
- Shared defaults seen by A: `.claude/skills/_shared/common-boilerplate.md` Completion criteria ends "If ANY criterion fails: `HALT: INCOMPLETE` with failures." `.claude/workflow/orchestrator/halt.md` covers only missing-input halts and routes to the operator after checking existing resources. `.claude/workflow/orchestrator/parallel.md` Repair Lane routes gate findings through `repairs.json` to `repairs_with` batch skills and leaves non-batch producers on the operator's disposition list.

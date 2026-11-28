# Design: halt-record

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### step-outcome (forks/step-outcome.md), heading `## Taken`, A's pick under full autopilot, 2026-11-23

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check (slots/step-outcome-final-shape.md, -final-check-B.md, -final-check-C.md). Signposts that decided: 3a (one halt rule, one admission fact), 1a (one home for phase position and for uncommitted files), 4a, 5a, and the operator's "remove before add".

Q1 outcome record.
1. `verify-rendered-review.ts` and `prepare-rendered-review.ts` write their log on every exit after the handoff is read, from one exit path through `writeLogFacts`. Success: `result: DONE`, `coverage: complete`. Halt: `result: FAILED`, `coverage: complete`, one new log fact `halt: <CODE>`, the halt message in the body. A failed log write never replaces the halt's own message and exit code. The hand-written log blocks go. Completion surfaces a log's `halt` code as that halt instead of `LOG_RESULT_FAILED`.
2. Stop refusal for a missing model-worker log: decided, then cut at handoff because its required probe could not run (N5 denied). Lands in Off route. Shape kept for re-charting: refuse before `recordAgentStop` (pre-judge with `evaluateAgentStop`, write no stop event for a refused stop); refuse only a `terminal` stop with a bound dispatch whose declared log is absent; one refusal names every unmet obligation; once per stop.
3. A run that returned without its log is recorded `NO_LOG: returned without its log`; "killed run" stays only for dead-session closes. Every reader of the old prefix follows: `recheck-completion.ts` replay kind, `skill-completion.ts` recheck hint, `advance-phase.ts` `isKilledRecord`, `stop-excluded-worker.ts`.
Rejected: completer writes the log from the reply (observer writes the owner's truth); per-skill prose (#731, past mistake 4); a `HALT` outcome value (splits failure handling across readers; B,C).

Q2 halt order. Evidence-validity halts (missing, stale, invalid review) stay fail-fast. Repair-required findings (page content, entry photo, converged home photos) are collected; the design-request merge runs and writes as today (a request, or a blocked row when the allowance is spent); then one halt names every class with its route and the requests written; no `repairs.json` envelope on that halt. A `same_design` pair involving a site in a halting convergence group writes no row and consumes no allowance in that round. The assertions pinning the old order go.
Rejected: today's order (four masked rounds, #862); photo findings as envelope entries (changes the envelope contract for every consumer).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q4: the notice is a branch of its own, outside the `child-not-terminal` re-judge gate, and queues only when the stopping worker has handed back and a condition is `shell-running`. A mid-run wait on an own shell before handback is the normal case and stays silent (B S1, C).
  - Q5: closing roots are collected by a pure helper on every advance, including `completed`; `deleteBlueprintPhaseRecords` stays skipped at `completed`, where the walk receipt needs the records (C). The close-time call of `stageDeletedDispatchFiles` and its root holds go; `rewindChecked` keeps its call (C).
  - Q1.3: the hook code `killed-run-no-log` and its "treating the run as killed" message are renamed with the record (B H1).

Exclusions: Q1.2 (the stop refusal) is cut and Off route; this leaf adds no stop-hook output. Q3 belongs to admission-reads-phase, Q4 to shell-stall-notice, Q5 to phase-close-commit.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the leaf fixes proven bugs, so each fix shows its test failing before and passing after. No machinery: fixtures use the existing script test helpers. The two order-pinning assertions in `run-fixtures.ts` are false expectations once the order changes and are deleted with that reason.

## Leaf architecture

- Owned surfaces: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `log-facts.ts` (the new `halt` fact), `.claude/hooks/posttool/skill-completion.ts` (halt surfacing, the no-log record, the `killed-run-no-log` code and message), `.claude/hooks/scripts/recheck-completion.ts`, `.claude/workflow/scripts/advance-phase.ts` `isKilledRecord`, `.claude/workflow/scripts/stop-excluded-worker.ts`, their tests, and the fixture tests that pin the old order.
- `writeLogFacts` validates through the completion parser and rejects residue with any result but `PARTIAL`, so a halt writes `coverage: complete` (B). `OUTCOME_VALUES` stays `DONE, PARTIAL, FAILED`: the halt is a fact beside FAILED, not a new outcome.
- A halt before the handoff is read (`INVALID_GATE_HANDOFF`, `INVALID_PREP_HANDOFF`) has no log path and writes no log (B).
- `mergeReviewFindings` throws `PHOTO_REPAIR_REQUIRED` inside the site loop and the convergence check throws before `mergeVarietyFindings`: both become collected findings raised once after the merge.
- `verify-rendered-review.ts` never changes `repairs_used` (`design-prep.ts` does), so the allowance is untouched by construction (C).
- Consumers of the changed state: completion reads the new `halt` fact; `validate-phase-sequence` reads DONE or PARTIAL only, so a FAILED log never admits.
- Open for the plan: the completion failure code is a closed union in `skill-completion.ts` and a halt code is free text; name how the halt code travels, a field beside the code or a widened type (B).
- Open for the plan: does `rewindChecked` keep `design-review-request.json` across a rewind to `network-photo-gate` (C)?

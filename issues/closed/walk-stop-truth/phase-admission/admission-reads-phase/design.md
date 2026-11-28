# Design: admission-reads-phase

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### step-outcome (forks/step-outcome.md), heading `## Taken`, A's pick under full autopilot, 2026-11-23

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check (slots/step-outcome-final-shape.md, -final-check-B.md, -final-check-C.md). Signposts that decided: 3a (one halt rule, one admission fact), 1a (one home for phase position and for uncommitted files), 4a, 5a, and the operator's "remove before add".

Q3 admission fact. Delete `currentPhaseDoneLogPath`, its branch and `hasDoneLog`; admission reads the saved phase. The admission refusal names the open phase, and adds the recheck command only when an open record exists for it. `recheck-completion.ts` `eligibility` says "phase <x> is not current (<y>)" instead of "completion already passed". The pre-entry refusal stays. The branch's allow tests go, keeping one proof that next-slot is refused despite a DONE log while same-slot, backward and recorded-skip admits pass.
Rejected: replaying a passed completion (relaxes the prior-visit guard); keeping both facts.

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q4: the notice is a branch of its own, outside the `child-not-terminal` re-judge gate, and queues only when the stopping worker has handed back and a condition is `shell-running`. A mid-run wait on an own shell before handback is the normal case and stays silent (B S1, C).
  - Q5: closing roots are collected by a pure helper on every advance, including `completed`; `deleteBlueprintPhaseRecords` stays skipped at `completed`, where the walk receipt needs the records (C). The close-time call of `stageDeletedDispatchFiles` and its root holds go; `rewindChecked` keeps its call (C).
  - Q1.3: the hook code `killed-run-no-log` and its "treating the run as killed" message are renamed with the record (B H1).

Exclusions: Q1, Q2, Q4 and Q5 belong to the other leaves of this epic.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a proven bug: the refusal test fails before and passes after. The allow tests of the deleted branch hold a false expectation and are deleted as one batch, keeping the proof that the remaining admits pass. No machinery.

## Leaf architecture

- Owned surfaces: `.claude/hooks/validation/validate-phase-sequence.ts`, `.claude/hooks/tests/validate-phase-sequence.test.ts`, `.claude/hooks/scripts/recheck-completion.ts` `eligibility`.
- `validate-phase-sequence.ts` imports no hook state today; naming the recheck command needs the open dispatch records (C). Open for the plan: the smallest read of `skill_dispatches` for the open phase, or the existing `replayCommand` when exactly one open record exists.
- Consumers that relied on the branch: `checkedProgression` (`posttool-core.ts`) already refuses every dispatch the branch admitted, so no producer loses a path it can complete. 4910a88ad9 added the branch with no stated reason. `schema-spine/scripts/capture.ts` sets `skipped_phases` and does not rely on the shortcut (C).
- Open for the plan: does a recorded-skip forward jump rely on `hasDoneLog` (B)? If so it is rewritten to read the recorded skip, under signpost 5a.

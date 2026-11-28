# Design: phase-close-commit

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### step-outcome (forks/step-outcome.md), heading `## Taken`, A's pick under full autopilot, 2026-11-23

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check (slots/step-outcome-final-shape.md, -final-check-B.md, -final-check-C.md). Signposts that decided: 3a (one halt rule, one admission fact), 1a (one home for phase position and for uncommitted files), 4a, 5a, and the operator's "remove before add".

Q5 uncommitted files. 
1. When a slot closes, including the advance to `completed`, the close commits every changed, blocklist-filtered path under the closing slot's declared roots: each closing dispatch's `outputs.deliverable_dir`, plus `advance-phase --manifest`'s `output_dir`. No fallback root: a phase that declares none sweeps nothing. `deleteBlueprintPhaseRecords` returns the swept roots inside the state callback, and one commit helper runs after the write at its three call sites.
2. Deleted as redundant: `stageDeletedDispatchFiles` and root holds at close. `resolveRetryTransfers` and `terminal_snapshot` stay (direct-mode retries need them; B P12).
3. No change to `blueprintCommitPosition`: the slot-close commit covers `actor: system` phases (B P11). A system phase whose handoff declares no root is an `Open for the plan:` question, answered against the fixture.
4. Per-dispatch step commits stay. `held_files` stays; deleting it is recorded only.
Rejected: A's completion refusal on held entries (blind to the 404 never-held files; B,C); per-unit output declarations (a second list of what each script writes; B, C after rebuttal); a fallback to the blueprint `artifact_root` (sweeps other networks).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q4: the notice is a branch of its own, outside the `child-not-terminal` re-judge gate, and queues only when the stopping worker has handed back and a condition is `shell-running`. A mid-run wait on an own shell before handback is the normal case and stays silent (B S1, C).
  - Q5: closing roots are collected by a pure helper on every advance, including `completed`; `deleteBlueprintPhaseRecords` stays skipped at `completed`, where the walk receipt needs the records (C). The close-time call of `stageDeletedDispatchFiles` and its root holds go; `rewindChecked` keeps its call (C).
  - Q1.3: the hook code `killed-run-no-log` and its "treating the run as killed" message are renamed with the record (B H1).

Exclusions: Q1-Q4 belong to the other leaves. Deleting `held_files` is recorded only. `blueprintCommitPosition` is not changed.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: a proven bug: criterion 1's fixture fails before and passes after. The fixture walk uses existing temporary-repo test setup, not new machinery. Tests that pin the deleted close-time root holds hold a false expectation and are deleted with that reason.

## Leaf architecture

- Owned surfaces: `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`deleteBlueprintPhaseRecords` close-time staging, the advance site), `.claude/hooks/posttool/posttool-core.ts` and `.claude/workflow/scripts/advance-phase.ts` (advance sites), the new pure root helper and close commit, their tests.
- The three advance sites run inside state callbacks that must make no git call (B), so the roots leave the callback as a return value and the commit runs after the write.
- `deleteBlueprintPhaseRecords` is skipped at `completed` because `enterBlueprintChecked` needs the records for the walk receipt (C); the root helper reads the records without deleting them.
- `stageDeletedDispatchFiles` has two callers: phase close (deleted) and `rewindChecked` (kept) (C).
- Roots come only from `outputs.deliverable_dir` (emitted by `batchHandoffJson` in `batch-size-fit.ts` and by `design-prep.ts`) and the manifest's `output_dir`. The blueprint's `artifact_root` (`seo/`) is never a root: it would sweep other networks (B,C).
- `resolveRetryTransfers` and `terminal_snapshot` stay: direct-mode dispatches have no slot close and need them (B).
- `held_files` stays; its liveness check already prunes entries the close commits.
- Open for the plan: does foundation-init's handoff carry `outputs.deliverable_dir`, or only `work.items` paths? Answer from a recorded foundation-init handoff; if it carries none, criterion 1's system phase is a fixture phase declaring its root, and foundation-init sweeps nothing until its handoff declares one (B K3).
- Open for the plan: `commitStepOutputs` takes a frozen file list as its only candidacy source and turns changed paths under unproven roots into holds, the opposite of a root sweep (B C1). Name who lists the changed paths under a root, the blocklist applied, and the commit key, index and total a close commit carries.

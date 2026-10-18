# Design: residue-verdicts

## Binding decisions, verbatim

### Residue verdicts (Q1: When does a recorded gate finding or hard break stop blocking admission, completion, recheck and phase close?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. One evaluation that admission, completion, recheck and phase close all read (A,B).
   1. Same work means the same workspace walk, phase entry, skill and gate, plus the unit for unit-scoped phases. Gate id or handoff path alone never relates two runs (B R6). Today's clear matches only skill and gate (`hook-state-tracking.ts:1248`) and receipts add only phase (`:923`). Those are the identities to repair.
   2. A finished run of the same gate for the same work replaces the earlier active findings, pass or fail. A failing replacement blocks on its own new findings unless they are accepted. History is kept and never re-enters the active set (B R4).
   3. Acceptance is current only for its own evidence, phase entry, bindings and artifacts. Where the current phase entry is known, an acceptance stamped with a null entry time is not current (`residue-triage.ts:443`). Contexts with no blueprint entry keep today's null handling (B R5).
   4. A hard break stays blocking until a later completed attempt that satisfied the same work, or a newer handoff for the same phase and skill, replaced it. A missing window or one without failure evidence is not proof of replacement (`advance-phase.ts:535-541`) (B). A still-live hard break is never acceptable (accepted-residue lock).
   5. Completion keeps the failing gate result as evidence and takes the blocking decision from the shared evaluation, not from the exit code alone (B).
   Rejected: patching each reader separately, because each reader would keep its own meaning of "current" (A,B).
   Reason: one sensor for "is this evidence still live" removes the reader disagreement behind #240 items 2 and 4 and #261. No check is removed or demoted, so check-retirement 2a is kept.

### Phase reconcile
Excluded: owned by the sibling leaf phase-reconcile.

### Phase zero
Excluded: owned by the sibling leaf manual-phase-close.

### Gate inputs
Excluded: owned by the sibling leaf gate-input-sources.

### Forked decisions
Excluded: owned by the sibling leaf forked-decisions.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs through the existing hook-state and advance-phase tests with temporary state files and the real scripts as the boundary. No new runner.
- Criterion 3 needs two units of one parallel phase in one state file, which the existing manifest fixtures already build.
- No auth, secrets, browser or outside call is involved.

## Leaf architecture
Owned surfaces: the shared state types and keys in `.claude/hooks/infrastructure/hook-state-core.ts` (`GateRun`, `gateRunKey`, `FindingGate`, `HardBreakFact`, `TriageProblem`) with their compatibility tests (A,B), `.claude/hooks/infrastructure/residue-triage.ts` (`residueDisposition`), `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, the gate evaluation in `.claude/hooks/posttool/skill-completion.ts` (`failGate`, the failure and pass branches around `clearGateFindings`), the gate finding and receipt keys in `.claude/hooks/infrastructure/hook-state-tracking.ts`, `.claude/workflow/scripts/advance-phase.ts` (`recordExcusedByAcceptance`, `isStaleHardBreak`, `triageRefusals`), `.claude/hooks/scripts/recheck-completion.ts`, `.claude/workflow/scripts/record-residue-acceptance.ts` (`--print-report`), and their existing tests.

Literal interfaces: the commands `recheck-completion.ts --step <phase>`, `advance-phase.ts --from <phase>` and `record-residue-acceptance.ts` keep their names and arguments.

States and preconditions this leaf changes:
- One function decides whether a finding or hard break is live for a given work identity, and every reader named above calls it. Its inputs are the evidence record, the work identity and the current phase entry.
- Today's identities are too broad: clearance matches skill and gate only (`hook-state-tracking.ts:1248`) and run receipts add only phase (`:923`). Old records are attributed from their own fields: skill, gate, phase, recording time (`set_at`) against the current phase entry, and `origin.unit_id` where present (`hook-state-core.ts:68`, `:100`). A record missing a field the work identity needs stays live, so nothing is retired that cannot be attributed. This covers findings the old all-route token-contrast gate recorded, which sibling leaf gate-input-sources keeps under the same gate id (criterion 8). (A,B)
- A same-key rerun replaces the active window and keeps the old attempt in `attempt_records` (`hook-state-tracking.ts:112-127`, `:216-243`). Hard-break replacement reads that attempt history, not the window's current `failure_evidence` alone.
- The comment at `advance-phase.ts:211-215` says the coverage rule "never consults acceptance" while `checkManifestRule` uses `acceptedCoverageUnits` (`:393-394`). The plan aligns the comment with the code it keeps.

Exclusions: no check is removed or demoted. Dispatch-record verdicts, record replay scheduling and who triggers a recheck belong to the dispatch-records chart. No change to the acceptance answer format or to who may accept.

Dependencies: none. new-rules-pilot is merged on main.

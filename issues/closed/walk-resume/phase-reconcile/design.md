# Design: phase-reconcile

## Binding decisions, verbatim

### Phase reconcile (Q1: When framework:update changes the blueprint under a walk in progress, how does the walk find its phase again?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. An explicit checked reconcile operation the orchestrator runs on resume (B; C's automatic option dropped).
   1. It resolves the saved phase name in the effective sequence including extensions, and fixes the index and every index-bearing reference in one `withProgression` transition. An index-only fix keeps the entry time. A removed or ambiguous name is refused with the old name and the candidates (B).
   2. A missing entry time becomes a fresh entry of the same phase with fresh verification. Old acceptances do not carry over, and no time is backdated (B).
   3. When the current phase is a manual checkpoint phase with no armed gate, it arms that gate, which makes walks parked at project-init approvable after [phase-zero](phase-zero.md) (B R2).
   4. It never goes through ordinary blueprint entry, which deletes blueprint dispatch records (`hook-state-checkpoint.ts:828`) (B).
   5. The refusal that detects a stale tuple names this operation, so the sensor points to its fix (A).
   Rejected: reconcile on every read, because other state carries phase indexes and reads would gain write authority (B).

### Residue verdicts
Excluded: owned by the sibling leaf residue-verdicts.

### Phase zero
Excluded: owned by the sibling leaf manual-phase-close.

### Gate inputs
Excluded: owned by the sibling leaf gate-input-sources.

### Forked decisions
Excluded: owned by the sibling leaf forked-decisions.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs through the existing phase and checkpoint tests with temporary workspace state and real blueprint files as the boundary. The #240 case is built from the shipped local-business-website blueprint with a saved index from an older phase list.
- No auth, secrets, browser or outside call is involved.

## Leaf architecture
Owned surfaces: a new script `.claude/workflow/scripts/reconcile-phase.ts`, the progression writer in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`withProgression`, checkpoint arming), the snapshot and dispatch readers in `.claude/hooks/infrastructure/phase-actor.ts` and their refusal messages, the missing-entry-time refusal and the ordinary close path's record selection in `.claude/workflow/scripts/advance-phase.ts` (A,B), the orchestrator's resume guidance under `.claude/workflow/orchestrator/`, and their tests.

Literal interfaces: `bun .claude/workflow/scripts/reconcile-phase.ts` (arguments are the plan's, matching `advance-phase.ts` conventions). It prints what it changed or why it refused.

States and preconditions this leaf changes:
- Resolution uses the effective sequence with selected extensions (`phase-actor.ts:540-545`), not the base blueprint.
- The write goes through `withProgression`, one serialized transition. Live references are remapped in that write, each by its own name: the saved phase tuple, the live checkpoint gate (`CheckpointGateState.phaseIndex`, `hook-state-core.ts:41-52`) and the cohort tracker (`CohortTracker.slotIndex`, recomputed from its phase names, `:267`). Recorded checkpoint outcomes, whose key embeds the old index and entry time (`hook-state-checkpoint.ts:402`), are history and are never rewritten. The plan checks the state schema for any other live reference and maps it by the same rule. (A,B)
- Ordinary close counts only dispatch records opened after the current phase entry, the rule the manifest and gate close paths already apply (`advance-phase.ts:373`, `:451`). Today it counts any completed record of the phase (`:134-152`, `:760`). (A,B)
- Fresh entry for a missing entry time keeps dispatch records, unlike ordinary blueprint entry, which deletes them (`hook-state-checkpoint.ts:828-830`). It is refused while a record for the phase is unfinished.
- Arming uses the existing manual checkpoint arming (`hook-state-checkpoint.ts:217`).

Exclusions: reads never write, and nothing reconciles on read. No nearest-index guessing for a removed or renamed phase. No change to ordinary `enter-blueprint` behavior.

Dependencies: none. The project-init flip in sibling leaf manual-phase-close and this leaf's arming together repair walks parked at project-init. Each leaf's criteria are provable alone.

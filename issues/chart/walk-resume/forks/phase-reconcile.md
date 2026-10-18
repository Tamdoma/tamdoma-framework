# Phase reconcile

## Question
Q1: When framework:update changes the blueprint under a walk in progress, how does the walk find its phase again?
- Reconcile automatically on read by unique phase name (C).
- An explicit reconcile command that refuses removed or ambiguous phases (B).

### Carries
- [phase-zero](phase-zero.md): deleting phase 0 shifts every phase index by one (C).
- A walk with no `phase_entered_at` cannot close any phase: advance-phase refuses on the missing entry time (`advance-phase.ts:715`), and residue acceptances get stamped `entered_at: null` (#240 item 1).

## Findings
Re-grounded at `e5c0d452d`, 2026-10-17 (door Explore, A checked the lines a decision depends on):
- `phase-actor.ts:452-481` parses the persisted index (`:470-472`) and keeps the entry time null unless it is a finite number (`:473-475`). Selection uses the index unchecked (`:707`). `readEffectivePhaseSnapshot` (`:508-528`) needs the name at that index to match. `enter-blueprint --at` refuses ENTRY_PHASE_NOT_DECLARED, emitted at `hook-state-checkpoint.ts:791-793` (C, cites re-located).
- Automatic needs no operator step but needs a rule for a removed or renamed phase (C). Explicit shows each move and refuses what it cannot map (B).

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. An explicit checked reconcile operation the orchestrator runs on resume (B; C's automatic option dropped).
   1. It resolves the saved phase name in the effective sequence including extensions, and fixes the index and every index-bearing reference in one `withProgression` transition. An index-only fix keeps the entry time. A removed or ambiguous name is refused with the old name and the candidates (B).
   2. A missing entry time becomes a fresh entry of the same phase with fresh verification. Old acceptances do not carry over, and no time is backdated (B).
   3. When the current phase is a manual checkpoint phase with no armed gate, it arms that gate, which makes walks parked at project-init approvable after [phase-zero](phase-zero.md) (B R2).
   4. It never goes through ordinary blueprint entry, which deletes blueprint dispatch records (`hook-state-checkpoint.ts:828`) (B).
   5. The refusal that detects a stale tuple names this operation, so the sensor points to its fix (A).
   Rejected: reconcile on every read, because other state carries phase indexes and reads would gain write authority (B).

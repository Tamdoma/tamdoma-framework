# Phase reconcile

## Question
Q1: When framework:update changes the blueprint under a walk in progress, how does the walk find its phase again?
- Reconcile automatically on read by unique phase name (C).
- An explicit reconcile command that refuses removed or ambiguous phases (B).

### Carries
- [phase-zero](../../blueprint-walk/forks/phase-zero.md): deleting phase 0 shifts every phase index by one (C).

## Findings
- `phase-actor.ts:469-475` trusts the persisted index and allows a null entry time, and selection is by index (`:707`). readEffectivePhaseSnapshot needs the name at that index to match, and `enter-blueprint --at` refuses ENTRY_PHASE_NOT_DECLARED (C).
- Automatic needs no operator step but needs a rule for a removed or renamed phase (C). Explicit shows each move and refuses what it cannot map (B).
- Settled without a round, see INTAKE Agent findings: one accepted-current evaluation shared by admission and completion (B,C), declared path inputs normalized at the boundary (A,B,C), current findings replaced per gate run with history kept (B,C).

# Brief: phase-aware-acceptance

## What

Make the shared residue disposition check judge an acceptance's entry time only against problems of the current entry's slot. After `advance-phase.ts` closes a phase on an operator "good enough", that phase's accepted checker problem no longer blocks Skill dispatch, completion, effort reconciliation or the active report in the next phase. Re-entry of the accepted phase, changed artifacts or bindings, and unaccepted problems still block as today.

## Why

`readResidueFreshness` carries only the active entry time and `residueDisposition` voids any acceptance stamped with a different one, without asking which phase it belongs to. Close judges with the closing entry and admits; one step later the Skill rule judges with the new entry and voids, so every Skill dispatch in the next phase is refused with advice ("Re-run its skill") that cannot clear it (Tamdoma/tamdoma-framework#339).

## Done-criteria

1. A checker problem of phase A, accepted through `record-residue-acceptance.ts` at A's entry, followed by a successful `advance-phase.ts --from A` into phase B, no longer blocks the verification-gate Skill rule for an unrelated skill in B; before the change the same sequence is refused naming the problem.
2. With the walk back in phase A at a new entry time, the same acceptance is void and the problem blocks again.
3. An unaccepted checker problem of phase A still blocks Skill dispatch in phase B.
4. In phase B, an accepted phase-A problem whose recorded bindings no longer match still blocks.
5. In a cohort slot of siblings A1 and A2 sharing one entry, an acceptance on an A2 problem at that entry admits while the snapshot names A1, and after the slot is re-entered at a new entry the A2 acceptance is void.
6. When the current slot cannot be derived (phase resolution not resolved, no current phase index, or the indexed phase name differs from the snapshot phase), an acceptance stamped with a different entry time is void for every problem, as today.
7. In phase B, `record-residue-acceptance.ts --print-report` no longer lists the accepted phase-A problem.

# Brief: phase-close-obligations

## What
A phase closes against its current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision, instead of its full dispatch history. Attempt history and cost stay as evidence and never force a proven unit to rerun. Retries supply only missing or unproven units. Context-delivery, Skill failure, HALT and effort vetoes keep their real scope. The gate-envelope rule (`advance-phase.ts:347-388`) moves to the active scope, so a failed gate covering the selected design reruns against the narrowed scope and never passes by dropping excluded repairs. Attempt records are preserved before hot-registry cleanup. Close reads unit-outcome-evaluator's disposition for every unit, and the output-file presence rule (`advance-phase.ts:183-205`) is removed (A,B).

It consumes unit-outcome-evaluator's per-unit disposition (each unit's complete outcome) and selection-active-set's active set (the scope obligations and gate envelopes are computed over). It reads residue-triage's scope-aware disposition function (the terminal disposition of each problem: open, operator-accepted or fixed), without changing it (A,B). It reads excluded-worker-stop's confirmed-termination record as the live-worker barrier (A,B).

## Why
GitHub Tamdoma/tamdoma-framework#125 (progression should close on checked results, not dispatch run history) and #159 (a partial batch failure never closes because retry rounds skip written units). Killed or abandoned runs and excluded designs keep a phase open forever.

## Done-criteria
1. A batch phase where round 1 completes units 1-4 and fails unit 5, and round 2 completes unit 5, closes. Round 2's dispatch contained only unit 5.
2. A killed dispatch record whose units are all proven complete by later outcomes, and whose termination is confirmed in excluded-worker-stop's termination record, does not block close (A,B). The same record without confirmed termination blocks close (A,B). A unit with no complete outcome blocks close and names the unit.
3. A residue list naming only unit 5 does not prove units 1-4. Each needs its own complete outcome.
4. A HALT or effort veto raised for one unit blocks that unit's obligation and close. A context-delivery or Skill failure for the dispatch blocks every unit in that dispatch.
5. With three designs and a selection of design B, a failed gate envelope that covered A, B and C reruns against B only. Close passes only on the rerun's result for B, never by dropping A and C's repairs.
6. Attempt records (dispatch id, units, cost) survive hot-registry cleanup and remain readable after close.
7. Checkpoint approval, entry freshness and the cohort barrier still refuse close as before.
8. A unit whose output file exists but whose evaluator disposition is not complete blocks close and is named (A,B). This fails at HEAD, where `manifestMissingUnits` counts the file as done.
9. Spine (A,B): this leaf adds the close stage to the outcome spine in `bun run hooks:selftest`, run real on the evaluator's and residue-triage's real outputs, and deletes its stand-in.

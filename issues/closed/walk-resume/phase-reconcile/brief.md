# Brief: phase-reconcile

## What
A checked reconcile operation realigns a walk's saved phase with the current blueprint after framework:update. It finds the saved phase by name in the effective sequence, fixes every stored phase index in one write, keeps a valid entry time, gives a walk with no entry time a fresh entry of the same phase, and arms a missing manual checkpoint gate. Refusals caused by a stale phase tuple name it.

## Why
A walk resumed after an update keeps its old index while the phase moved (32 to 36 in #240), and has no entry time, so no phase closes, `enter-blueprint --at` is refused, and hand edits are refused by the tuple guard (#240 item 1).

## Done-criteria
1. A walk whose saved phase sits at a different index in the updated blueprint, as in #240, is realigned by the operation to the same phase at its new index with its entry time kept. When that phase's work is completed and verified with no other blocker, its usual close path then closes it. (A,B)
2. After the operation the walk's saved phase, its live checkpoint gate and its parallel cohort tracker each point at their own phase or cohort in the updated blueprint, and recorded checkpoint outcomes are kept as written. (A,B)
3. A saved phase name the effective sequence, extensions included, lacks or holds twice is refused with the saved name and the candidate phases, and nothing is written.
4. A walk with no saved entry time gets a fresh entry of the same phase. A dispatch completed, a gate run or an acceptance recorded before that entry does not count toward closing the phase, and the phase closes after its work is done and verified again. (A,B)
5. When the current phase is a manual checkpoint phase with no armed gate, the operation arms it, and the operator's approval then advances the walk.
6. The walk's dispatch records survive the operation.
7. A dispatch or close refused because the saved index names another phase, or because the entry time is missing, names the operation in its message.
8. Running the operation on a consistent walk changes nothing.

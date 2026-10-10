# Brief: excluded-worker-stop

## What
When the operator selects a design, the selection records retirement of the excluded designs' obligations and blocks new dispatches for them. Each excluded worker still running is stopped by its recorded task identity, and termination is confirmed before close or any colliding write. Mixed batches are stopped, their proven selected units kept and the rest retried. New HALT and verification signals carry dispatch and unit origin. Only excluded-only signals retire, and unknown-origin signals keep blocking. Every signal writer and effort reconciliation checks retirement inside its state mutation under the progression boundary. Retirement is never recorded as accepted residue or a pass.

It consumes selection-active-set's selection record (which designs are excluded) and active set, and unit-outcome-evaluator's per-unit disposition, which decides the proven selected units a stopped mixed batch keeps (A,B). It produces the confirmed-termination record that phase-close-obligations reads as its live-worker barrier (A,B).

## Why
GitHub Tamdoma/tamdoma-framework#124: after a variant is chosen, abandoned variants and their still-running workers block the mockups phase from closing, and a running excluded worker keeps its output window open.

## Done-criteria
1. After selecting design B from A, B and C, a new dispatch for A is refused with a message naming the retirement.
2. A forked worker building C, still running at selection, is stopped by its recorded task id through the framework's recorded-task lookup. Termination is confirmed, and no file under its output window changes after the confirmation. Shown with a real disposable forked worker writing on a timer to a scratch folder, including a Bash call in flight at stop time (A,B).
3. Close and any write colliding with an excluded worker's output stay refused until its termination is confirmed.
4. A mixed batch holding units for B and C is stopped. B's units with a complete evaluator disposition at the current revision are kept, and B's other units are retried alone (A,B).
5. A pending HALT whose origin is only C retires. A HALT from B, from shared work, or with no recorded origin keeps blocking.
6. A signal written concurrently with the selection is checked against retirement inside the same state mutation and ends retired or blocking, never lost.
7. Retired obligations appear as retired in state, never as accepted or passed.
8. Spine (A,B): this leaf adds the retirement and termination stage to the outcome spine in `bun run hooks:selftest`, replaying the recorded harness termination, and deletes its stand-in.

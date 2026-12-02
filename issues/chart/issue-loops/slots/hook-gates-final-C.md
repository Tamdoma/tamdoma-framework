# hook-gates final-shape check, slot C

Decisions 4 and 5 (`log-collision` deleted, source-text cases deleted): hold. Decisions 1 to 3 each leave a guess. Three defects.

## D1. Orphan retirement names no time rule (decision 3)

`runCoversFinding` (`residue-triage.ts:687-694`) refuses when `run.entered_at` is set and `recordedAt === null || recordedAt < run.entered_at`. The second half is the #957 case itself: the old complaints were recorded before the rerun's entry. So passing the problem's own recorded time instead of `null` at `hook-state-tracking.ts:2457` still returns false whenever `entered_at` is set. The decision says "also when no pending record exists" but not which clause gives way.

Fix the decision text: for a checker problem with no pending record, the entry-window clause does not apply. Retirement needs only same skill, gate and phase, a current completed run (`gateRunCurrent`), the unit-scope clause, and the id absent from `producedKeys` (`:2452`). The pending-finding path at `:2473` keeps the clause unchanged.

## D2. "Not stored" voids every existing acceptance (decision 1)

An acceptance is current only if `acceptance.bindings_sha` equals the hash of the stored `problem.bindings` (`residue-triage.ts:639-641`). Consumer state files already hold `bindings.manifest` (the four #957 problems do). If the leaf strips that field from stored problems, or hashes bindings without it, every existing acceptance in every consumer turns void on the first read after the update. That is the #957 block, shipped to all projects.

Fix the decision text: stop writing the binding (`verification-gates.ts:196`, `:233`) and delete `manifestCurrent` (`residue-triage.ts:576-584`, `:599`). Stored `bindings.manifest` on existing problems is left in place and ignored. The `bindings_sha` hash stays over the stored object as is.

## D3. A void answer must also leave the pending finding (decision 2)

`record-residue-acceptance.ts:185-187` pushes `recorded` and then deletes the matching `pending_verification_gates` key. If the answer is moved out of `recorded` because its disposition stays void, the delete must not run, or the finding drops out of the first block list (`verification-gate-failure.ts:53-58`) while the complaint still blocks through the second (`:83-88`), with a different message. The decision should say: a void answer changes no state and is listed under `refused` with the voiding binding as its reason. `refused` already exists in the output (`:182`, `:195`).

## Note for the 2a leaf, not a defect

`grep -rl log-collision .claude` also finds two fixture capture scripts (`hooks/tests/fixtures/composition-spine/scripts/capture.ts`, `finished-site-review/scripts/capture.ts`) beyond the four named consumers. The guard's replay hint is the only reader I saw of `retired_completion_notices` at `pretool-skill.ts:440-446`. The plan should check whether that state still has a reader after the delete.

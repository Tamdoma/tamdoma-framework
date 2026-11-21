# Brief: finished-walk-orphan-entry

## What

Change `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`enterBlueprintChecked`), `.claude/hooks/infrastructure/walk-receipt.ts` (`buildWalkReceipt`) and `.claude/hooks/scripts/recheck-completion.ts` (`eligibility` and the deferred route before it) so that:

- `enterBlueprintChecked` does not refuse on an unfinished record whose handoff names the leaving blueprint when the leaving walk's saved `phase` is `completed` (the test `buildWalkReceipt` uses for `finished`); such a record goes into the walk receipt without `completed_at` and is deleted with the walk's other records; every other unfinished blueprint record still refuses as today (A,B,D);
- recheck on a record that did not pass, in a workspace whose saved `phase` is `completed`, refuses with a reason saying the walk completed and left that phase, for inline and deferred records; every other refusal text stays as on main (A,B,D);
- entry leaves no `deferred_progressions` entry naming a record it deleted (D B3).

Observable outcome: `enter-blueprint.ts <other blueprint>` succeeds in a workspace whose previous walk completed while an earlier attempt of its last phase stayed unclaimed, with no hand edit of `.hook-state.json`.

## Why

On Sun Aesthetic Clinic a forked `dev-cf-pages-deploy` attempt of `network-deploy` stayed unclaimed after a late handback; a later attempt passed and the walk completed. Two weeks later `enter-blueprint` refused "Unfinished blueprint-mode records remain open" and `recheck-completion` refused "completion already passed", so no supported script retired the record. Every mid-walk advance already deletes the leaving blueprint's departed-phase records finished or not (`deleteBlueprintPhaseRecords`); the final advance to `completed` skips that sweep to keep records for the receipt, which is how this orphan survived. `stop-excluded-worker.ts --session-ended` retires an unfinished record only while the session's task directory and stillness evidence remain, which the seed's two-week gap does not establish.

## Done-criteria

1. #765 Expected behavior: with a completed walk of the leaving blueprint holding an unfinished, unclaimed record of its last phase and a later passed record of the same phase, `enter-blueprint.ts <other blueprint>` succeeds and both records are gone from hook state afterwards. Proof: own hook test at the `phase-advance-decisions.test.ts` entry boundary.
2. Entry still refuses "Unfinished blueprint-mode records remain open" for an unfinished record while the leaving walk is not `completed` (the existing current-slot refusal case stays green), and for an unfinished record whose handoff names a different blueprint (door's, B F5). Proof: own hook test plus the existing entry refusal case.
3. A completed walk whose blueprint gained a phase after completion, holding an unfinished record, still enters (door's, D K4). Proof: own hook test.
4. Run against the starting state of criterion 1 before entry: `recheck-completion.ts` on the unfinished record refuses with a reason naming that the walk completed and left its phase, both for an inline record and for one carrying a deferral; on the passed record it still refuses "completion already passed" (door's, B [C]2, D B2). Proof: own hook test.
5. The saved walk receipt of criterion 1 holds both records: the unfinished one without `completed_at`, the passed one with its stamp; the receipt type marks `completed_at` optional and `bun run hooks:typecheck` passes (door's, B F6, D B1). Proof: own hook test reading the saved receipt, and the typecheck in `checks`.
6. After criterion 1's entry, `deferred_progressions` holds no entry naming a deleted record (door's, D B3). Proof: own hook test.

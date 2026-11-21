# Left-walk entry (#765)

## Question

1. How does an unfinished record of a finished walk stop blocking `enter-blueprint`? 1a `enterBlueprintChecked` skips an unfinished record of the leaving blueprint whose phase is history of that walk; it goes into the receipt unstamped and is deleted; recheck `eligibility` names the left phase truthfully. 1b keep the guard and point the refusal at `stop-excluded-worker.ts --force --session-ended`.
2. Does this chart also fix the producer (a late handback never completing a `shell-running` suspension)? 2a no, Off route. 2b yes.

### Carries

Signposts Taken 4a, 5a, 6a. Lock decision-792 (supersession needs the old record's `completed_at`; does not apply here).

## Findings

- Merged notes ../slots/forks-merged.md; rebuttals ../slots/forks-rebuttal-B.md, forks-rebuttal-D.md.
- better-than-training, main 4e5832fe2c, 2026-11-20: every non-final advance runs `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts`), deleting departed-phase records finished or not; `checkedProgression` (`posttool-core.ts`) skips it when `advancement.to === 'completed'` to keep records for the walk receipt (A verified). So the stuck state exists after a completed walk (D F9); B F5: another blueprint's unfinished record also survives the sweep and still refuses, so the skip must check blueprint identity as the sweep does.
- `eligibility` (`.claude/hooks/scripts/recheck-completion.ts`) returns "completion already passed" for `phaseNow !== phase`, false text for an unfinished record (A,B,D). Recheck re-judges the frozen stop snapshot and never resolves a `shell-running` suspension (D F7, lookup), so a record-only recheck close (A's withdrawn option) cannot work.
- `closeEndedSession` (`stop-excluded-worker.ts`) throws `STOP_EXCLUDED_TASK_DIR_MISSING` once the session temp dir is gone; the seed hit the refusal two weeks later (D P3). `closeSessionEndedAttempt` writes a hard-break problem with no acceptance path (D P4).
- `buildWalkReceipt` (`walk-receipt.ts`) casts `completed_at as number`; `JSON.stringify` omits undefined, so the receipt shows the record unstamped (B F4); its in-repo reader `latestCompletedPhaseDispatch` skips unfinished records (D R5).
- B F3 / D P5: a later pass cannot prove the old worker stopped; the same exposure exists at every mid-walk advance.

## Taken

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:

- 1a, narrowed by B F5: skip only records whose handoff names the leaving blueprint (same identity check as `deleteBlueprintPhaseRecords`) and whose phase is history of that walk; every other unfinished blueprint record still refuses. Reason: makes the final advance match every mid-walk advance; `residue-triage.md` already says a completed walk leaves every walk phase quiet; one filter (signpost 4a, removing over adding). Rejected 1b: its recovery refuses in the seed's own case and writes an unacceptable hard break into the next walk. Rejected: auto-advance refusing on unfinished siblings (forces reruns), deleting at the final advance (loses receipt evidence), an age clause (a guess), a record-only recheck close (cannot resolve `shell-running`). Standing dissent: B (a later success cannot prove the old worker stopped; F3).
- 2a. Reason: the walk unsticks without it; the producer needs the consumer's `.hook-state.json` backup to read `suspended_stop.conditions`. Recorded under Off route.
- Binding avoidance mechanisms: refusal stays for an unfinished record in the leaving walk's current slot and for another blueprint's record; the receipt lists the skipped record without `completed_at` and its readers skip it; recheck on a left-phase unfinished record prints a reason naming the left phase, and passed-record cases keep "completion already passed". Cost accepted: a worker still writing when the next blueprint is entered is not caught, as at every mid-walk advance today.

Correction, A's, 2026-11-20, after the final-shape check (../slots/final-check-B.md [C]2, ../slots/final-check-D.md K4): the skip no longer uses `phaseIsHistory`, which ignores slot order (B) and goes false when the finished blueprint stops resolving after an update (D K4). `enterBlueprintChecked` skips an unfinished record only when its handoff names the leaving blueprint and the leaving walk's saved `phase` is `completed` (the test `buildWalkReceipt` uses for `finished`); every mid-walk entry refuses on any unfinished blueprint record as today, which is right because departed-phase records were already swept. Recheck's diagnostic: an unfinished record whose walk has left its phase (completed walk) gets a reason naming that, for inline and deferred records (B: deferred records reach `replayDeferred` before `eligibility`), and a member of the current parallel slot is never told its phase was left (slot membership, B).

Correction, A's, 2026-11-20, after leaf review (../slots/leaf-review-B.md F6, F7, ../slots/leaf-review-D.md B1 to B3): the recheck reason change keys only on the workspace's saved `phase: completed` (any record that did not pass gets the completed-walk reason); mid-walk refusal texts, including a current parallel-slot sibling, stay as on main. The receipt has no in-repo file reader, so "its readers skip it" is replaced by: the saved receipt holds the unfinished entry without `completed_at` and the type marks it optional. Entry also removes `deferred_progressions` entries naming records it deletes.

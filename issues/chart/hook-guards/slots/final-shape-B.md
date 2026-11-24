# Final-shape check, hook-guards, slot B, 2026-11-22

Checked: forks/approval-record.md and forks/effort-evidence.md, sections "Question", "Findings" pitfalls, "Taken". `H` = `.claude/hooks`. No pick is re-argued. Five defects in how the decisions are written, one leftover.

## approval-record.md

- X1 The deliverable guard cannot live inside `resolveGateTransition`.
  - Evidence: `H/infrastructure/hook-state-checkpoint.ts` `resolveGateTransition` runs its whole body inside `withProgression`, which is `mutateHookStateStrict`. The check being moved (`userprompt-controls.ts` `deliverableRefusal`) calls `deliverable-verification.ts` `recordDeliverableOutcome`, which calls `mutateHookStateStrict` again. `hook-state-core.ts` `mutateHookStateStrict` takes the lock, reads disk, runs the callback and persists its own copy.
  - Consequence: the inner call either fails on the lock or its write is overwritten when the outer call persists. Verification would also read files while the state lock is held.
  - Fix: the one home is `approveCheckpoint` and `skipCheckpoint`, before the locked transition. Every caller still passes it, because all of them enter through `resolveCheckpointGate`. The phase and `approval_skill` guards read state only and can sit inside the transition.
- X2 "The named phase is the open gate" as a guard every caller passes refuses a SKIP that is valid today.
  - Evidence: `handleCheckpointOverride` names no phase and, with no persisted gate, targets `unrunCheckpointSkipTarget` (a `checkpoint: true` phase whose skill never ran). `H/tests/checkpoint-skip.test.ts` and `checkpoint-approval-skill.test.ts` assert that path.
  - Consequence: 3a says SKIP stays, and 2a as written breaks it.
  - Fix: the name check applies when the caller names a phase (the approve script, `approveSatelliteGate`). SKIP keeps the transition's own derivation.
- X3 `--words` is an agent-typed copy of text the stamp can hold, so the audit pitfall is not removed.
  - Evidence: the `UserPromptSubmit` payload carries `prompt` (`userprompt-controls.ts` `main`). The record as written stores whatever the agent passes, checked only for non-blank.
  - Consequence: the recorded words can differ from what the operator typed. Operator text with an apostrophe or `$(...)` also has to survive a shell command line.
  - Fix: the hook stores the prompt text with the stamp and the script copies it from there. `--words` is then not needed.
  - Related: `prompt_id` is documented as a common field but no `UserPromptSubmit` payload is committed. The stamp should carry its own key so the record does not depend on that field.

## effort-evidence.md

- X4 Reconcile clears the failure but nothing runs the completion that was skipped.
  - Evidence: `H/posttool/skill-completion.ts` calls `putDeferredProgression` only when `effort.status === 'unverified'`. For a mismatch, `effortEligible` is false, `evaluateSkillCompletion` is never called and the verdict is `EFFORT_UNVERIFIED`. `effort-evidence-reconcile.ts` applies a deferred progression or a pending inline completion, and a mismatch has neither.
  - Consequence: after 3a clears a false record, the dispatch's log check, gates and phase progression have still not run. The phase needs a rerun or a manual `recheck-completion.ts` replay, so the seed's second ask is not met as written.
  - Fix: a mismatch stores the same deferred progression as `unverified` (one condition widened). The dispatch then becomes a reconcile target through the existing selection, and 3a needs no new target class.
- X5 "The mismatched run still cannot close its phase" has no phase in direct mode.
  - Evidence: the seed's dispatch had `mode: direct` and no `phase` (Buffalo handoff `a616f23a-…`). The failure's phase is the literal `direct-mode`. The `effort-veto` hard break is read only by `.claude/workflow/scripts/advance-phase.ts`.
  - Consequence: in a direct-mode or mini-blueprint walk, a true mismatch after 2a stops nothing. Only the blocked completion notice remains. The pitfall "a real mismatch hidden" is open for the walk type the seed came from.
  - This is not a reason to keep the branch. The decision should record it as accepted, or name mini-blueprint-path's normal-machinery route as what gives those walks a phase.
- X6 Leftover under 1a: the stored `effort_level` on the held stop and on `suspended_stop` (`hook-state-core.ts`, written in `subagentstop-skill.ts`) loses its only readers (`posttool-skill.ts` early stop, `recheck-completion.ts`). It should go in the same change, or a stored copy with no reader stays.

## No defect

- Locks: approval is still required at every gate, no fixed word decides, and Buffalo is untouched.
- 3a (approval): `stopped`, `RESUME` and SKIP keep every current reader.
- TaskStop keeps `completeDispatch`. The launch guard is unchanged.
- Old evidence records that still carry `hook_effort_level` parse, because `readEvidenceRecords` casts and does not validate.
- With `hookEffortLevel` gone, record `8e7cf6e0-…` reads `verified` (172 of 172 on model, effort and host version), so the seed's first failure is removed.

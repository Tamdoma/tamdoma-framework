# Compact Boundary Resume

## Scope

Read this when the operator asks to compact the conversation or context during a blueprint-governed workspace run.

## Trigger Conditions

The compact-boundary warning is advisory and literal. It fires for compact-class operator language when the active workspace is not already parked in `workflow_state: awaiting_operator_resume` with a fresh `resume-state.md`.

## Park Before Compact

1. Identify the next phase handoff that should be cheap to dispatch after resume.
2. Select the park shape explicitly: use `armed_gate` for an unrun handoff and require `user_confirmation.proceed: false`; use `empty` when nothing is queued, with no handoff candidate and no path or digest. Do not infer the shape.
3. Invoke `admin-create-resume-state` with the active workspace, `parked_handoff_role`, and the parked handoff path for `armed_gate`.
4. Confirm workspace state has:
   - `workflow_state: awaiting_operator_resume`
   - `resume_state_path: .spec/workspaces/<workspace>/orchestrator/resume-state.md`
5. Compact only after the skill logs success.

## Resume After Compact

1. Run the startup resume gate.
2. If workspace state is `awaiting_operator_resume`, read `resume-state.md` before reconstructing phase intent from the conversation summary.
3. Keep `selected_extension_ids` and `extension_selection_log` from the freshly-read workspace runtime `state.md`; do not derive them from `resume-state.md`.
<<<<<<< HEAD
4. For `armed_gate`, verify the parked handoff path, digest, timestamp, and role condition: `armed_gate` still has `user_confirmation.proceed: false`. For `empty`, verify artifact freshness and the dispatch cue only.
5. Re-ground every `judgment` decision whose `touches_boundary` is `true` or absent against the current framework. Report the decision, the framework path consulted, and a `confirmed` or `rejected` verdict before asking the operator to choose. A `rejected` verdict halts dependent dispatch; do not request authorization until the recovered next action is repaired or the operator explicitly decides it. For pre-`1.2.0` artifacts that carry no decision register, re-ground the `next_phase_dispatch_cue` and the `open_items_register` entries about to be acted on; exclude `operator_authorizations_carried_forward` and `last_green_verdicts` at every version.
=======
4. For `armed_gate` and `reentry_reference`, verify the parked handoff path, digest, timestamp, and role condition: `armed_gate` still has `user_confirmation.proceed: false`; `reentry_reference` still has a finalized ledger record. For `empty`, verify artifact freshness and the dispatch cue only.
5. Re-ground every `judgment` decision whose `touches_boundary` is `true` or absent against the current framework. Report the decision, the framework path consulted, and a `confirmed` or `rejected` verdict before asking the operator to choose. A `rejected` verdict halts dependent dispatch; do not request authorization until the recovered next action is repaired or the operator explicitly decides it. For pre-`1.2.0` artifacts that carry no decision register, re-ground the `next_phase_dispatch_cue` and the `open_items_register` entries about to be acted on; exclude `operator_authorizations_carried_forward` and `last_green_verdicts` at every version. Re-grounding reads the live `resume-state.md` only; the archive is never consulted at resume.
>>>>>>> 802cbbbb3 (feat(resume-state-retention): digest-pinned archive sidecar for retired registers)
6. Present the recorded dispatch cue to the operator.
7. Dispatch only after explicit operator authorization in the new session.

## Refresh Stale Resume State

When `workflow_state: awaiting_operator_resume` is set but `resume-state.md` is stale or unreadable, the dispatch gate on the Skill lane blocks normal phase dispatch. The only exception is a fresh invocation of `admin-create-resume-state`; use it to replace the stale artifact, preserve the role condition, and leave `workflow_state: awaiting_operator_resume` until the refreshed artifact passes the resume gate.

## Phase Contracts Annotation

The `resume-state-park-and-dispatch` blocking row is maintained by `meta-create-blueprint` and `meta-update-skill-subroutines` when blueprint templates or skill-subroutine contracts change.

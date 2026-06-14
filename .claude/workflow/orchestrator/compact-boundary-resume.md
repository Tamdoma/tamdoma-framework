# Compact Boundary Resume

## Scope

Read this when the operator asks to compact the conversation or context during a blueprint-governed workspace run.

## Trigger Conditions

The compact-boundary warning is advisory and literal. It fires for compact-class operator language when the active workspace is not already parked in `workflow_state: awaiting_operator_resume` with a fresh `resume-state.md`.

## Park Before Compact

1. Identify the next phase handoff that should be cheap to dispatch after resume.
2. Ensure the parked handoff has `user_confirmation.proceed: false`.
3. Invoke `admin-create-resume-state` with the active workspace and parked handoff path.
4. Confirm workspace state now has:
   - `workflow_state: awaiting_operator_resume`
   - `resume_state_path: .spec/workspaces/<workspace>/orchestrator/resume-state.md`
5. Compact only after the skill logs success.

## Resume After Compact

1. Run the startup resume gate.
2. If workspace state is `awaiting_operator_resume`, read `resume-state.md` before reconstructing phase intent from the conversation summary.
3. Keep `selected_extension_ids` and `extension_selection_log` from the freshly-read workspace runtime `state.md`; do not derive them from `resume-state.md`.
4. Verify the parked handoff path, digest, timestamp, and `user_confirmation.proceed: false`.
5. Present the recorded dispatch cue to the operator.
6. Dispatch only after explicit operator authorization in the new session.

## Refresh Stale Resume State

When `workflow_state: awaiting_operator_resume` is set but `resume-state.md` is stale or unreadable, the Task dispatch gate blocks normal phase dispatch through the canonical spawn lane (`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`). The only exception is a fresh invocation of `admin-create-resume-state`; use it to replace the stale artifact, keep the parked handoff at `user_confirmation.proceed: false`, and leave `workflow_state: awaiting_operator_resume` until the refreshed artifact passes the resume gate.

## Phase Contracts Annotation

The `resume-state-park-and-dispatch` blocking row is maintained by `meta-create-blueprint` and `meta-update-skill-subroutines` when blueprint templates or skill-subroutine contracts change.

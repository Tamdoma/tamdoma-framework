# Blueprint Call Runbook

## Scope

Read this when the current blueprint phase carries `invokes_blueprint:`.

Blueprint calls are one-level excursions from a caller blueprint into a package-qualified callee blueprint. The caller pauses on a manual-shaped call phase, the orchestrator activates the callee workspace, drives the callee to completion, then restores the caller and advances to the next caller phase. This is an orchestrator discipline, not a hook-enforced runtime mode.

A callee whose package equals the caller's package is not a call. Caller and callee share one workspace package and one orchestrator state set, so activating the callee resets the caller's tuple and deletes its dispatch records and checkpoint gate. That target runs as its own walk after the caller completes. The blueprint call-reference check refuses a `invokes_blueprint` target in the caller's own package, for blueprint phases and for extension-inserted call phases.

## Non-Goals

- No call stack or nested calls.
- No hook-owned advancement or enforcement decision path reads `invokes_blueprint`.
- No `workflow_state` value is added for excursions.
- No workspace runtime state field stores the call frame.
- No new skill, phase kind, gate class, or mode.

## Frame Shape

The root activation sentinel `/.spec/orchestrator/state.md` owns one nullable `blueprint_call:` frame. When non-null, it records:

```yaml
blueprint_call:
  caller_workspace: website
  caller_blueprint: local-business-website
  caller_phase: seo-audit-call
  caller_phase_index: 28
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-06-11T00:00:00.000Z"
  call_context:
    reason: post-deployment technical SEO audit
```

When opening a frame, rewrite the same root sentinel operation with `_schema_version: "1.1.0"` and the complete `blueprint_call:` object. A `1.0.0` sentinel with a frame is still in compatibility mode, so the stamp is part of the write contract.

## Drive Rule

1. Resolve the current phase from the caller workspace runtime state and confirm it has `skill: manual` plus `invokes_blueprint: <package>/<blueprint>`.
2. Present the preceding offer/checkpoint when present. If the operator declines, mark the call phases skipped in Recent Actions, record them in `skipped_phases` on the next caller handoff, and continue the caller without opening a frame. The operator's decline answer on the caller's own call gate is `CHECKPOINT OVERRIDE: SKIP`.
3. Resolve the callee target to `/.claude/workspaces/<package>/blueprints/<blueprint>.md`. If it does not resolve, halt before writing any frame.
4. Write the root sentinel frame and stamp `_schema_version: "1.1.0"` in the same operation.
5. Activate the callee workspace with `/admin-activate-workspace <package>/<blueprint>`.
6. Immediately re-read `/.spec/orchestrator/state.md` and verify the frame still matches the caller and callee fields. If it was dropped or changed, halt and repair before spawning anything.
7. Drive the callee blueprint normally through its own checkpoints and verification. The callee's final-phase completion commits its declared step outputs synchronously at completion; that step commit must finish before restoring the caller.
8. Restore the caller workspace and caller phase after the callee final-phase step commit finishes. Record an excursion summary for the caller return checkpoint, then clear `blueprint_call: null`. The caller's armed checkpoint is answered by the operator's approval after the return, which advances the caller to its next phase; `CHECKPOINT OVERRIDE: SKIP` records the call skipped and advances the same way.

## Abort Rule

If the operator abandons the excursion, restore the caller workspace and caller phase, record the callee's current state as aborted/deferred in the caller summary, and clear `blueprint_call: null`. Leave the callee workspace parked where it stopped. When the caller resumes past the call phase or other bypassed phases, record them in `skipped_phases` on the resuming handoff. The caller's armed call gate stays unanswered by the abort, so the operator answers it with `CHECKPOINT OVERRIDE: SKIP`, which resolves the gate `skipped`. The same operator answer applies on the fresh-run path and the parked-run path; only the parked path's reconcile scope differs.

## Related Runbooks

- [mini-blueprint-plan.md](./mini-blueprint-plan.md) covers one-execution inline phase plans; blueprint calls instead switch to an existing durable blueprint.
- [workspace-activation.md](./workspace-activation.md) owns root sentinel `workspace:` semantics.
- Extension-system behavior is out of scope for this runbook; do not create extension coupling while driving a blueprint call.

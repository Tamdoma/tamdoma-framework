# State And Modes

## Modes

- **Blueprint mode:** `/.spec/config.md` determines the mode, and workspace runtime `state.md` determines the active phase and the next valid skill
- **Direct mode:** the user or agent invokes a skill explicitly

## Source Of Truth

`/.spec/config.md` is the authoritative source for `mode`.

`/.spec/orchestrator/state.md` is the root activation sentinel. It records root-scoped activation fields such as `workspace:` and must not carry `mode:`.

`/.spec/workspaces/<name>/orchestrator/state.md` is workspace runtime state. It keeps a derived `mode:` cache so hooks can evaluate Blueprint execution through `specPath('orchestrator', 'state.md')` without reading the root sentinel as a mode source.

`workflow_state:` is separate from `mode:`. It tracks state-machine posture such as `ready`, `phase_active`, and `awaiting_operator_resume`. When the workspace is parked for a context boundary, `resume_state_path:` points at `/.spec/workspaces/<name>/orchestrator/resume-state.md`; `mode:` remains `blueprint`.

`selected_extension_ids:` and `extension_selection_log:` are optional workspace runtime fields for extension selection. Absent or empty selected ids mean no extensions are selected; the log records pre-attach add/remove selection changes. The extension [attach-point boundary predicate](./extension-composition.md#attach-point-boundary-predicate) decides when those selections can affect the composed walk. Session startup and resume re-read both fields from `/.spec/workspaces/<name>/orchestrator/state.md` through `specPath('orchestrator', 'state.md')`; conversation summaries and `resume-state.md` never become their source of truth.

## Phase Completion State

A skill phase is only treated as complete after:
- its execution log is registered
- deterministic deliverable verification passes
- shared outputs promote when required

Checkpoint phases then wait on `checkpoint_gate`. Non-checkpoint phases auto-advance, except `parallelizable` and `repairs_with` phases, which close through `bun .claude/workflow/scripts/advance-phase.ts --from <phase>`.

## Explicit Verification Phases

Deeper verification is represented in the blueprint itself through `test-verify` phases. Those phases behave like ordinary skill phases and show up directly in workflow state.

## Gate Summary

The orchestrator uses:
- `checkpoint_gate`
- `pending_halt`
- `parallel_override`
- `pending_log_read`

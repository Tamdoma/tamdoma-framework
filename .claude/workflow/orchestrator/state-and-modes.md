# State And Modes

## Modes

- **Blueprint mode:** state.md determines the active phase and the next valid skill
- **Direct mode:** the user or agent invokes a skill explicitly

## Phase Completion State

A skill phase is only treated as complete after:
- its execution log is registered
- deterministic deliverable verification passes
- shared outputs promote when required

Checkpoint phases then wait on `checkpoint_gate`. Non-checkpoint phases auto-advance.

## Explicit Verification Phases

Deeper verification is represented in the blueprint itself through `test-verify` phases. Those phases behave like ordinary skill phases and show up directly in workflow state.

## Gate Summary

The orchestrator currently uses:
- `spawn_gate`
- `checkpoint_gate`
- `pending_halt`
- `parallel_override`
- `pending_log_read`

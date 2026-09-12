# Workspace Resume State Quick Reference

## Decision Tree

```text
Operator asks to compact
  |
  v
Is a workspace active?
  |-- no  -> HALT: MISSING_WORKSPACE
  |
  v
Is there a next-phase handoff candidate?
  |-- no  -> parked_handoff_role: empty
  |
  v
Is parked_handoff_role armed_gate, reentry_reference, or empty?
  |-- armed_gate       -> require user_confirmation.proceed: false
  |-- reentry_reference -> require a finalized ledger record and no explicit proceed: false
  |-- empty            -> require next_phase_handoff_path absent
  |-- none of these    -> HALT: INVALID_HANDOFF
  |
  v
Replace resume-state.md and set workflow_state: awaiting_operator_resume
```

## Artifact Path

`/.spec/workspaces/<workspace>/orchestrator/resume-state.md`

## Required Evidence

- workspace state timestamp or hash
- last green verification verdicts
- parked next-phase handoff path and digest (`armed_gate` and `reentry_reference` only)
- explicit `parked_handoff_role`: `armed_gate`, `reentry_reference`, or `empty`
- dispatch cue for the next session
- carried-forward operator authorizations
- open items register

## Non-Goals

- Do not dispatch the next phase.
- Do not embed handoff JSON in `resume-state.md`.
- Do not add a new `mode` value.
- Do not keep multiple resume-state siblings.

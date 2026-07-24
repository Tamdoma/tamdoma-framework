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
  |-- no  -> HALT: MISSING_NEXT_HANDOFF_CANDIDATE
  |
  v
Is parked_handoff_role armed_gate or reentry_reference?
  |-- armed_gate       -> require user_confirmation.proceed: false
  |-- reentry_reference -> require a finalized ledger record and no explicit proceed: false
  |-- neither          -> HALT: INVALID_HANDOFF
  |
  v
Replace resume-state.md and set workflow_state: awaiting_operator_resume
```

## Artifact Path

`/.spec/workspaces/<workspace>/orchestrator/resume-state.md`

## Required Evidence

- workspace state timestamp or hash
- last green verification verdicts
- parked next-phase handoff path
- parked next-phase handoff digest
- explicit `parked_handoff_role`: `armed_gate` or `reentry_reference`
- dispatch cue for the next session
- carried-forward operator authorizations
- open items register

## Non-Goals

- Do not dispatch the next phase.
- Do not embed handoff JSON in `resume-state.md`.
- Do not add a new `mode` value.
- Do not keep multiple resume-state siblings.

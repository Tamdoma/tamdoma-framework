# Resume Round Trip Example

## Mini-Blueprint

```yaml
phases:
  - name: prepare-long-run
    skill: admin-design-mini-blueprint
    objective: "Design a one-execution plan that is likely to cross a context boundary."
    checkpoint: false

  - name: park-before-compact
    skill: admin-create-resume-state
    objective: "Record the next-phase handoff and park workspace state before compacting."
    inputs:
      next_phase_handoff_path: "/.spec/workspaces/website/orchestrator/handoffs/next-phase.json"
      parked_handoff_role: "armed_gate"
    checkpoint: false

  - name: resumed-phase-startup
    skill: admin-project-status
    objective: "Read workspace state and Workspace Resume State after compaction."
    checkpoint: false

  - name: next-phase-dispatch
    skill: test-audit-deliverable
    objective: "Dispatch the parked next phase only after explicit operator authorization."
    checkpoint: true
```

## Walk

1. The long run reaches a mid-stream state with all prior required verification green.
2. The orchestrator selects `armed_gate` and writes the next-phase handoff with `user_confirmation.proceed: false`. An already-run handoff would instead use `reentry_reference` with finalized ledger evidence.
3. `admin-create-resume-state` records the handoff path and digest in `resume-state.md`.
4. The conversation compacts.
5. The fresh agent reads workspace state, then `resume-state.md`, before inferring intent from summary-only context.
6. The operator authorizes dispatch through chat.
7. The next phase starts through the canonical `Agent` spawn lane.

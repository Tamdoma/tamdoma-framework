# Resume Round Trip Example

## Mini-Blueprint

The operator types `/admin-mini-blueprint "plan a long mockup review run likely to cross a context boundary"`. The fork reads the typed text as literal `$ARGUMENTS`, writes the plan file at `.spec/workspaces/website/user/mini-blueprint/2026-01-22-plan-a-long-mockup-review-run.md`, and replies `Plan: .spec/workspaces/website/user/mini-blueprint/2026-01-22-plan-a-long-mockup-review-run.md`. The orchestrator opens that exact plan path, parses the `## Phase Plan` block, and presents the phases; the operator approves the plan file before any phase handoff is written. The plan file contains:

```yaml
phases:
  - name: park-before-compact
    skill: admin-create-resume-state
    objective: "Record the next-phase handoff and park workspace state before compacting."
    inputs:
      next_phase_handoff_path: "/.spec/workspaces/website/orchestrator/handoffs/next-phase.json"
      parked_handoff_role: "armed_gate"
    checkpoint: false

  - name: next-phase-dispatch
    skill: test-audit-deliverable
    objective: "Dispatch the parked next phase only after explicit operator authorization."
    route: default
    checkpoint: true
```

## Walk

1. The long run reaches a mid-stream state with all prior required verification green.
2. The orchestrator selects `armed_gate` and writes the next-phase handoff with `user_confirmation.proceed: false`.
3. `admin-create-resume-state` records the handoff path and digest in `resume-state.md`.
4. The conversation compacts.
5. The fresh orchestrator session reads workspace state, then `resume-state.md`, before inferring intent from summary-only context.
6. The operator authorizes dispatch through chat.
7. The next phase starts through the Skill lane.

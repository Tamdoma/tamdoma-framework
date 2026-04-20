# Tamdoma Framework Specification

**Version:** 1.0.0
**Last Updated:** 2026-04-02

## Quick Reference

| Concept | Canonical Doc | Description |
|---------|---------------|-------------|
| Handoff Schema | [orchestrator/handoff-schema.md](orchestrator/handoff-schema.md) | JSON structure for skill invocation |
| Input Manifest | [orchestrator/input-manifest.md](orchestrator/input-manifest.md) | Skill input requirements |
| Checkpoints | [orchestrator/interaction-checkpoints.md](orchestrator/interaction-checkpoints.md) | User approval gates |
| Verification | [orchestrator/verification.md](orchestrator/verification.md) | Deliverable verification and explicit verification phases |
| Validation Profiles | `.claude/hooks/infrastructure/validation-profile.ts` | Strictness tuning |

## Gate Semantics

| Gate | Purpose | ClearOn | Location |
|------|---------|---------|----------|
| `spawn_gate` | Input validation hold | consumed | hook-state.ts |
| `checkpoint_gate` | Post-phase approval | manual | hook-state.ts |
| `pending_halt` | Missing input resolution | manual | hook-state.ts |
| `parallel_override` | Sequential execution allow | consumed | hook-state.ts |
| `pending_log_read` | Log consumption enforcement | consumed | hook-state.ts |

## Modes

- Blueprint mode: blueprint-state-governed execution where the active phase determines the correct skill.
- Direct mode: explicit execution where the user or agent chooses a skill by name, or proceeds manually.

## Related Documentation

- [Orchestrator Overview](orchestrator.md)
- [Invoke Contract Runbook](orchestrator/invoke-contract.md)
- [Verification Runbook](orchestrator/verification.md)
- [Delegation Runbook](orchestrator/delegation.md)

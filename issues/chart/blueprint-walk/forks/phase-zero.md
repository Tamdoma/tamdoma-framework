# Phase zero

## Question
Q1: How does a fresh walk get past phase 0 project-init?
- Delete phase 0 from all four blueprints, since entry already ran its commands (C, and B when setup is already done).
- Keep it and complete it at entry with a real dispatch record (A).

### Carries
- [phase-reconcile](../../walk-resume/forks/phase-reconcile.md): deleting shifts every index by one, so walks in progress need the reconcile first or together (C).
- Consumers parked at project-init need explicit handling (B).

## Findings
- project-init is phase 0 with `skill: manual`, `checkpoint: false`, `actor: system` in all four blueprints (C, A spot-check).
- posttool-core.ts needs a matching phase skill, `hook-state-checkpoint.ts:217` arms only manual checkpoints, and `advance-phase.ts:749-753` needs a completed dispatch, so nothing can close phase 0 (B,C).
- Phase 0 prose asks the operator to run commands that already ran before entry (C).

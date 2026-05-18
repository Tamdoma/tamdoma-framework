---
name: targeted/apply-change
parent_skill: arch-create-analytics-config
version: "1.0.0"
description: |
  Focused modification to existing analytics configuration artifacts without running the full plan/apply analytics pipeline.
inputs:
  required:
    - key: project_slug
      type: string
      description: "Analytics project identifier"
outputs:
  - key: affected_files
    type: array
    description: "Modified analytics artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load `libraries/consent-patterns.md`, `libraries/spa-tracking.md`, and `libraries/goal-event-mapping.md`.
- Read `_principles/principles-arch.md` before editing analytics artifacts.
- Keep the edit inside existing analytics config, desired-state JSON, tracking guide, implementation guide, outputs, or derived-input artifacts.
- Preserve plan/apply boundaries; do not make live API changes from this targeted wrapper.

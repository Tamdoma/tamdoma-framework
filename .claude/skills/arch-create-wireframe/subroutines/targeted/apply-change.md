---
name: targeted/apply-change
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Focused modification to existing wireframe section-list artifacts without rerunning research, batching, or merge phases.
inputs:
  required:
    - key: wireframes_path
      type: path
      description: "Existing wireframe artifact directory"
outputs:
  - key: affected_files
    type: array
    description: "Modified wireframe artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load the parent section-pattern libraries.
- Read `_principles/principles-arch.md` before editing.
- Preserve the section-list contract: section identity and order only.
- Do not add content paragraphs, element contracts, or visual design requirements.

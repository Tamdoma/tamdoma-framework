---
name: targeted/apply-change
parent_skill: design-create-compositions
version: "1.0.0"
description: |
  Focused modification to existing composition maps without rerunning planning, page composition, template composition, or validation phases.
inputs:
  required:
    - key: composition_maps_path
      type: path
      description: "Existing composition maps directory"
outputs:
  - key: affected_files
    type: array
    description: "Modified composition artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Read `_principles/principles-design.md` before editing.
- Preserve page and template composition JSON schema conventions.
- Keep component references aligned to the existing component map.
- Do not invent new component IDs that are absent from the component library.

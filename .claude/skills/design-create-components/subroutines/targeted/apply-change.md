---
name: targeted/apply-change
parent_skill: design-create-components
version: "1.0.0"
description: |
  Focused modification to an existing design component library without rerunning extraction, gap analysis, or visual validation phases.
inputs:
  required:
    - key: component_library_path
      type: path
      description: "Existing component library directory or primary component artifact"
outputs:
  - key: affected_files
    type: array
    description: "Modified component library artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load component taxonomy, Tailwind rule, design naming convention, and aesthetic doctrine libraries.
- Read `_principles/principles-design.md` before editing.
- Preserve `_component-library.html`, `_component-map.json`, and `_component-notes.md` authority.
- Keep Tailwind-expressible styling in utility classes.

---
name: targeted/apply-change
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Focused modification to existing mockup artifacts without rerunning variant planning, page planning, or assembler phases.
inputs:
  required:
    - key: mockup_path
      type: path
      description: "Existing mockup HTML artifact to modify"
outputs:
  - key: affected_files
    type: array
    description: "Modified mockup artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load design DNA, motion patterns, GSAP patterns, and animation strategy libraries.
- Read `_principles/principles-design.md` before editing.
- Preserve approved aesthetic direction, source content completeness, and component-library authority in page mode.
- Verify any touched HTML still uses real project content and valid responsive structure.

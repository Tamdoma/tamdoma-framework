---
name: targeted/apply-change
parent_skill: write-content
version: "1.0.0"
description: |
  Focused modification to existing website copy artifacts without rerunning unit extraction, page writing, or batch execution.
inputs:
  required:
    - key: content_path
      type: path
      description: "Existing content deliverable path or directory"
outputs:
  - key: affected_files
    type: array
    description: "Modified content artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load the SEO conversion blueprint library.
- Read `_principles/principles-write.md` before editing.
- Preserve IA and wireframe authority; do not change structure, URL hierarchy, or section identity.
- Keep markdown metadata boundaries and manifest expectations intact.

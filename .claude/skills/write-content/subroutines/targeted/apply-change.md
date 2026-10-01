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

## EmDash branch

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, stored values go through `scripts/run-content-fix-plan.ts` and `scripts/run-content-fix-apply.ts`, never `src/data` edits; code and generator fixes stay on the file path.

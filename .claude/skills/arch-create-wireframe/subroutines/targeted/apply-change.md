---
name: targeted/apply-change
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Focused modification to existing wireframe stems without rerunning prep or the batch units.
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
- Change only the stem's sidecar under `_section-source-map/`, never a stem list, a brief or `overrides.yaml` (operator only). Then rerun `finalize/pool-stems` Step 3 (`assemble-wireframes.ts`) and `finalize/section-traceability`.
- Preserve the section-list contract: section identity and order only.
- Do not add content paragraphs, element contracts, or visual design requirements.

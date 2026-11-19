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
- A finalize rerun rewrites every sidecar, so a sidecar edit lasts only until then. A fix lasts past that rerun only as one of the four `overrides.yaml` fields the operator writes: `required_sections`, `prohibited_sections`, `required_topics` and `prohibited_topics`. These cover section lists, added topics and topic bans. A brief text change has no lasting home, so re-apply it after a finalize rerun.
- Preserve the section-list contract: section identity and order only.
- Do not add content paragraphs, element contracts, or visual design requirements.

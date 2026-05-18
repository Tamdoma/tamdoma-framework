---
name: targeted/apply-change
parent_skill: <prefix>-<name>
version: "1.0.0"
description: |
  Focused modification to an existing parent-skill artifact without rerunning the full skill pipeline.
inputs:
  required:
    - key: <artifact_path>
      type: path
      description: "Existing artifact or artifact directory to modify"
outputs:
  - key: affected_files
    type: array
    description: "Modified artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load the parent skill's required libraries and kit context.
- Read the parent category principle file before editing.
- Preserve the parent artifact contract and output conventions.
- Do not broaden the focused objective into a whole-skill rerun.

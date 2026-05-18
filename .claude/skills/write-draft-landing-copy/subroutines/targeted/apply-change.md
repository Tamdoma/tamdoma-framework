---
name: targeted/apply-change
parent_skill: write-draft-landing-copy
version: "1.0.0"
description: |
  Focused modification to existing landing-page copy artifacts without rerunning the full VOC, Rule of One, section, or validation workflow.
inputs:
  required:
    - key: landing_copy_path
      type: path
      description: "Existing landing-page copy artifact to modify"
outputs:
  - key: affected_files
    type: array
    description: "Modified landing-copy artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load the shared Copyhackers methodology library.
- Read `_principles/principles-write.md` before editing.
- Preserve the Rule of One, CTA goal, and wireframe section contract.
- Do not introduce a competing offer, audience, or primary action.

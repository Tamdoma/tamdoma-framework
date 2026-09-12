---
name: targeted/apply-change
parent_skill: design-create-design-system
version: "1.0.0"
description: |
  Focused modification to existing design-system token artifacts without rerunning the full brand identity process.
inputs:
  required:
    - key: design_system_path
      type: path
      description: "Existing design-system artifact or token directory"
outputs:
  - key: affected_files
    type: array
    description: "Modified design-system artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load Tailwind color and WCAG contrast libraries.
- Read `_principles/principles-design.md` before editing.
- Preserve the shared-output brand-token contract.
- Keep color and typography changes internally consistent across human-readable and machine-readable token files.
- When the bounded edit changes any color token, re-run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --stamp <tokens.yaml>` against the tokens file and include it in `affected_files`.

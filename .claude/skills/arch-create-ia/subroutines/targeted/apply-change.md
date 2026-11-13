---
name: targeted/apply-change
parent_skill: arch-create-ia
version: "1.0.0"
description: |
  Focused modification to an existing information architecture artifact without rerunning the full IA discovery and mapping process.
inputs:
  required:
    - key: ia_path
      type: path
      description: "Existing IA artifact to modify"
outputs:
  - key: affected_files
    type: array
    description: "Modified IA artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Load the parent IA libraries for geography, locations, content hubs, national keywords, industry pages, ecommerce IA, and product pages.
- Read `_principles/principles-arch.md` before editing.
- Preserve page taxonomy, URL hierarchy, navigation structure, and `pageType` classifications.
- Do not write page content; IA remains structural authority only.
- After editing the IA, run `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts" <ia_path>` on the edited IA. On a non-zero exit, fix the named keyword and rerun until it exits 0, before returning.

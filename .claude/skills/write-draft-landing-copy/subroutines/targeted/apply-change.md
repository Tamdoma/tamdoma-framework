---
name: targeted/apply-change
parent_skill: write-draft-landing-copy
version: "1.0.0"
description: |
  Focused modification to existing landing-page copy artifacts without rerunning prep or section writing.
inputs:
  required:
    - key: landing_copy_path
      type: path
      description: "Existing landing-page copy artifact to modify"
  optional:
    - key: applied_annotations_path
      type: path
      description: "Mockup refine _applied-annotations.json whose latest round block's applied_content entries this run writes into landing_copy_path"
outputs:
  - key: affected_files
    type: array
    description: "Modified landing-copy artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Follow the Writer brief in SKILL.md.
- Preserve the one offer, audience, CTA goal and the section contract the page was drafted under.
- Do not introduce a competing offer, audience, or primary action.

## Refine sync

When `applied_annotations_path` is present, the change is every `applied_content` entry of its latest round block, written into the `landing_copy_path` page. The handoff objective only names the round.

1. For each entry and each of its `replacements`, find an `edit_evidence.absent` literal on the page that contains `replaced_text`. Inside that literal, replace `replaced_text` with `applied_text`, byte for byte. Text around `replaced_text` stays as it is. Never rephrase `applied_text`.
2. When a pair's `absent` literal is not on the page, change nothing for that pair and list it in the log's `## Handoff Notes`.
3. Change nothing else.
4. Make every page change with `Edit` and write the log with `Write`. Never write either through `Bash`: Bash writes bypass the write hooks.

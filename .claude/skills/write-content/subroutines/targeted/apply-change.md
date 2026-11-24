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
  optional:
    - key: applied_annotations_path
      type: path
      description: "Mockup refine _applied-annotations.json whose latest round block's applied_content entries this run writes into content_path"
outputs:
  - key: affected_files
    type: array
    description: "Modified content artifact paths"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Follow `libraries/writer-brief.md` (injected).
- Preserve IA and wireframe authority; do not change structure, URL hierarchy, or section identity.
- Keep markdown metadata boundaries and manifest expectations intact.
- A markdown-only change to an already extracted page reaches JSON through the `parallel.md` Selected-page rewrite procedure, steps 3-5.
- A unit-lifecycle change (retire a page, add a page, re-spec a unit) ends with a prep handoff carrying `retire_unit_ids`, `add_unit_ids` and `rewrite_unit_ids`, not a residue log.

## Refine sync

When `applied_annotations_path` is present, the change is every `applied_content` entry of its latest round block. A refine round is scoped to one page, the `content_path` page. The handoff objective only names the round.

1. For each entry and each of its `replacements`, find an `edit_evidence.absent` literal in the page's content region (before `<!-- METADATA -->`) that contains `replaced_text`. Inside that literal, replace `replaced_text` with `applied_text`, byte for byte. Text around `replaced_text` stays as it is. Never rephrase `applied_text`.
2. When the entry has `"approved": true`, wrap exactly each `applied_text` in the approved marker from the writer brief, with `client` as who, the annotation `id` as source and the `YYYY-MM-DD` part of the round's `snapshot_pulled_at` as date. Use the own-line form when `applied_text` is the whole block, otherwise the inline form. Text around `applied_text` stays outside the marker.
3. When a pair's `absent` literal is not on the page, change nothing for that pair and list it in the log's `## Handoff Notes`.
4. Change nothing else.
5. Make every page change with `Edit` and write the log with `Write`. Never write either through `Bash`: Bash writes bypass the write hooks.

## EmDash branch

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, stored values go through `scripts/run-content-fix-plan.ts` and `scripts/run-content-fix-apply.ts`, never `src/data` edits; code and generator fixes stay on the file path.

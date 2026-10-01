---
name: targeted/apply-change
parent_skill: dev-build-emdash
version: "1.0.0"
description: |
  Focused src/data edit on a pre-import project by rerunning convert from changed files.
  After an import receipt exists, stored values use the content-fix-plan and content-fix-apply routes.
inputs:
  required:
    - key: project_path
      type: path
      description: EmDash project root holding src/data.
    - key: workspace
      type: string
      description: Active workspace name for evidence paths.
    - key: project
      type: string
      description: Project identifier for evidence paths.
outputs:
  - key: affected_files
    type: array
    description: List of modified file paths relative to the project root
---

# Subroutine: targeted/apply-change

## Purpose

Apply one bounded src/data edit on a project that has not been imported yet.

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- Use `project_path` as the project root.
- Use `workspace` and `project` to resolve the evidence dir `/.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/`.
- If `import-receipt.json` exists in the evidence dir, stored values go through `scripts/run-content-fix-plan.ts` and `scripts/run-content-fix-apply.ts`, never `src/data` edits; code and generator fixes stay on the file path.
- Otherwise rerun `convert` from the changed `src/data` files before import: run the convert route scripts in order on the project with the edit applied, and halt on the first non-zero exit. Rerunning on already-converted output is supported: write-profile recognizes its own generated `src/middleware.ts` by marker comment, reads `dist-static/` in place of the moved `dist/`, and tolerates the rewritten layout. A `src/middleware.ts` without the marker is still a hand-written file and halts `MIDDLEWARE_EXISTS`. Rerun regenerates the EmDash profile files; only `src/data` edits survive.
- Collect every modified project path as `affected_files`.

## Constraints

- Do not run import from this route; import stays a separate explicit route.
- Do not edit EmDash directly; pre-import truth is `src/data`.
- Do not fetch fresh tokens to push past a conflict; halt and return the item for review.

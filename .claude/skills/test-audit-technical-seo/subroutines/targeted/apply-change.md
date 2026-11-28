---
name: targeted/apply-change
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: |
  Focused change to single meta rows of an existing meta-mapping without regenerating the SEO plan.
inputs:
  required:
    - key: meta_mapping_path
      type: path
      description: "Existing meta-mapping.md whose named rows this run edits"
  optional:
    - key: page_plan_path
      type: path
      description: "IA page plan; with wireframes_path and business_data_path supplied, the run checks the edited mapping with check-seo-plan.ts"
    - key: wireframes_path
      type: path
      description: "Wireframes dir for the optional plan check"
    - key: business_data_path
      type: path
      description: "Client business folder for the optional plan check"
outputs:
  - key: affected_files
    type: array
    description: "Modified artifact paths (the mapping file)"
---

# Subroutine: targeted/apply-change

This is a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`.

## Domain Notes

- The objective names the rows to change; the worker writes the new title, description or H1 text itself using `libraries/on-page-elements-guide.md` (injected).
- The worker passes edits as `{route, field, value}` entries with `field` one of `title`, `description`, `h1`.
- Edits go in a JSON array file the worker writes inside `outputs.deliverable_dir` (the folder holding the mapping), and the run applies them with exactly:
  `bun .claude/skills/test-audit-technical-seo/scripts/apply-meta-row-edits.ts --mapping <meta_mapping_path> --edits <edits-file>`
- The script is the ONLY writer of the mapping in this route: the worker is prohibited from using `Edit` or `Write` on the mapping file.
- After each successful script run, record the applied `{route, field, value}` entries and the script's `plan_violations` output under `## Decisions` in `handoff.outputs.log_path`.
- A nonzero exit from the script means the edit failed; the script names the route, and the run halts with that output in the log.

## Plan check

When `page_plan_path`, `wireframes_path` and `business_data_path` are all supplied, after the edit the run executes:
`bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts --plan <page_plan_path> --wireframes <wireframes_path> --business <business_data_path> --deliverables <deliverable_dir>`
Exit 1 rows are repaired (the worker rewrites the offending rows and reapplies through the script) and the check rerun; exit 2 halts the run. When any of the three is absent, the execution log states the plan check did not run.

---
name: "phases/whole-skill-setup"
parent_skill: test-audit-live-site
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Run the free doctor check and plan-audit's run-folder writer, printing the
  approval content (task files, fetch list, per-command caps) for the
  approval_required checkpoint.
inputs:
  required:
    - key: "site_url"
      type: "string"
      description: "Site URL the audit plans tasks and fetches pages for."
    - key: "keyword_run"
      type: "path"
      description: "Keyword run folder holding phrases.yaml, whose language_code the serp tasks send."
    - key: "ia_run"
      type: "path"
      description: "IA run folder holding page-plan.yaml."
    - key: "business_dir"
      type: "path"
      description: "Business folder holding facts/gbp-profiles.yaml."
    - key: "serp_list"
      type: "path"
      description: "SERP locations list JSON path."
outputs_written:
  - path: ".spec/workspaces/seo/deliverables/seo/live-site-audit/"
    description: "Audit root under which plan-audit creates <site-slug>/<UTC timestamp> run folders."
---

# Subroutine: phases/whole-skill-setup

## Purpose

Run the two free steps of the live-site audit: `dataforseo doctor` (credentials and balance) and `plan-audit.ts` (tasks, fetch list, caps, page captures). The run folder it prints is the only identity pull and analysis ever see.

## Inputs

- `handoff.inputs.site_url`
- `handoff.inputs.keyword_run`
- `handoff.inputs.ia_run`
- `handoff.inputs.business_dir`
- `handoff.inputs.serp_list`
- `handoff.outputs.log_path`
- `handoff.outputs.deliverable_dir` (the audit root declared in `outputs_written`)

## Steps

1. Run `bun run integration dataforseo doctor`. On failure, halt with the doctor output as the reason; no run folder is created.
2. Run `bun .claude/skills/test-audit-live-site/scripts/plan-audit.ts --site <site_url> --keyword-run <keyword_run> --ia-run <ia_run> --business <business_dir> --serp-list <serp_list> --out-root <deliverable_dir>` using `handoff.outputs.deliverable_dir`. The serp tasks send the language from `phrases.yaml` `language_code`; a `phrases.yaml` without one halts before any task file, saying to rerun full keyword research.
3. On exit 1, halt with `plan-audit.ts`'s stderr line verbatim, unchanged (it carries `plan-audit: <CODE>: <detail>`, e.g. `plan-audit: MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`).
4. On success, write the printed summary verbatim into `handoff.outputs.log_path` for the approval checkpoint.
5. List the run folder path under `inventory:` facts in the log frontmatter so the orchestrator binds it as `inputs.run_dir` on the pull and analysis handoffs.

## Outputs

- `<run>/inputs.json`, `<run>/plan.json`, `<run>/tasks/serp.json`, `<run>/tasks/business-info.json`, `<run>/pages/` inside `outputs.deliverable_dir`
- `handoff.outputs.log_path` carrying the `run folder:` line and `inventory:` fact

## Halt Conditions

- `dataforseo doctor` reports a failed required check
- `plan-audit.ts` exit 1: propagate its `plan-audit: <CODE>: <detail>` stderr line verbatim, including a `phrases.yaml` without a language, which says to rerun full keyword research
- `plan-audit.ts` exit 2: usage error, halt with the usage line

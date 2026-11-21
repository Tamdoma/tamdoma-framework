---
name: live-site-audit
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
bindings:
  - site_url
  - keyword_run
  - ia_run
  - business_dir
  - serp_list
phases:
  - name: live-audit-preflight
    skill: test-audit-live-site
    checkpoint: true
    approval_required: true
    scope: setup
    route: setup
  - name: live-audit-pull
    skill: test-audit-live-site
    checkpoint: false
    scope: pull
    route: pull
  - name: live-audit-analysis
    skill: test-audit-live-site
    checkpoint: false
    scope: analysis
    route: analysis
  - name: live-audit-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
---

# Live Site Audit

Four-phase workflow for auditing a live site against its keyword run, IA plan and business records. Setup plans tasks and fetches pages for free; an approval_required checkpoint gates the only paid step; pull charges the approved SERP and business-info tasks inside per-command spend caps; analysis writes evidence rows and a checked fix list the operator reviews.

## Workflow

```text
USER INPUTS (site URL, keyword run, IA run, business folder, SERP locations list)
  |
  v
PREFLIGHT (plan + fetch, free, approval_required checkpoint)
  |
  v
PULL (serp + business-info, capped paid dispatch)
  |
  v
ANALYSIS (evidence + model fix list + record check)
  |
  v
USER REVIEW (fix-list.md)
```

## Phase Intent

### live-audit-preflight
- Runs `test-audit-live-site` with `scope: setup`, `route: setup`.
- Runs the free `bun run integration dataforseo doctor` credential and balance check.
- Runs `scripts/plan-audit.ts` against `site_url`, `keyword_run`, `ia_run`, `business_dir`, `serp_list`, writing the run folder under `.spec/workspaces/seo/deliverables/seo/live-site-audit/<site-slug>/`.
- Prints the exact task files, the fetch list, and each command's `--max-cost` cap with its source line for the approval.
- Stops at the approval_required checkpoint; SKIP is refused.

### live-audit-pull
- Runs `test-audit-live-site` with `scope: pull`, `route: pull`.
- Reads `run_dir` from the setup log's `run folder:` line.
- Prints existing manifest charges before any rerun, then runs `serp` and `business-info` on the run's task files with `--max-cost` read from `plan.json`.
- Writes answers and manifests under `<run>/answers/`; a resume reuses saved answers at $0.

### live-audit-analysis
- Runs `test-audit-live-site` with `scope: analysis`, `route: analysis`.
- Reads `run_dir`; runs `scripts/build-evidence.ts` into `evidence.json`.
- The analysis model writes `fix-list.json`; `scripts/finalize-fix-list.ts` checks it and renders `fix-list.md`.

### live-audit-review
- User reads `fix-list.md` and approves or closes the run. No promotion.

## Handoffs

### Into Preflight
- Bind `outputs.deliverable_dir` to `.spec/workspaces/seo/deliverables/seo/live-site-audit/`. Setup passes it as `--out-root` and records the new timestamped run under the site's child directory.

### Preflight -> Pull
- The setup log at `handoff.outputs.log_path` carries the `run folder: <path>` line `plan-audit.ts` prints; the orchestrator binds that path as `handoff.inputs.run_dir` on the pull and analysis handoffs, and the setup log lists it under `inventory:` facts.
- `tasks/serp.json`, `tasks/business-info.json`, `plan.json`, `inputs.json`, `pages/` exist inside `<run>`; `answers/` exists empty.

### Pull -> Analysis
- `run_dir` is passed explicitly, bound the same way.
- Every task in `tasks/*.json` is `answered` or `reused` in the manifests, or the manifest rows name its skipped or unanswered charge.

### Analysis -> Review
- `evidence.json`, `fix-list.json` and `fix-list.md` exist inside `<run>`.
- `fix-list.md` opens with the contract header lines (organic rank not measured, keyword run as recorded, per-office search point/device/depth, charges rows).

## Constraints

1. The only paid stage is `live-audit-pull`; preflight's `approval_required` checkpoint cannot be skipped. Enforced by `resolveGateTransition`.
2. One `--max-cost` per command, read from `plan.json`'s `commands.<name>.cap_usd` (sourced in `data/settings.yaml`), never a computed product. Enforced by `phases/whole-skill-pull`.
3. Run folders are timestamped and never reused across audits; a resume reruns the same commands into the same `answers/`. Enforced by `plan-audit.ts` (`RUN_FOLDER_EXISTS`) plus fingerprint reuse.
4. No shared-deliverable promotion; the run folder under the seo deliverables root is the only destination. Enforced by this blueprint's `Handoffs` and the skill's `outputs_written` template.

## Skill Gap Analysis

| Phase | Referenced Skill | Status | Required Inputs | Gap Type |
|---|---|---|---|---|
| live-audit-preflight | test-audit-live-site | Exists | site_url, keyword_run, ia_run, business_dir, serp_list | None |
| live-audit-pull | test-audit-live-site | Exists | run_dir | None |
| live-audit-analysis | test-audit-live-site | Exists | run_dir | None |
| live-audit-review | manual | Exists | review approval | None |

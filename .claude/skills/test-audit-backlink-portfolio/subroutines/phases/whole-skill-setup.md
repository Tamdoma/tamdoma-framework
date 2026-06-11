---
name: "phases/whole-skill-setup"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Initialize backlink audit setup state and dispatch the preflight leaves in order.
inputs:
  required:
    - key: "handoff"
      type: "object"
      description: "Validated handoff-v1 object with inputs.scope=setup and output paths."
    - key: "target_url"
      type: "string"
      description: "Website URL or domain for the backlink audit target."
  optional:
    - key: "run_id"
      type: "string"
      description: "ISO-8601 run identifier override."
    - key: "site_slug"
      type: "string"
      description: "Analyst-supplied site slug override for multi-segment-TLD edge cases."
    - key: "competitor_pull_cap"
      type: "number"
      description: "Maximum discovered competitors that receive API-mode paid pulls; default 3."
    - key: "discovery.competitive_lines"
      type: "string[]"
      description: "Optional cluster_id values that request segmented competitive analysis."
    - key: "discovery.declared_competitors"
      type: "Record<string, {host: string; registrable_domain?: string}[]>"
      description: "Optional operator-declared competitors keyed by cluster_id; declared clusters skip SERP discovery."
    - key: "discovery.serp_depth"
      type: "number"
      description: "Optional segmented SERP-depth setting; default 3 until the SERP surface is rewired by the sibling contract."
    - key: "discovery.max_discovery_units"
      type: "number"
      description: "Optional projected-quota ceiling for segmented API-mode preflight."
    - key: "min_quota_threshold"
      type: "number"
      description: "API-mode quota threshold passed to prep/ahrefs-credentials-doctor after project-cost computes the bounded run projection."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/"
    description: "Per-run backlink audit workspace directory."
  - path: "seo/<site-slug>/backlink-pulls/<run_id>/manifest.json"
    description: "Setup manifest initialized before leaf dispatch and completed by preflight leaves."
outputs:
  - key: "run_workspace"
    type: "path"
    description: "Per-run backlink audit workspace directory."
  - key: "manifest_path"
    type: "path"
    description: "Initialized setup manifest path."
---

# Subroutine: phases/whole-skill-setup

## Purpose

Initialize backlink audit setup state and dispatch the preflight leaves in order.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `handoff` | object | Validated handoff-v1 object with inputs.scope=setup and output paths. |
| `target_url` | string | Website URL or domain for the backlink audit target. |

## Quota Threshold

For API mode, dispatch the runner's `project-cost` operation before calling `prep/ahrefs-credentials-doctor`:

```text
projected_quota_cost = sum(max(50, row_cap * sum(unique field unit costs)) * request_count)
```

The executable constants and profile caps live in `scripts/libraries/ahrefs-cost.ts`. The runner writes `manifest.projected_quota_cost` and `manifest.projected_pulls[]`; `prep/ahrefs-credentials-doctor` consumes that projected value only. The doctor does not discover competitors or call data-pull endpoints.

## Procedure

1. Validate inputs. Confirm `handoff` and `target_url` are present and `handoff.inputs.scope == setup`; otherwise HALT with the matching condition.
2. Read `libraries/url-normalisation.md` and apply its rules to derive the tentative `site_slug`, using the optional `site_slug` override only for the documented multi-segment-TLD path.
3. Resolve `run_id` from the optional input or generate the current ISO-8601 timestamp, then create `seo/<site-slug>/backlink-pulls/<run_id>/` and `raw/` under it.
4. Initialize `manifest.json` with `run_id`, tentative `site_slug`, canonical `target_url`, `input_source: null`, `target_resolved_at: null`, `preflight_doctor_status: null`, `preflight_doctor_notes: null`, `toxicity_window_days: 90`, empty `target_site_tokens`, `disavow_justification.status: unevaluated`, and optional discovery setup fields when supplied: `competitor_pull_cap`, `competitive_lines`, `declared_competitors`, `serp_depth`, and `max_discovery_units`.
5. Read and execute `subroutines/prep/input-source-select.md` inline with `manifest_path` and any non-interactive source-choice input from the handoff.
6. Read and execute `subroutines/prep/target-resolution.md` inline with `manifest_path`.
7. Read `manifest.input_source`; when it is `ahrefs-api`, invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts project-cost --manifest <manifest_path>` plus the supplied discovery options (`--competitor-pull-cap`, `--competitive-lines`, `--declared-competitors-json`, `--serp-depth`, `--max-discovery-units`), read `manifest.projected_quota_cost`, and execute `subroutines/prep/ahrefs-credentials-doctor.md` inline with `manifest_path` and that projected value as `min_quota_threshold`; when it is `user-csv`, execute `subroutines/prep/csv-ingest-doctor.md` inline without `min_quota_threshold`; otherwise HALT `INVALID_INPUT_SOURCE`.
8. Read and execute `subroutines/prep/justification-gate.md` inline with `manifest_path`.
9. Propagate every leaf HALT except the non-halting `disavow_justification.status == unjustified-with-override` result from `prep/justification-gate`.
10. Write a checkpoint entry to `handoff.outputs.log_path` with the manifest path, selected input source, resolved site slug, projected quota cost, doctor status, and disavow justification status.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| run_workspace | `seo/<site-slug>/backlink-pulls/<run_id>/` | Per-run backlink audit workspace directory. |
| manifest_path | `seo/<site-slug>/backlink-pulls/<run_id>/manifest.json` | Setup manifest initialized before leaf dispatch and completed by preflight leaves. |

## Verification

After completion, verify:

- [ ] `manifest.json` exists at `seo/<site-slug>/backlink-pulls/<run_id>/manifest.json`.
- [ ] Manifest contains `run_id`, `site_slug`, `input_source`, `target_url`, `target_resolved_at`, `preflight_doctor_status`, `preflight_doctor_notes`, `toxicity_window_days`, `target_site_tokens`, `disavow_justification`, and setup-supplied `discovery.competitor_pull_cap` when provided.
- [ ] Leaves were dispatched in this order: `prep/input-source-select`, `prep/target-resolution`, API-mode `project-cost` when applicable, source-specific doctor, `prep/justification-gate`.
- [ ] API mode dispatches `prep/ahrefs-credentials-doctor`; CSV mode dispatches `prep/csv-ingest-doctor`.
- [ ] API mode writes `manifest.projected_quota_cost` and passes that value to `prep/ahrefs-credentials-doctor`; CSV mode does not require it.
- [ ] API mode passes setup-supplied `competitor_pull_cap` to `project-cost` before the doctor gate so the projection and later competitor pull use the same cap.
- [ ] API mode carries optional `discovery.competitive_lines`, `discovery.declared_competitors`, `discovery.serp_depth`, and `discovery.max_discovery_units` into `manifest.discovery`.
- [ ] Segmented projected cost uses SERP-sourced cohort count for discovery requests and active cohort count times `competitor_pull_cap` for competitor pulls; legacy projected cost is unchanged.
- [ ] `discovery.max_discovery_units` halts preflight when the projected quota cost exceeds the supplied ceiling.
- [ ] The checkpoint entry was written to `handoff.outputs.log_path`.
- [ ] The orchestrator body contains only workspace initialization, manifest skeleton creation, ordered leaf dispatch, HALT propagation, and checkpoint logging.

## HALT Conditions

- `HALT: MISSING_INPUT: [handoff, target_url]` - Required input missing.
- `HALT: SCOPE_MISMATCH: expected scope=setup` - Handoff scope is not setup.
- `HALT: WORKSPACE_INIT_FAILED: [path]` - Workspace directory or manifest skeleton could not be written.
- `HALT: INVALID_INPUT_SOURCE: [value]` - Manifest contains an input source other than `ahrefs-api` or `user-csv`.
- `HALT: LEAF_HALT: [subroutine-id, reason]` - A dispatched leaf halted.

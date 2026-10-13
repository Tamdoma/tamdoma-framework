---
name: "phases/whole-skill-setup"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Initialize backlink audit setup state and dispatch the preflight leaves in order.
inputs:
  required:
    - key: "target_url"
      type: "string"
      description: "Website URL or domain for the backlink audit target."
    - key: "site_slug"
      type: "string"
      description: "Bound site slug for the run; consumed verbatim."
    - key: "run_id"
      type: "string"
      description: "Bound run identifier for the run; consumed verbatim."
  optional:
    - key: "resume"
      type: "boolean"
      description: "explicit resume keeps the recorded run identity"
    - key: "competitor_pull_cap"
      type: "number"
      description: "Maximum discovered competitors that receive API-mode paid pulls; default 3."
    - key: "discovery.competitive_lines"
      type: "array"
      items_type: "string"
      description: "Optional cluster_id values that request segmented competitive analysis."
    - key: "discovery.declared_competitors"
      type: "object"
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
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/"
    description: "Per-run backlink audit workspace directory."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/manifest.json"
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
| `target_url` | string | Website URL or domain for the backlink audit target. |

## Quota Threshold

For API mode, dispatch the runner's `project-cost` operation before calling `prep/ahrefs-credentials-doctor`:

```text
projected_quota_cost = sum(max(50, row_cap * sum(unique field unit costs)) * request_count)
```

The executable constants and profile caps live in `scripts/libraries/ahrefs-cost.ts`. The runner writes `manifest.projected_quota_cost` and `manifest.projected_pulls[]`; `prep/ahrefs-credentials-doctor` consumes that projected value only. The doctor does not discover competitors or call data-pull endpoints.

## Procedure

1. Validate inputs. Confirm `handoff`, `target_url`, `site_slug`, and `run_id` are present and `handoff.inputs.scope == setup`; otherwise HALT with the matching condition.
2. Use the bound `site_slug` and `run_id` inputs verbatim; the resolver bound them before dispatch, so setup never derives or mints either value.
3. Init the manifest; on fresh init, select the technical pack first. On fresh init (`inputs.resume` unset) invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/select-technical-pack.ts select --pack-root .spec/shared/deliverables/seo/technical-seo-audit/ --target-host <normalized host of target_url>` and read the JSON status on stdout: `status:selected` supplies that `pack_root` to the init below; `status:none` runs the init without a pack (absence route unchanged); `status:multiple` (exit 2) asks the operator which candidate to use and supplies the chosen dir. On resume, skip selection entirely and honor the recorded binding: read `seo/[site_slug]/backlink-pulls/[run_id]/manifest.json` and supply `--technical-pack <manifest.technical_pack.root>` only when the manifest records `technical_pack`, never a newly selected pack (a later promotion changes nothing the run recorded). Then invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/init-run-manifest.ts --root <workspace root> --site-slug [site_slug] --run-id [run_id] --target-url [target_url]`, plus `--technical-pack <selected pack_root>` on fresh init or `<manifest.technical_pack.root>` on resume when a pack applies, `--setup-fields-json` carrying the optional discovery inputs (`competitor_pull_cap`, `competitive_lines`, `declared_competitors`, `serp_depth`, `max_discovery_units`) when supplied, and `--resume` when `inputs.resume` is set. The script creates `seo/[site_slug]/backlink-pulls/[run_id]/`, `raw/`, and the skeleton `manifest.json`. A non-zero exit propagates as the matching HALT: `MANIFEST_EXISTS` or `IDENTITY_MISMATCH`; `PACK_*`, `LEGACY_PACK`, and `USAGE` refusals from either script propagate unchanged; any other write failure is `WORKSPACE_INIT_FAILED`.
4. Read and execute `subroutines/prep/input-source-select.md` inline with `manifest_path` and any non-interactive source-choice input from the handoff.
5. Read and execute `subroutines/prep/target-resolution.md` inline with `manifest_path`.
6. Read `manifest.input_source`; when it is `ahrefs-api`, invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts project-cost --manifest seo/[site_slug]/backlink-pulls/[run_id]/manifest.json` plus the supplied discovery options (`--competitor-pull-cap`, `--competitive-lines`, `--declared-competitors-json`, `--serp-depth`, `--max-discovery-units`), read `manifest.projected_quota_cost`, and execute `subroutines/prep/ahrefs-credentials-doctor.md` inline with `manifest_path` and that projected value as `min_quota_threshold`; when it is `user-csv`, execute `subroutines/prep/csv-ingest-doctor.md` inline without `min_quota_threshold`; otherwise HALT `INVALID_INPUT_SOURCE`.
7. Read and execute `subroutines/prep/justification-gate.md` inline with `manifest_path`.
8. Propagate every leaf HALT except the non-halting `disavow_justification.status == unjustified-with-override` result from `prep/justification-gate`.
9. Write a checkpoint entry to `handoff.outputs.log_path` with the manifest path, selected input source, resolved site slug, projected quota cost, doctor status, and disavow justification status.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| run_workspace | `seo/[site_slug]/backlink-pulls/[run_id]/` | Per-run backlink audit workspace directory. |
| manifest_path | `seo/[site_slug]/backlink-pulls/[run_id]/manifest.json` | Setup manifest initialized before leaf dispatch and completed by preflight leaves. |

## Verification

After completion, verify:

- [ ] `manifest.json` exists at `seo/[site_slug]/backlink-pulls/[run_id]/manifest.json`.
- [ ] Manifest contains `run_id`, `site_slug`, `input_source`, `target_url`, `target_resolved_at`, `preflight_doctor_status`, `preflight_doctor_notes`, `toxicity_window_days`, `target_site_tokens`, `disavow_justification`, and setup-supplied `discovery.competitor_pull_cap` when provided.
- [ ] Leaves were dispatched in this order: `prep/input-source-select`, `prep/target-resolution`, API-mode `project-cost` when applicable, source-specific doctor, `prep/justification-gate`.
- [ ] API mode dispatches `prep/ahrefs-credentials-doctor`; CSV mode dispatches `prep/csv-ingest-doctor`.
- [ ] API mode writes `manifest.projected_quota_cost` and passes that value to `prep/ahrefs-credentials-doctor`; CSV mode does not require it.
- [ ] API mode passes setup-supplied `competitor_pull_cap` to `project-cost` before the doctor gate so the projection and later competitor pull use the same cap.
- [ ] API mode carries optional `discovery.competitive_lines`, `discovery.declared_competitors`, `discovery.serp_depth`, and `discovery.max_discovery_units` into `manifest.discovery`.
- [ ] Segmented projected cost uses SERP-sourced cohort count for discovery requests and active cohort count times `competitor_pull_cap` for competitor pulls; legacy projected cost is unchanged.
- [ ] `discovery.max_discovery_units` halts preflight when the projected quota cost exceeds the supplied ceiling.
- [ ] `manifest.technical_pack` records the selected pack (`root`, `findings_sha256`, `target_host`) and is absent when selection returned `none`.
- [ ] The checkpoint entry was written to `handoff.outputs.log_path`.
- [ ] The orchestrator body contains only workspace initialization, manifest-init script invocation, ordered leaf dispatch, HALT propagation, and checkpoint logging.

## HALT Conditions

- `HALT: MISSING_INPUT: [handoff, target_url, site_slug, run_id]` - Required input missing.
- `HALT: SCOPE_MISMATCH: expected scope=setup` - Handoff scope is not setup.
- `HALT: MANIFEST_EXISTS` - A manifest already exists at the bound run path and `resume` is not set.
- `HALT: IDENTITY_MISMATCH` - Resume found a manifest whose recorded `site_slug` or `run_id` disagrees with the bound inputs.
- `HALT: WORKSPACE_INIT_FAILED: [path]` - Run workspace or manifest could not be written.
- `HALT: INVALID_INPUT_SOURCE: [value]` - Manifest contains an input source other than `ahrefs-api` or `user-csv`.
- `HALT: PACK_* | LEGACY_PACK | USAGE: [detail]` - Refusal emitted by `select-technical-pack.ts` or `init-run-manifest.ts`; propagate the emitted code and detail unchanged.
- `HALT: LEAF_HALT: [subroutine-id, reason]` - A dispatched leaf halted.

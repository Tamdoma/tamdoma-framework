---
name: "phases/whole-skill-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Dispatch backlink audit pull leaves and return the normalised BacklinkPullResult value.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
    - key: "site_slug"
      type: "string"
      description: "Bound site slug for the run; consumed verbatim."
    - key: "run_id"
      type: "string"
      description: "Bound run identifier for the run; consumed verbatim."
outputs_written: []
outputs:
  - key: "backlink_pull_result"
    type: "object"
    description: "Canonical in-memory BacklinkPullResult value returned from data/csv-normalise."
---

# Subroutine: phases/whole-skill-pull

## Purpose

Dispatch the backlink audit pull phase in Direct Mode and return the canonical `BacklinkPullResult` value.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path from `handoff.inputs.manifest_path`. |
| `site_slug` | string | Bound site slug for the run; consumed verbatim. |
| `run_id` | string | Bound run identifier for the run; consumed verbatim. |

## Procedure

1. Resolve `manifest_path` from `handoff.inputs.manifest_path`; HALT `MISSING_INPUT: manifest_path` if absent. Do not glob for the newest run.
2. Read the manifest and inspect `manifest.input_source`.
3. When `manifest.input_source == "ahrefs-api"`, execute target pull leaves in this order: `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`, then `data/csv-normalise` for the target.
4. In API mode, execute `analysis/anchor-classification` with the target `BacklinkPull`, then execute `analysis/anchor-cluster-keywords` with the classified target anchors and the target `BacklinkPull`.
5. In API mode, pass the resulting target `clustered_anchors` plus `manifest_path` to `analysis/competitor-discovery`.
6. In API mode, execute `data/ahrefs-competitor-pull` with `manifest_path` and discovered competitors. It orchestrates the three endpoint leaves with `CompetitorInvocationContext`.
7. In API mode, execute `data/csv-normalise` again so the return envelope includes the target plus any completed competitor folders.
8. When `manifest.input_source == "user-csv"`, execute only `data/csv-normalise` inline with `manifest_path`. The setup phase's `prep/csv-ingest-doctor` already validated target CSVs and optional competitor folders.
9. Propagate every HALT from leaf subroutines.
10. Return the `BacklinkPullResult` value produced by `data/csv-normalise` to the caller.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| backlink_pull_result | return value | Canonical in-memory `BacklinkPullResult` value. |

## Verification

After completion, verify:

- [ ] Missing `manifest_path` HALTs immediately; no filesystem search is attempted.
- [ ] API mode dispatches target pulls, target normalise, target anchor classification, target anchor clustering, discovery, competitor pull, competitor normalise, then returns `BacklinkPullResult`.
- [ ] CSV mode dispatches only `data/csv-normalise`, which returns target plus optional competitor folders in the envelope.
- [ ] HALTs from data leaves are propagated unchanged.
- [ ] The orchestrator body contains only branch selection, ordered leaf dispatch, HALT propagation, and return handling.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INVALID_INPUT_SOURCE: [value]` - Manifest contains an input source other than `ahrefs-api` or `user-csv`.
- `HALT: LEAF_HALT: [subroutine-id, reason]` - A dispatched leaf halted.

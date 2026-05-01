---
name: "phases/whole-skill-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Dispatch backlink audit pull leaves and return the normalised BacklinkPull value.
inputs:
  required:
    - key: "handoff"
      type: "object"
      description: "Validated handoff-v1 object with inputs.scope=pull and inputs.manifest_path."
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written: []
outputs:
  - key: "backlink_pull"
    type: "object"
    description: "Canonical in-memory BacklinkPull value returned from data/csv-normalise."
---

# Subroutine: phases/whole-skill-pull

## Purpose

Dispatch the backlink audit pull phase in Direct Mode and return the canonical `BacklinkPull` value.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `handoff` | object | Validated handoff-v1 object with `inputs.scope=pull`. |
| `manifest_path` | path | Path from `handoff.inputs.manifest_path`. |

## Procedure

1. Resolve `manifest_path` from `handoff.inputs.manifest_path`; HALT `MISSING_INPUT: manifest_path` if absent. Do not glob for the newest run.
2. Read the manifest and inspect `manifest.input_source`.
3. When `manifest.input_source == "ahrefs-api"`, execute `data/ahrefs-anchors-pull`, then `data/ahrefs-referring-domains-pull`, then `data/ahrefs-backlinks-pull`, then `data/csv-normalise`, all inline with `manifest_path`.
4. When `manifest.input_source == "user-csv"`, execute only `data/csv-normalise` inline with `manifest_path`. The setup phase's `prep/csv-ingest-doctor` already validated CSV presence and required headers.
5. Propagate every HALT from leaf subroutines.
6. Return the `BacklinkPull` value produced by `data/csv-normalise` to the caller.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| backlink_pull | return value | Canonical in-memory `BacklinkPull` value. |

## Verification

After completion, verify:

- [ ] Missing `manifest_path` HALTs immediately; no filesystem search is attempted.
- [ ] API mode dispatches anchors, referring domains, backlinks, then normalise.
- [ ] CSV mode dispatches only `data/csv-normalise`.
- [ ] HALTs from data leaves are propagated unchanged.
- [ ] The orchestrator body contains only branch selection, ordered leaf dispatch, HALT propagation, and return handling.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INVALID_INPUT_SOURCE: [value]` - Manifest contains an input source other than `ahrefs-api` or `user-csv`.
- `HALT: LEAF_HALT: [subroutine-id, reason]` - A dispatched leaf halted.

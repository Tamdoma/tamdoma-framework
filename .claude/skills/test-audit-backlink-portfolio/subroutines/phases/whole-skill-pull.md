---
name: "phases/whole-skill-pull"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Dispatch backlink audit pull leaves and return the normalized rebuild result produced by the rebuild entry.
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
  - key: "rebuild_result"
    type: "object"
    description: "Normalized RebuildResult ({ target, competitors }) returned from the rebuild entry; no persisted handoff copy."
---

# Subroutine: phases/whole-skill-pull

## Purpose

Dispatch the backlink audit pull phase in Direct Mode and return the normalized rebuild result produced by `data/csv-normalise`.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path from `handoff.inputs.manifest_path`. |
| `site_slug` | string | Bound site slug for the run; consumed verbatim. |
| `run_id` | string | Bound run identifier for the run; consumed verbatim. |

## Procedure

1. Resolve `manifest_path` from `handoff.inputs.manifest_path`; HALT `MISSING_INPUT: manifest_path` if absent. Do not glob for the newest run.
2. Read the manifest and inspect `manifest.input_source`.
3. When `manifest.input_source == "ahrefs-api"`, execute target endpoint pull leaves in this order: `data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`.
4. In API mode, execute `data/csv-normalise` with `manifest_path` (no `--record-pulled-at`). The rebuild normalizes, classifies, and clusters the target pull and writes the target artifacts at the run path.
5. In API mode, execute `analysis/anchor-classification` with `manifest_path`, then `analysis/anchor-cluster-keywords` with `manifest_path`. Both re-invoke the same rebuild entry; its classified and clustered target rows are the run of record.
6. In API mode, execute `analysis/competitor-discovery` with `manifest_path`. It reads `analysis/clustered-anchors.json` written by the rebuild, which carries the target `clustered_anchors` rows consumed by `analysis/competitor-benchmark`.
7. In API mode, execute `data/ahrefs-competitor-pull` with `manifest_path` and discovered competitors. It orchestrates the three endpoint leaves with `CompetitorInvocationContext`.
8. In API mode, execute `data/csv-normalise` again with `--record-pulled-at`. The rebuild returns the target plus any completed competitor folders, each competitor pull classified and clustered with its own host-derived tokens, and stamps `manifest.pulled_at` as the pull-completion record. Pull-phase competitor classification runs before the analysis phase's brand extraction, so competitor `brand_tokens` may be empty on first runs; the branded counts that matter come from the analysis rebuild after extraction.
9. When `manifest.input_source == "user-csv"`, execute only `data/csv-normalise` with `manifest_path` and `--record-pulled-at`. The setup phase's `prep/csv-ingest-doctor` already validated target CSVs and optional competitor folders.
10. Propagate every HALT from leaf subroutines and every rebuild refusal (`CODE: <path>` on stderr, non-zero exit) unchanged. A rebuild refusal writes no outputs and stops the pull dispatch.
11. Return the normalized rebuild result printed on the entry's stdout to the caller; the value is not persisted as a handoff artifact.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| rebuild_result | return value | Normalized `RebuildResult` ({ target, competitors }) from the rebuild entry's stdout. |

## Verification

After completion, verify:

- [ ] Missing `manifest_path` HALTs immediately; no filesystem search is attempted.
- [ ] API mode dispatches target pulls, `data/csv-normalise`, `analysis/anchor-classification`, `analysis/anchor-cluster-keywords`, `analysis/competitor-discovery`, `data/ahrefs-competitor-pull`, then `data/csv-normalise` with `--record-pulled-at`, and returns the normalized rebuild result.
- [ ] `analysis/competitor-discovery` reads `analysis/clustered-anchors.json` from the run path.
- [ ] `manifest.pulled_at` is stamped exactly once, by the pull-phase `--record-pulled-at` invocation.
- [ ] CSV mode dispatches only `data/csv-normalise` with `--record-pulled-at`, returning target plus optional competitor folders in the envelope.
- [ ] HALTs from data leaves and rebuild refusals are propagated unchanged.
- [ ] The orchestrator body contains only branch selection, ordered leaf dispatch, HALT propagation, and return handling.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: INVALID_INPUT_SOURCE: [value]` - Manifest contains an input source other than `ahrefs-api` or `user-csv`.
- `HALT: LEAF_HALT: [subroutine-id, reason]` - A dispatched leaf halted.
- `HALT: REBUILD_REFUSED: [code, path]` - The rebuild entry exited non-zero with `CODE: <path>` on stderr (for example `MISSING_ANCHORS_CSV`, `HEADER_REQUIRED_COLUMN_MISSING`, or `MISSING_COMPETITOR_HOST`); propagated unchanged with no outputs written.

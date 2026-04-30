---
name: "prep/input-source-select"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "prep"
description: |
  Select and record the backlink audit input source without inferring from filesystem state.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
  optional:
    - key: "reset"
      type: "boolean"
      description: "When true, allows replacing an existing valid input_source."
    - key: "non_interactive_choice"
      type: "string"
      description: "Optional closed-enum source choice for non-interactive callers."
outputs_written:
  - path: "[manifest_path]"
    description: "Manifest updated with input_source."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest containing the selected input_source."
---

# Subroutine: prep/input-source-select

## Purpose

Select and record the backlink audit input source without inferring from filesystem state.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |

## Procedure

1. Validate inputs. Confirm `manifest_path` is present and points to an existing `manifest.json`; otherwise HALT with the matching condition.
2. Read the manifest.
3. If `manifest.input_source` is already `ahrefs-api` or `user-csv` and `reset != true`, log the existing value and return without prompting.
4. If `non_interactive_choice` is present, parse it as one of `ahrefs-api`, `user-csv`, `1`, or `2`; otherwise prompt: `Pull backlink data through the Ahrefs API or ingest user-supplied CSVs? [1] Ahrefs API (default) [2] User-supplied CSVs Choice [1]:`.
5. Treat blank input as `ahrefs-api`. Treat `1` as `ahrefs-api` and `2` as `user-csv`.
6. HALT `INVALID_INPUT_SOURCE` for any value outside the closed enum.
7. Update only `input_source` in the manifest through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.
8. Do not inspect `raw/`, `raw/anchors.csv`, `raw/referring-domains.csv`, `raw/backlinks.csv`, or any competitor folder to infer the source.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| manifest_path | `[manifest_path]` | Manifest containing the selected input_source. |

## Verification

After completion, verify:

- [ ] Manifest contains `input_source`.
- [ ] `input_source` is exactly `ahrefs-api` or `user-csv`.
- [ ] Existing valid `input_source` is preserved when `reset != true`.
- [ ] Filesystem state under `raw/` was not used to infer source.
- [ ] Manifest mutation used temp-file write plus atomic rename.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path]` - Required input missing.
- `HALT: MANIFEST_NOT_FOUND: [manifest_path]` - Manifest file missing.
- `HALT: INVALID_INPUT_SOURCE: [value]` - Source value is outside `ahrefs-api|user-csv`.
- `HALT: USER_CANCELLED: input source selection cancelled` - Analyst cancelled the prompt.

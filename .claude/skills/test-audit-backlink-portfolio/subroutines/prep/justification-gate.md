---
name: "prep/justification-gate"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "prep"
description: |
  Record whether disavow work is justified without blocking setup on an override.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
  optional:
    - key: "non_interactive_evidence"
      type: "string"
      description: "Closed-enum evidence value for non-interactive callers."
    - key: "non_interactive_notes"
      type: "string"
      description: "Optional analyst notes for non-interactive callers."
outputs_written:
  - path: "[manifest_path]"
    description: "Manifest updated with disavow_justification."
outputs:
  - key: "manifest_path"
    type: "path"
    description: "Manifest containing disavow justification status."
---

# Subroutine: prep/justification-gate

## Purpose

Record whether disavow work is justified without blocking setup on an override.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |

## Procedure

1. Validate inputs. Confirm `manifest_path` is present and points to an existing `manifest.json`; otherwise HALT with the matching condition.
2. Read the manifest.
3. Ask the analyst whether any of these are true: manual action exists, known PBN-or-paid-link history exists, or a coordinated negative-SEO surge signal exists.
4. If `non_interactive_evidence` is present, use it instead of prompting for the evidence value.
5. Validate evidence against the closed enum: `manual-action`, `known-pbn-history`, `coordinated-negative-seo-surge`, `none`.
6. When evidence is one of the three positive values, set `status: justified`.
7. When evidence is `none`, set `status: unjustified-with-override`.
8. Preserve blank notes as an empty string; otherwise record analyst notes from `non_interactive_notes` or the prompt.
9. Update `disavow_justification` with `status`, `evidence`, `notes`, and `recorded_at` through read-modify-write via a temp file in the same directory, then atomic rename over `manifest.json`.
10. Continue the phase regardless of `status`. Downstream issue [11] owns disavow file caveat comments, and [12] owns report caveat banners when `status != justified`.

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| manifest_path | `[manifest_path]` | Manifest containing disavow justification status. |

## Verification

After completion, verify:

- [ ] `disavow_justification.status` is one of `justified`, `unjustified-with-override`, or `unevaluated`.
- [ ] `disavow_justification.evidence` is one of `manual-action`, `known-pbn-history`, `coordinated-negative-seo-surge`, or `none`.
- [ ] `unjustified-with-override` is recorded without blocking the phase.
- [ ] Downstream caveat-banner ownership is documented for [11] and [12].
- [ ] Manifest mutation used temp-file write plus atomic rename.

## HALT Conditions

- `HALT: MISSING_INPUT: [manifest_path]` - Required input missing.
- `HALT: USER_CANCELLED: justification gate cancelled` - Analyst cancelled before recording an answer.
- `HALT: INVALID_EVIDENCE_STRING: [value]` - Evidence is outside the closed enum.

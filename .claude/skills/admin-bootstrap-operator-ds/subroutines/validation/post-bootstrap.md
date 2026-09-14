---
name: post-bootstrap
parent_skill: admin-bootstrap-operator-ds
inputs:
  required:
  - key: output_path
    type: path
    description: Output directory path.
  optional:
  - key: force
    type: boolean
    description: Rebuild the shared operator design system after archiving the existing output.
---

# Subroutine: validation/post-bootstrap

## Purpose

Validate generated `_operator/` output after upstream writes the design-system deliverable.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `output_path` | path | `.claude/shared/design-systems/_operator/`. |

## Procedure

1. Reuse `validation/idempotency-check` against `_operator/`.
2. Assert dual-palette tokens exist at `semantic.colors.light` and `semantic.colors.dark`.
3. Re-check WCAG-AA using upstream contrast guidance when importable.
4. On failure, quarantine `_operator/` with `haltWithRename`.

## Outputs

| Output | Location | Description |
|---|---|---|
| DesignSystemValidation | memory | Terminal validation result. |

## Verification

- [ ] Missing dual-palette output halts with `BOOTSTRAP_OUTPUT_INVALID`.
- [ ] Valid generated output returns the same structural validation shape as idempotency.

## HALT Conditions

- `BOOTSTRAP_OUTPUT_INVALID` - Generated output fails the structural contract.

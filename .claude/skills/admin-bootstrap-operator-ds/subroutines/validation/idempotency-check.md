---
name: idempotency-check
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

# Subroutine: validation/idempotency-check

## Purpose

Validate the existing shared operator design-system deliverable from files only, without consulting the audit log.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `output_path` | path | `.claude/shared/design-systems/_operator/`. |

## Procedure

1. Require non-empty `design-system.md`.
2. Require non-empty `tokens.yaml`.
3. Parse `tokens.yaml` with `js-yaml`.
4. Require these paths:
   - `meta`
   - `primitive.colors`
   - `primitive.typography`
   - `semantic.colors.light`
   - `semantic.colors.dark`
   - `accessibility`
5. Return `{ valid, missing, invalid }`.

## Outputs

| Output | Location | Description |
|---|---|---|
| DesignSystemValidation | memory | Structural validation result. |

## Verification

- [ ] Valid `_operator/` returns `valid: true`.
- [ ] Missing `primitive.typography` returns `valid: false`.
- [ ] Invalid YAML halts with `BOOTSTRAP_OUTPUT_INVALID_YAML`.
- [ ] Audit log file is never read.

## HALT Conditions

- `BOOTSTRAP_OUTPUT_INVALID_YAML` - Existing `tokens.yaml` cannot be parsed.

---
name: finalize/brand-tokens
parent_skill: design-create-design-system
description: Assemble and write the canonical brand token deliverable directory for orchestrator-managed promotion.
inputs:
  required:
    - key: output_path
      type: path
      description: Canonical brand token deliverable directory (for example `website/.spec/deliverables/design/brand-tokens/`)
outputs_written:
  - path: "[output_path]"
    description: Canonical brand token deliverable directory containing `design-system.md` and `tokens.yaml`
    ownership: shared
outputs:
  - key: deliverable_dir
    type: path
    description: Canonical brand token deliverable directory
---

# Subroutine: finalize/brand-tokens

## Purpose

Write the final design-system deliverables into the canonical brand-tokens directory so the orchestrator can resolve shared ownership from a real producer contract and auto-promote after QA.

## When to Use

Invoke as the Step 5 finalize surface when the orchestrator wants an explicit subroutine-owned contract for the canonical brand token pack.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Canonical deliverable directory for the brand token pack |

## Process

1. Read the finalized color, typography, accessibility, and optional photo-treatment decisions from the parent skill context.
2. Write `design-system.md` and `tokens.yaml` into `output_path`.
3. Stamp the token file: run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --stamp <output_path>/tokens.yaml`. A non-zero exit fails this subroutine.
4. Return the canonical deliverable directory to the parent skill.

## Output

Returns the canonical deliverable directory written to disk.

## Validation

- [ ] `output_path` is the canonical brand-token deliverable directory
- [ ] `design-system.md` exists in `output_path`
- [ ] `tokens.yaml` exists in `output_path`
- [ ] `tokens.yaml` carries a current `accessibility.contrast_verified` stamp from `verify-token-contrast.ts --stamp`
- [ ] Files describe the same token system

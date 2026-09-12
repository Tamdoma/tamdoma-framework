---
name: finalize/satellite-tokens
parent_skill: design-create-design-system
description: Assemble and write the satellite design-system deliverable directory for downstream per-site consumers.
inputs:
  required:
    - key: output_path
      type: path
      description: Satellite site root containing the `05-design-system/` token folder
outputs_written:
  - path: "[output_path]/05-design-system"
    description: Satellite design-system directory containing `design-system.md` and `tokens.yaml`
    ownership: workspace
outputs:
  - key: deliverable_dir
    type: path
    description: Satellite design-system deliverable directory
---

# Subroutine: finalize/satellite-tokens

## Purpose

Write the final design-system deliverables into the site's `05-design-system/` folder so downstream satellite phases consume the same token files the producer writes.

## When to Use

Invoke as the finalize surface for the `per-site-design-system` phase when the satellite site's `output_path` is its site root.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `output_path` | path | Yes | Satellite site root containing the `05-design-system/` folder |

## Process

1. Read the finalized design-system decisions from the parent skill context.
2. Write `design-system.md` and `tokens.yaml` into `[output_path]/05-design-system/`.
3. Stamp the token file: run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --stamp [output_path]/05-design-system/tokens.yaml`. A non-zero exit fails this subroutine.
4. Return the satellite design-system directory to the parent skill.

## Output

Returns the satellite design-system directory written to disk.

## Validation

- [ ] `output_path` is the satellite site root
- [ ] `design-system.md` exists in `05-design-system/`
- [ ] `tokens.yaml` exists in `05-design-system/`
- [ ] `tokens.yaml` carries a current `accessibility.contrast_verified` stamp from `verify-token-contrast.ts --stamp`
- [ ] Files describe the same token system

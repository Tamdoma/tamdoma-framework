---
name: finalize/assemble-html
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Assemble validated fragments, the shipped stylesheet, icons, and metadata into one HTML document.
inputs:
  required: []
  optional: []
  variants: []
---

# Subroutine: finalize/assemble-html

## Purpose

Create the complete self-contained report document from rendered blocks.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- Normalized network state
- Rendered HTML fragments
- `data/status.css`
- `data/icons.json`

## Steps

1. Run `scripts/assemble-html.ts` with the handoff path.
2. Read `data/status.css` and skill-owned icon data.
3. Compose metadata, CSS, icon sprite, partial-render banner, and all five report blocks.
4. Compute and stamp `_renderer_content_hash`.

## Outputs

- Complete self-contained HTML document

## Halt Conditions

- Structured halt codes from path resolution, state gathering, token reading, or rendering

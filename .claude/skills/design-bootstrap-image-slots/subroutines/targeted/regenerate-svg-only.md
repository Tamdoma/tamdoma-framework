---
name: targeted/regenerate-svg-only
parent_skill: design-bootstrap-image-slots
description: Regenerate deterministic SVG reference assets after design-token changes.
inputs:
  required:
    - key: persona_path
      type: path
      description: Persona handoff JSON.
    - key: page_schema_path
      type: path
      description: Keyed page-schema JSON.
    - key: design_tokens_path
      type: path
      description: Satellite design-token YAML.
    - key: geography
      type: string
      description: Human-readable target geography.
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: Site root where 06-images is written.
outputs_written:
  - path: "[output_path]/06-images/logo.svg"
    description: Deterministic logo SVG.
    ownership: workspace
  - path: "[output_path]/06-images/background.svg"
    description: Deterministic background SVG.
    ownership: workspace
  - path: "[output_path]/06-images/og-card-template.svg"
    description: Deterministic OG-card template SVG.
    ownership: workspace
---

# Subroutine: targeted/regenerate-svg-only

## Purpose

Regenerate only the SVG reference assets when design tokens changed and the slot plan (`06-images/slot-plan.json`) remains valid.

## Procedure

1. Load and validate the handoff.
2. Load persona, page schema, the slot plan (`06-images/slot-plan.json` when present, otherwise derived in memory via `planImageSlots`), satellite design tokens, geography, shared library versions, background weights, and axis vocabulary.
3. HALT with `SATELLITE_TOKEN_SCHEMA_DRIFT` if the design tokens do not satisfy the shared satellite token contract.
4. Run `scripts/generate-logo.mjs`, `scripts/generate-background.mjs`, and `scripts/generate-og-card-template.mjs`.
5. Verify SVG portability and byte determinism.

## Files Touched

- `06-images/logo.svg`
- `06-images/background.svg`
- `06-images/og-card-template.svg`

## Verification

- [ ] No manifest, helper prompt, or page folder file changed.
- [ ] The three SVGs are byte-identical across two identical runs.
- [ ] SVG portability assertions pass.

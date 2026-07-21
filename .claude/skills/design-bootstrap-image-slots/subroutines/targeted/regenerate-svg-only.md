---
name: targeted/regenerate-svg-only
parent_skill: design-bootstrap-image-slots
description: Regenerate deterministic SVG reference assets after design-token changes.
inputs:
  required:
    - key: persona_path
      type: path
      description: Persona handoff JSON.
    - key: anatomy_path
      type: path
      description: Leaf 4 anatomy JSON.
    - key: chosen_design_system_path
      type: path
      description: Leaf 7 chosen design-system JSON.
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

Regenerate only the SVG reference assets when design tokens changed and the anatomy slot topology remains valid.

## Procedure

1. Load and validate the handoff.
2. Load persona, anatomy, chosen design-system tokens, shared library versions, background weights, and axis vocabulary.
3. HALT with `DESIGN_TOKEN_SCHEMA_DRIFT` if the chosen design-system token shape differs from the Leaf 7 lock.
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

---
name: targeted/regenerate-manifest-only
parent_skill: design-bootstrap-image-slots
description: Regenerate manifest, helper prompt, and page folder markers after page-schema changes.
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
  - path: "[output_path]/06-images/image-manifest.json"
    description: Machine-readable image slot contract.
    ownership: workspace
  - path: "[output_path]/06-images/helper-prompt.md"
    description: Operator-facing helper prompt.
    ownership: workspace
  - path: "[output_path]/06-images/pages/"
    description: Per-page slug folders with .gitkeep markers.
    ownership: workspace
---

# Subroutine: targeted/regenerate-manifest-only

## Purpose

Regenerate only the manifest, helper prompt, and per-page folder markers when the page schema changed but SVG references remain valid.

## Procedure

1. Load and validate the handoff.
2. Load and validate persona, page schema, satellite design tokens, geography, the slot plan (`06-images/slot-plan.json` validated when present, otherwise derived in memory via `planImageSlots`), prompt components, shared library versions, and any existing SVG reference paths.
3. HALT with `PERSONA_SCHEMA_DRIFT`, `PAGE_SCHEMA_DRIFT`, `SATELLITE_TOKEN_SCHEMA_DRIFT`, `SLOT_PLAN_SCHEMA_DRIFT`, `SLOT_PLAN_DRIFT`, or `IMAGE_BOOTSTRAP_TAXONOMY_DRIFT` before writing outputs.
4. Run `scripts/emit-image-manifest.mjs`, `scripts/emit-helper-prompt.mjs`, and `scripts/seed-page-folders.mjs`.
5. Verify manifest schema, manifest/helper-prompt parity, and page folder coverage.

## Files Touched

- `06-images/image-manifest.json`
- `06-images/helper-prompt.md`
- `06-images/pages/<slug>/.gitkeep`

## Verification

- [ ] No SVG file changed.
- [ ] Manifest validates against `schemas/image-manifest.schema.json`.
- [ ] Manifest and helper prompt list the same slots and paths.
- [ ] Page folder markers exist for every keyed page-schema slug.

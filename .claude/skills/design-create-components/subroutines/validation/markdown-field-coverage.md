---
name: markdown-field-coverage
parent_skill: design-create-components
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write component library deliverables
  - key: chosen_variant_path
    type: path
    description: Path to the selected variant HTML file
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: pages
    type: array
    description: All page types to build components for
  - key: component_map_path
    type: path
    description: Path to _component-map.json.
  - key: component_library_path
    type: path
    description: Path to component library HTML.
  optional:
  - key: business_scope
    type: string
    description: Project business scope. PLB and SAB trigger the Local-Business Coverage Contract when paired with supported industry and pageType inputs.
  - key: industry
    type: string
    description: Project industry. plumbing, hvac, electrical, and roofing trigger the Local-Business Coverage Contract when paired with supported scope and pageType inputs.
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: media_path
    type: path
    description: Path to user-provided photos directory (hero images, team portraits, location shots).
  - key: ia_path
    type: path
    description: Path to IA deliverable. When present, navigation hierarchy must be represented.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory.
---

# Subroutine: validation/markdown-field-coverage

## Purpose

Validate that `_component-map.json` marks writer-authored prose props with `markdownFields` before `dev-build-astro` consumes the component map.

## Rule

Every component that renders writer-content prose props declares a non-empty `markdownFields` array. Container components that only arrange child blocks omit `markdownFields` entirely. Do not use `markdownFields: []`.

## Inputs

| Field | Type | Required | Description |
|---|---|---|---|
| `component_map_path` | path | Yes | Path to `_component-map.json`. |
| `component_library_path` | path | Yes | Path to `_component-library.html` used as the component source. |

## Validation

- [ ] Every listed `markdownFields` value names a prop rendered by that component.
- [ ] Components with writer prose examples in the component library declare `markdownFields`.
- [ ] Components without markdown-bearing props omit `markdownFields` entirely.
- [ ] No component declares `markdownFields: []`.

The positive fixture intentionally keeps the block-populated and container-omitting cases in one component-map file so the validator proves both halves of the rule in the same library context.

## Halt

`MARKDOWN_FIELD_COVERAGE_FAILED: [component id] [reason]`

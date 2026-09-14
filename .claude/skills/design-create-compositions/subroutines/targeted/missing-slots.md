---
name: missing-slots
parent_skill: design-create-compositions
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write composition deliverables
  - key: component_library_path
    type: path
    description: Path to component library directory (_component-library.html + _component-map.json)
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: ia_path
    type: path
    description: Path to IA deliverable (page list, pageType classifications)
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: path
    type: path
    description: Target path under validation.
  - key: spec_path
    type: path
    description: Spec file path for the targeted check.
  optional:
  - key: media_path
    type: path
    description: Path to user-provided photos directory
  - key: mockup_path
    type: path
    description: Path to approved HTML mockup for extracting visual prop decisions (CUSTOM pages only)
  - key: unit_specs_path
    type: path
    description: Path to writer-copy unit specs consumed by the finalize validator to resolve propsSource bindings against canonical_section_props.
---

# Targeted Repair: Missing Slots

A repair unit whose `repair.kind` is `missing_slots`. `repair.items` names the slots the composition is missing; `path` is the existing composition JSON; `spec_path` is the unit spec; `output_path` is where the corrected composition goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the required slot set and canonical order.
2. Add only the slots named in `repair.items`, placed in the contract's canonical order and written to the same standard as the surrounding composition.
3. Change nothing else: no rewrites of existing sections, no reflow, no manifest updates.
4. Write the result to `output_path`.

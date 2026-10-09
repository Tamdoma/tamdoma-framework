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

Image-slot items (`page <page> section <section> slot <slot>: <code>`) are filled from the assignment manifest at `repair.assignment_manifest_path`, never from `suggestion` text. For each item, find the manifest `slots[]` entry matching the item's `page`, `section` and `slot` verbatim.

- CUSTOM-page items: write `{ "slot": <slot>, "media_path": <assigned.source_identity> }` into the named section's `images[]` — creating `images` when absent; `images` supersedes a singular `image` object, which is left untouched.
- TEMPLATE-page items: write nothing into the shared template section. A template slot binds per entity through the manifest entry itself — content extraction resolves each member's `images[]` from the manifest, and one entity's `source_identity` written into the shared section would fan that same photo out to every member. Verify the manifest entry exists and report the assignment in the log.

The `section` name is the section's identity: `consumer`, else the scalar `content_source`/`content_mapping`, else `component`, else `section-<order>`. When no manifest entry matches, the slot stays unfilled and is reported in the log.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the required slot set and canonical order.
2. Add only the slots named in `repair.items`, placed in the contract's canonical order and written to the same standard as the surrounding composition.
3. Change nothing else: no rewrites of existing sections, no reflow, no manifest updates.
4. Write the result to `output_path`.

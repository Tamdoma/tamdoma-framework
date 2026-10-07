---
name: rendered-review
parent_skill: design-create-compositions
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write composition deliverables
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

# Targeted Repair: Rendered Review

A repair unit whose `repair.kind` is `rendered_review`. `repair.items` lists the rendered-site defects flagged by the finished-site review that the composition must fix; each item names the judgment, the route and the captured evidence. `path` is the existing composition JSON; `spec_path` is the unit spec; `output_path` is where the corrected composition goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. Each `repair.items` entry names the action or declaration the review found missing, plus the route and evidence that flagged it.
2. Add or declare only the actions named in `repair.items`, placed to the same standard as the surrounding composition and consistent with its slot and section order.
3. Change nothing else: no rewrites of existing sections, no reflow, no manifest updates.
4. Write the result to `output_path`.

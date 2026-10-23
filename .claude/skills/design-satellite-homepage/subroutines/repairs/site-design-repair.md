---
name: site-design-repair
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Repair an existing saved homepage design against the reasons a binding halt or reviewer recorded.
inputs:
  required:
    - key: spec_path
      type: path
      description: Path of the per-site design spec YAML carrying a repair object.
  optional:
    - key: directions_path
      type: path
      description: The network directions file the spec's direction field derives from.
    - key: network_config_path
      type: path
      description: Network config path carried on the handoff for the directions gate family.
---

# Site Design Repair

Applies only when the spec carries a `repair` object.

Re-read the existing `05-design-system/homepage-design/` files (`manifest.json`, `home.html`, `home.css`, `fonts/`) and the spec fields. The steering input is `repair.reasons`: binding-repair evidence (`binding-repair.json` beside the manifest when present) or reviewer reasons. Apply them to the existing design; everything else in the design stays.

The output contract, the published binding rule, the semantic-carrier rule, the renderer-owned `<head>` statement and the font-fetch step are the same as `units/site-design.md`; follow it.

Write the updated design with `revision: repair.revision`, `repairs_used: 1`, `acceptance: null` in `manifest.json`.

---
name: violations
parent_skill: write-content
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: ia_path
    type: path
    description: Path to IA deliverable (provides structure and page taxonomy)
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory (provides canonical section names and order per template type)
  - key: path
    type: path
    description: Target path under validation.
  - key: spec_path
    type: path
    description: Spec file path for the targeted check.
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from IA)
  - key: business_type
    type: enum
    values:
    - PLB
    - SAB
    - B2B
    - B2C
    - ECOMMERCE
    description: Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (auto-detected from business_type if absent)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon pages (product, category, etc.)
  - key: brand_voice_path
    type: path
    description: Path to brand voice guidelines file
    embed_as: inputs.voice
---

# Targeted Repair: Violations

A repair unit whose `repair.kind` is `violations`. `repair.items` lists the flagged violations (rule and location); `path` is the existing artifact; `spec_path` is the unit spec; `output_path` is where the corrected artifact goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The `source_paths` on the work item, when present, are readable business records: read them whole when a flagged fix needs record facts. Each `repair.items` entry names the flagged rule and its location.
2. Fix only the violations named in `repair.items`, editing only the flagged locations and following `libraries/writer-brief.md`.
3. Change nothing else: no rewrites of unflagged content, no reflow, no manifest updates.
4. Write the result to `output_path`.

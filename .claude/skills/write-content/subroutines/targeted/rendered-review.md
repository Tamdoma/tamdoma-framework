---
name: rendered-review
parent_skill: write-content
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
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

# Targeted Repair: Rendered Review

A repair unit whose `repair.kind` is `rendered_review`. `repair.items` lists the flattened structures the finished-site review flagged on the writer's pages; each item names the judgment, the route and the captured evidence. `path` is the existing artifact; `spec_path` is the unit spec; `output_path` is where the corrected artifact goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. Each `repair.items` entry names the structure that was flattened (table, list or feature row) plus the route and evidence that flagged it.
2. Restore only the structures named in `repair.items` from the flagged evidence, rebuilding the table, list or feature row the prose flattened.
3. Change nothing else: no rewrites of unflagged content, no reflow, no manifest updates.
4. Write the result to `output_path`.

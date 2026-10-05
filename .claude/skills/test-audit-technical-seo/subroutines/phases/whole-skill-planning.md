---
name: phases/whole-skill-planning
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Execute SEO planning from IA into metadata, schema, and optional content-cluster deliverables.
inputs:
  required:
    - key: handoff
      type: object
      description: "Validated handoff-v1 object with scope=planning and ia_path."
    - key: scope
      type: string
      description: "Mode selector; planning path requires scope=planning."
  variants:
    - when:
        scope: planning
      required:
        - key: ia_path
          type: path
          description: "Path to IA deliverable read unconditionally at step P1."
outputs:
  - key: planning_deliverables
    type: path
    description: "SEO planning deliverable directory."
  - key: log_path
    type: path
    description: "Execution log written to handoff output path."
---

# Subroutine: phases/whole-skill-planning

## Purpose

Run the SEO planning path after SKILL.md startup has loaded and validated the handoff.

## Inline Leaf Execution Contract

When this phase selects sibling leaf procedures, read each selected leaf subroutine inline and execute its procedure within this phase:

- Read `subroutines/<partition>/<name>.md`.
- Run the selected leaf steps in order.
- Write outputs to the same `handoff.outputs.log_path`.
- Do not spawn `Agent` against sibling subroutines.
## Planning Mode Process

### P0. Determine Planning Scope

Detect scope from handoff or input (`business_scope`, `business_type`):
- `PLB` or `SAB` → **LOCAL** scope
- `B2B` or `B2C` or `B2B2C` or `D2C` with no product catalog → **NATIONAL** scope
- `D2C` or `marketplace` or `B2B Commerce` with product catalog → **ECOMMERCE** scope

If `business_scope` is explicitly provided, use it directly.

**Hybrid handling:** If `has_ecommerce` is `true` and scope is LOCAL or NATIONAL, additionally execute ecommerce subroutines after the primary scope subroutines. This produces ecommerce schema (Product, Offer) and meta tags for addon product/category pages alongside the primary scope's outputs.

### P1. Read IA Deliverable

Load the information architecture (scope-agnostic):
1. Read `ia_path` (architecture.md)
2. Extract page inventory with URLs and target keywords
3. Identify template types per scope

### P2-P4. Generate Meta Tags + Schema (scope-dispatched)

| Scope | has_ecommerce | Meta Tags Subroutine | Schema Subroutine | Extra |
|-------|--------------|---------------------|-------------------|-------|
| LOCAL | false | `planning/meta-tag-generation` | `planning/schema-recommendation` | — |
| LOCAL | true | `planning/meta-tag-generation` + `planning/ecommerce-meta-tag-generation` | `planning/schema-recommendation` + `planning/ecommerce-schema-recommendation` | — |
| NATIONAL | false | `planning/national-meta-tag-generation` | `planning/national-schema-recommendation` | `planning/content-cluster-mapping` |
| NATIONAL | true | `planning/national-meta-tag-generation` + `planning/ecommerce-meta-tag-generation` | `planning/national-schema-recommendation` + `planning/ecommerce-schema-recommendation` | `planning/content-cluster-mapping` |
| ECOMMERCE | — | `planning/ecommerce-meta-tag-generation` | `planning/ecommerce-schema-recommendation` | — |

Execute the subroutines for the detected scope. Each subroutine contains the full title format tables, meta description patterns, and schema type mappings.

**LOCAL scope additional requirement:** `business_schema_type` must be provided (e.g., Electrician, Dentist) for JSON-LD schema generation.

### P5. Generate Planning Deliverables

Write to `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/`:
- `meta-mapping.md` — Title and description for all pages
- `schema-recommendations.md` — JSON-LD templates per page type
- `content-cluster-map.md` — Pillar-spoke link map (national scope only)

### P6. Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

**See `whole-skill-validation.md` → Output → Planning Mode Deliverables for deliverable format.**

---
name: phases/whole-skill-planning
parent_skill: test-audit-technical-seo
version: "1.0.0"
description: Execute SEO planning from the page plan, wireframes and business records into metadata and schema deliverables.
inputs:
  required:
    - key: scope
      type: string
      description: "Mode selector; planning path requires scope=planning."
  variants:
    - when:
        scope: planning
      required:
        - key: page_plan_path
          type: path
          description: "IA page plan (page-plan.yaml) read at step P1; its routes[] are the planned pages."
        - key: wireframes_path
          type: path
          description: "Wireframes dir, read per route through read-wireframes.ts at step P1."
        - key: business_data_path
          type: path
          description: "Client business folder read at step P1."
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

The route sets the scope:
- `planning-local` → **LOCAL** scope
- `planning-national` → **NATIONAL** scope
- `planning-ecommerce` → **ECOMMERCE** scope

On the `default` route, use `business_scope` (LOCAL, NATIONAL or ECOMMERCE) from the handoff.

**Hybrid handling:** If `has_ecommerce` is `true` and scope is LOCAL or NATIONAL, additionally execute ecommerce subroutines after the primary scope subroutines. This produces ecommerce schema (Product, Offer) and meta tags for addon product/category pages alongside the primary scope's outputs.

### P1. Read The Page Plan, Wireframes And Business Records

1. Read `page_plan_path`. The page set is exactly its `routes[]`, each with `route`, `page_role`, `offices`, `office`, `area`, `services` and `parent`. Plan no page the page plan lacks, and never write sections or slugs.
2. Read each route's view through the shared reader:
   ```bash
   bun .claude/skills/_shared/scripts/read-wireframes.ts --wireframes <wireframes_path> --route <route>
   ```
   It prints JSON with `stem`, `template_type`, `sections`, `page_brief` and `locks`. Exit 1 names a refused layout or route: halt with that line.
3. Read the business records under `business_data_path`. On LOCAL scope, PLB or SAB comes from each office's `offices[].office_type` (`plb` or `sab`) in the page plan.

### P2-P4. Generate Meta Tags + Schema (scope-dispatched)

| Scope | has_ecommerce | Meta Tags Subroutine | Schema Subroutine |
|-------|--------------|---------------------|-------------------|
| LOCAL | false | `planning/meta-tag-generation` | `planning/schema-recommendation` |
| LOCAL | true | `planning/meta-tag-generation` + `planning/ecommerce-meta-tag-generation` | `planning/schema-recommendation` + `planning/ecommerce-schema-recommendation` |
| NATIONAL | false | `planning/national-meta-tag-generation` | `planning/national-schema-recommendation` |
| NATIONAL | true | `planning/national-meta-tag-generation` + `planning/ecommerce-meta-tag-generation` | `planning/national-schema-recommendation` + `planning/ecommerce-schema-recommendation` |
| ECOMMERCE | — | `planning/ecommerce-meta-tag-generation` | `planning/ecommerce-schema-recommendation` |

Execute the subroutines for the detected scope. Each subroutine contains the full title format tables, meta description patterns, and schema type mappings.

**LOCAL scope additional requirement:** `business_schema_type` must be provided (e.g., Electrician, Dentist) for JSON-LD schema generation.

### P5. Generate Planning Deliverables

Write to `/.spec/workspaces/[workspace]/deliverables/testing/seo-planning/[project]/`:
- `meta-mapping.md` — Title, description and H1 for every planned page
- `schema-recommendations.md` — JSON-LD templates per page type, with the `schema-plan:v1` and `schema-sources:v1` blocks

Then check both files:

```bash
bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts --plan <page_plan_path> --wireframes <wireframes_path> --business <business_data_path> --deliverables <deliverable_dir>
```

Exit 0 prints `SEO_PLAN_OK pages=<n>`. Exit 1 prints one `<CODE> <route> <detail>` line per fault (`SEO_PLAN_PAGE_MISSING`, `SEO_PLAN_TITLE_MISSING`, `SEO_PLAN_META_MISSING`, `SEO_PLAN_H1_MISSING`, `SEO_PLAN_SOURCE_MISSING`, `SEO_PLAN_SECTION_MISSING`, `SEO_PLAN_FACT_MISSING`, `SEO_PLAN_FAQPAGE`): repair the named rows or entries and rerun until exit 0. Exit 2 means an unreadable input: halt with its message.

### P6. Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

**See `whole-skill-validation.md` → Output → Planning Mode Deliverables for deliverable format.**

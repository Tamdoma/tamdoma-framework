---
skill: test-audit-technical-seo
status: success
result: DONE
coverage: complete
written: 2
failed: 0
warnings: 0
units: []
inventory:
  - /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md
  - /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md
local_plans:
  - planning/meta-tag-generation
  - planning/schema-recommendation
---

# test-audit-technical-seo: planning-local (spine-local)

## Summary

Ran route `planning-local` (entries `planning/meta-tag-generation`, then `planning/schema-recommendation`) inline for the 4 page-plan routes. Wrote the meta mapping and the schema recommendations with one `schema-plan:v1` block and one `schema-sources:v1` block. Every route's plan `tokens` carries resolved `site-url` and `page-url`, so all template `@id`s and relationships resolve to absolute URLs from route tokens alone.

## Startup

- Handoff `/.spec/workspaces/schema-spine/orchestrator/handoffs/producer-local.json`, `$schema: handoff-v1`, route `planning-local`, scope LOCAL, `has_ecommerce: false`.
- Inputs resolved: page plan (4 routes), wireframes (4 route views via `read-wireframes.ts`, all exit 0), business records `business/info.md`, `business_schema_type: Plumber`.
- Office `harrison` is `office_type: sab`.

## Deliverables

- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md`
- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md`

## Verification

- `meta-plan-summary.js --mapping meta-mapping.md`: 4 records, `plan_violations: []`. Titles 36-59 chars, descriptions 152-156 chars, all unique, every H1 set.
- `check-seo-plan.ts`: `SEO_PLAN_OK pages=4`, exit 0.
- `parseSchemaPlan`: valid, 9 templates, 4 routes. Resolving each bound template's `ids` and `required_relationships` with the route's plan tokens left no bracket literal.

## Decisions

| ID | Decision | Rationale |
|----|----------|-----------|
| D1 | Graph `@id`s use only `[site-url]` and `[page-url]`. | The conformance verifier resolves ids with the plan's route tokens only, and the handoff asks for those two values stamped per route. |
| D2 | `site-url` = `https://spine.example.com/` (trailing slash), `page-url` = each route's full URL. | Gives the canonical `https://spine.example.com/#organization` and avoids a double slash. Source: `business/info.md` website. |
| D3 | `@type` is the literal `Plumber`, not `[Business_Schema_Type]`. | The verifier compares `required_entities` literally against built types. `Plumber` is the handoff `business_schema_type` and the business record value. |
| D4 | `/contact/` (SECONDARY, stem `secondary-contact`) binds `SECONDARY-CONTACT`. | The subroutine documents the contact page as SECONDARY (Contact) with ContactPage. |
| D5 | `/thank-you/` (SECONDARY, stem `secondary`) binds `CUSTOM`. | It is neither About nor Contact. CUSTOM is the documented compact business + WebPage shape, and every route must bind a declared template. |
| D6 | `/services/drain-cleaning/` also stamps `service-name: Drain Cleaning` and `area-name: Harrison`. | Both are route-specific values the producer knows from the page plan `services` and the business service area. |
| D7 | Service `areaServed` `@type` is literal `City` (SERVICE, SERVICE-LOCATION) or `AdministrativeArea` (SERVICE-AREA, COMBO). | Taken from the subroutine's `areaServed` variations table. |
| D8 | BreadcrumbList is not in the plan. | The base template graphs do not carry it, and the plan reader requires `@id` on every graph entity. |
| D9 | Every Target Keyword is `-`. | No route view has a `page_brief` read. |

## Handoff Notes

- Next skill: dev-build-astro.
- Business-wide tokens (`business-name`, `phone`, `street`, `lat`, `opens`, `closes`, and the rest) are not stamped in the plan. They resolve from `business/info.md` through the schema facts file.
- Saturday hours (09:00-14:00) are not in the plan. The base HOME template carries one Monday-Friday `OpeningHoursSpecification`.
- `/thank-you/` should ship `noindex`. It still carries schema because it is a page-plan route.

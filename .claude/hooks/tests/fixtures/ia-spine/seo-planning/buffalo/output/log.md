---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md
  - .spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md
local_plans:
  - planning/meta-tag-generation
  - planning/schema-recommendation
created: 2026-11-23
handoff_id: 2a361435-3829-497c-aef2-c4a20280d0d0
route: planning-local
---

# Execution Log: test-audit-technical-seo (seo-planning, buffalo)

## Summary

Planned title, meta description, H1 and JSON-LD schema for all 42 routes in the page plan (LOCAL scope, route `planning-local`). The route carried two targets, run inline in order: `planning/meta-tag-generation`, then `planning/schema-recommendation`. The final check passed: `check-seo-plan.ts` printed `SEO_PLAN_OK pages=42` and exited 0.

```yaml
execution_log_entry:
  chosen_plan: ["planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "route planning-local carries these two targets in this order"
```

Inputs read:
- Handoff `/.spec/workspaces/website/orchestrator/handoffs/seo-planning.json` (`$schema: handoff-v1`, scope `planning`)
- Page plan: 42 routes (1 HOME, 1 LOCATION, 16 SERVICE-AREA, 12 SERVICE, 12 SERVICE-LOCATION)
- Wireframe views: all 42 routes read through `read-wireframes.ts`, all exit 0
- Business records: `locations/buffalo-ny/info.md`, `locations/buffalo-ny/geo-areas.md`, `facts/trust.yaml`, `facts/gbp-profiles.yaml`, `facts/market.yaml`, `services/*.md`

## Deliverables

| File | Content |
|------|---------|
| `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md` | Quick reference table, page-by-page rows, script-built Summary for 42 routes |
| `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md` | 9 JSON-LD templates, one `schema-plan:v1` block binding 42 routes, one `schema-sources:v1` block |

Meta summary (`meta-plan-summary.js`): 42 records, titles 48-60 chars, descriptions 150-160 chars, 42 unique titles, 42 unique descriptions, 42 unique H1s, `plan_violations: []`.

## Decisions

1. **Brand name:** The business records have no business-name record. Titles use `Buffalo Exterminators`, taken from the domain `buffaloexterminators.com` that every location and service record cites as its source. The schema keeps `[Business Name]` as a token.
2. **Schema type:** `HomeAndConstructionBusiness` from the handoff. Schema.org has no pest control subtype, so this is the most specific valid type.
3. **Target keyword:** Read from each view's `page_brief.evidence.read.query`. Facts-only views (16 geo areas, `/flies`, `/flies/buffalo-ny`, `/ticks`, `/ticks/buffalo-ny`) show `-`.
4. **SERVICE vs SERVICE-LOCATION:** Both target Buffalo. Hub titles lead with the service and its scope. Buffalo pages lead with the service plus "Buffalo, NY". H1s follow each hero `heading_directive` (for example wasps name wasps, hornets and yellow jackets, rodents name mice and rats).
5. **Description claims:** Only record-backed claims are used: licensed and insured, onsite inspection, custom treatment plan, free estimate (`facts/trust.yaml`), office at 567 Exchange St and phone (716) 800-2847 (`locations/buffalo-ny/info.md`). The LOCATION description names wasp removal per the `services-grid` lock.
6. **Template graphs:** Copied from the subroutine's own examples with `[Business_Schema_Type]`, `[PageType]` and `[AreaType]` replaced by literal types. SERVICE-AREA-COMBO uses `[County 1]`/`[County 2]` tokens instead of the example's literal county names. BreadcrumbList is kept out of the machine plan because it has no `@id`, which the plan reader requires.
7. **Route tokens:** Set where known: `location`, `service-name`, `area-name`. Per-page URL tokens (`service-url`, `location-url`, `current-url`) stay unbound because the deploy origin is set at build time.
8. **Sources:** Organization entities cite `locations/buffalo-ny/info.md`. Service entities cite `service-intro` (SERVICE, SERVICE-LOCATION) or `services-grid` (SERVICE-AREA). LOCATION cites `location-details` and `hero`. HOME webpage cites `hero`.

## Handoff Notes

- **Next skill:** dev-build-astro
- **Confirm brand:** `Buffalo Exterminators` comes from the domain, not a name record. Add a business-name record or confirm the brand before build.
- **Missing schema facts:** geo coordinates, email, opening hours, sameAs profiles, price range, logo and business description are not in the business records. These tokens stay unresolved until records exist.
- **PLB with SERVICE-AREA pages:** The page plan puts 16 SERVICE-AREA pages under the PLB Buffalo office. They are bound to SERVICE-AREA as their views name.
- **No About or Contact routes** exist in the page plan, so none are mapped.

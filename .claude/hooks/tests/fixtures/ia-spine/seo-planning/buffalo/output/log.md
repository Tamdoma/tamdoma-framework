---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md
  - /.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md
local_plans:
  - phases/whole-skill-planning
  - planning/meta-tag-generation
  - planning/schema-recommendation
---

# test-audit-technical-seo: buffalo SEO planning

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-planning", "planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "Route planning-local with no entries; scope=planning maps to whole-skill-planning, LOCAL scope without ecommerce runs the local meta and schema subroutines."
```

## Summary

Planned the title, meta description, H1 and JSON-LD schema for all 42 routes in the page plan: 1 HOME, 17 LOCATION (Buffalo office page plus 16 geo-area pages), 12 SERVICE and 12 SERVICE-LOCATION. Each route's template type, sections and target keyword came from `read-wireframes.ts`. Business values came from `/.spec/shared/business/`.

Checks:
- `check-seo-plan.ts` printed `SEO_PLAN_OK pages=42` (exit 0).
- `meta-plan-summary.js` returned 42 plan records and no `plan_violations`. Titles are 45-60 chars, descriptions 151-160 chars. All titles and descriptions are unique and every route has an H1.
- All 12 fenced JSON blocks in `schema-recommendations.md` parse. `inject-schema-facts.ts` resolved the plan against a test facts file for every route.

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md`: Summary table from `meta-plan-summary.js`, Quick Reference Table and page-by-page rows for 42 routes.
- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md`: JSON-LD per template type, one `schema-plan:v1` block (scope `local`, `schema-recommendation@1.0.3`, 9 templates, 42 route bindings) and one `schema-sources:v1` block.

## Decisions

1. **Brand name.** No business record holds the business name. Titles use "Buffalo Exterminators", taken from the client domain buffaloexterminators.com that every business record cites. Schema leaves `[Business Name]` as a token for the builder.
2. **Schema type.** Used the handoff's `HomeAndConstructionBusiness`. Schema.org has no pest-control subtype.
3. **Geo-area LOCATION pages.** The 16 geo pages have no office of their own. All 17 LOCATION routes bind the branch to the Buffalo office through the stamped token `location-url` = `https://buffaloexterminators.com/locations/buffalo-ny/` (from `locations/buffalo-ny/info.md`). This avoids a fake branch per town.
4. **Token spelling.** Graphs use `[site-url]` and `[page-url]`, which the builder's token table resolves. Per-route stamps are limited to route-specific values plus `business-schema-type`. Business-wide facts (phone, address) are left to the builder's business-data step so a record update is not overridden by a stale stamp.
5. **SERVICE vs SERVICE-LOCATION.** Both pages of a pest target the same read query in Buffalo. SERVICE titles lead with the treatment ("Bed Bug Treatment & Removal"). SERVICE-LOCATION titles lead with the query plus "Buffalo, NY".
6. **Claims.** Descriptions only use recorded facts: state-certified and licensed, insured, free estimate with a customized plan after an onsite inspection, the office address and the phone 716-800-2847. Termite control is not mentioned (page-plan lock dropped as not_offered).
7. **Target keyword.** /flies, /flies/buffalo-ny, /ticks and /ticks/buffalo-ny are facts-only views with no read, so their Target Keyword is `-`.
8. **BreadcrumbList and FAQPage.** BreadcrumbList is documented as a same-graph addition but is not in the machine plan graphs, because the subroutine examples do not carry it. No FAQPage is planned.

## Handoff Notes

- Next skill: dev-build-astro.
- Add a business-name record before build. The organization `name` is a required LocalBusiness property and the titles assume "Buffalo Exterminators".
- No records exist for geo coordinates, opening hours, email, social profiles, price range, logo or business description. The builder must omit those optional properties, not emit residual tokens.
- `location-url` is stamped with the production domain. On a non-production `site`, the branch `@id` domain will differ from `[site-url]`.

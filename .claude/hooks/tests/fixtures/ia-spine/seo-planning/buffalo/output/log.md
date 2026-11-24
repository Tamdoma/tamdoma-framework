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
---

# Execution Log: test-audit-technical-seo, buffalo SEO planning

## Summary

Route `planning-local` ran its two targets in order: `planning/meta-tag-generation`, then `planning/schema-recommendation`. Scope is LOCAL. `has_ecommerce` is not set, so no ecommerce subroutines ran.

The page plan has 42 routes: 1 HOME, 1 LOCATION, 16 SERVICE-AREA, 12 SERVICE, 12 SERVICE-LOCATION. Every route's view was read through `read-wireframes.ts` with no refusals. Both deliverables were written and checked.

- `check-seo-plan.ts`: `SEO_PLAN_OK pages=42` (exit 0).
- `meta-plan-summary.js`: 42 records, `plan_violations` empty. Longest title is 60 characters. Descriptions are 151 to 160 characters.
- `parseSchemaPlan`: valid. 9 templates, 42 route bindings.

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md`: title, meta description and H1 for all 42 routes.
- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md`: JSON-LD templates, one `schema-plan:v1` block and one `schema-sources:v1` block.

## Decisions

- D1 Brand name: no business record holds a business name. Titles use "Buffalo Exterminators", taken from the `buffaloexterminators.com` domain in `locations/*/info.md`. The schema keeps `[Business Name]` as a token.
- D2 Organization address and geo: the organization entity carries the Buffalo office (`locations/buffalo-ny/info.md`). Its coordinates exist in `facts/office-coordinates.yaml`. HOME, LOCATION, SERVICE and SERVICE-LOCATION routes bind their base templates with `lat` 42.8754464 and `long` -78.8559144. No `-NO-GEO` template was needed.
- D3 Geo-area pages: the 16 Buffalo-office geo-area routes have view `template_type: SERVICE-AREA`. They bind SERVICE-AREA (no `geo`, `areaServed` AdministrativeArea) even though the office is `plb`.
- D4 Token spelling: graphs use `[site-url]` and `[page-url]`, the aliases from the kit and machine-plan spec, because dev-build-astro supplies `site-url`. Each route stamps `site-url`, `page-url` (with trailing slash), `service-name`, `area-name` and `location` where they apply.
- D5 `@type`: `HomeAndConstructionBusiness`, as the handoff sets it.
- D6 BreadcrumbList is left out, because base templates A to D do not carry it.
- D7 Target Keyword: the view's `page_brief.evidence.read.query`. It is `-` for the facts-only routes (16 geo areas, `/flies`, `/flies/buffalo-ny`, `/ticks`, `/ticks/buffalo-ny`).
- D8 H1 families (geo_area, service, city_service): each member uses its own sentence form. Every qualifier comes from `facts/trust.yaml`, `facts/market.yaml`, `facts/gbp-profiles.yaml`, `locations/buffalo-ny/*` or `facts/local.md`.
- D9 Termite control: the location wireframe dropped this lock as `not_offered`. No title, description or H1 mentions it.

```yaml
execution_log_entry:
  chosen_plan: ["planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "Resolved route planning-local carries these two targets; executed in array order."
```

## Handoff Notes

- R1 The HOME graph lists `[Business description]`, `[Email]`, `[Opens]`/`[Closes]`, `[Facebook_URL]`, `[Instagram_URL]`, `[Price Range]` and `[Logo_URL]`. No business record supplies any of them. `verify-schema-conformance.js` treats every graph property as required, so the build must supply these values or HOME will fail conformance.
- R2 `[15-20 word declarative description]` on Service entities has no record source. The build must write it for each service and geo-area route.
- R3 The brand "Buffalo Exterminators" (D1) should be confirmed before build, or added as a business record.
- Next skill: dev-build-astro.

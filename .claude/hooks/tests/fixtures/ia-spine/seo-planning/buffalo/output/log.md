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

# Execution Log: test-audit-technical-seo (seo-planning, buffalo)

## Summary

Planned the title, meta description, H1 and JSON-LD binding for all 42 routes in the page plan (1 HOME, 17 LOCATION, 12 SERVICE, 12 SERVICE-LOCATION). The route `planning-local` carries two targets, run inline in order: `planning/meta-tag-generation`, then `planning/schema-recommendation`.

Final check:

```text
$ bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts --plan .spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml --wireframes .spec/workspaces/website/deliverables/architecture/wireframes/buffalo/ --business .spec/shared/business/ --deliverables .spec/workspaces/website/deliverables/testing/seo-planning/buffalo/
SEO_PLAN_OK pages=42
```

`meta-plan-summary.js` output: 42 plan records, `plan_violations: []`, titles 48-59 chars, descriptions 150-160 chars. The schema plan parses through `parseSchemaPlan` with 9 templates and 42 route bindings.

```yaml
execution_log_entry:
  chosen_plan: ["planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "Resolved route planning-local lists these targets; executed in array order."
```

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md`: title, description and H1 for 42 routes, Summary table built from `meta-plan-summary.js` output.
- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md`: 9 templates, one `schema-plan:v1` block, one `schema-sources:v1` block.

## Decisions

- D1 Brand name: the business records hold no business name. Titles use "Buffalo Exterminators", taken from the business's own domain (buffaloexterminators.com), which every record cites as its source. Schema keeps `[Business Name]` as a token.
- D2 Title separator: ` - `. A ` | ` separator breaks the markdown table parser in `meta-mapping.js`, which then reads every row as a duplicate.
- D3 Description claims: only record-backed facts are used: licensed and insured, free estimate after an onsite inspection with a customized plan (`facts/trust.yaml`), Buffalo office address and phone (`locations/buffalo-ny/info.md`). No same-day, 24/7, years-in-business or guarantee wording beyond the records.
- D4 Geo-area descriptions say service comes from Buffalo Exterminators and never claim an office in the area. They name the two top-ordered services in the plan (bed bugs, rodents).
- D5 Schema type: `HomeAndConstructionBusiness` from the handoff. Schema.org has no pest control subtype beneath it.
- D6 URL tokens: `[site-url]` for the homepage base and `[page-url]` for the current route, replacing the subroutine's `[Home_URL]`, `[Service_URL]`, `[Location_URL]` and `[Current_URL]`. The kit's `/services/[service-slug]` paths do not match the page plan's routes.
- D7 Stamped route tokens: `site-url` = `https://buffaloexterminators.com/` (from the location page URLs in the records), `page-url`, `location` (`Buffalo`), `service-name`, `area-name` (`Buffalo`). Route keys use the trailing-slash form that the build's `fileRoute` emits.
- D8 BreadcrumbList is left out of the plan graphs. The subroutine's per-template examples do not carry it, and its example has no `@id`, which the plan reader requires.
- D9 Sources: organization entities cite `locations/buffalo-ny/info.md`. Service entities cite `service-intro`, location entities cite `location-details`, and WebPage entities cite `hero`.

## Handoff Notes

- Confirm the brand name "Buffalo Exterminators" before build. It is derived from the domain, not from a business record.
- These records are missing: geo coordinates, opening hours, email, logo, sameAs profiles, price range, business description. The build must omit those optional properties or the records must be added first.
- The 16 geo-area routes bind LOCATION because their `template_type` is LOCATION. Each one emits a branch entity at the Buffalo office address under its own `@id`. A geo-area template (compact organization + WebPage + `areaServed`) would fit them better.
- /flies, /flies/buffalo-ny, /ticks and /ticks/buffalo-ny have no Google read, so their Target Keyword is `-`.
- The Buffalo landing page lock "Termite control service" was dropped as not offered (wireframe waiver), and no meta text mentions termites.
- Next skill: dev-build-astro.

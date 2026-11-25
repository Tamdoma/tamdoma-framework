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
  - phases/whole-skill-planning
  - planning/meta-tag-generation
  - planning/schema-recommendation
---

# test-audit-technical-seo: buffalo SEO planning

## Summary

Planned the title tag, meta description, H1 and JSON-LD binding for all 42 page-plan routes (1 HOME, 1 LOCATION, 12 SERVICE, 12 SERVICE-LOCATION, 16 SERVICE-AREA) on the `planning-local` route with `business_schema_type: HomeAndConstructionBusiness`.

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-planning"]
  rationale: "Handoff carries no route targets; scope=planning on route planning-local selects LOCAL whole-skill planning, which runs planning/meta-tag-generation and planning/schema-recommendation inline (has_ecommerce not set)."
```

Checks run:
- `node .claude/skills/test-verify/scripts/meta-plan-summary.js --mapping meta-mapping.md`: 42 plan records, `plan_violations: []`. The meta-mapping `## Summary` table is built from this output.
- `bun .claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts ...`: `SEO_PLAN_OK pages=42`, exit 0.
- `inject-schema-facts.ts` dry run with a minimal facts file parsed the plan and resolved route tokens (Service `@id`, `areaServed`, `geo`) as expected.

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md`: 42 rows, every title unique, every description unique and 152-160 characters, every H1 unique.
- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md`: per-template JSON-LD examples, one `schema-plan:v1` block (9 templates, 42 route bindings) and one `schema-sources:v1` block.

## Decisions

1. Titles: every page is local commercial, so each title is `[keyword words] - [place] - Call Us Today!`. Region keyword pages (home and the 12 service hubs, keyword `... western new york`) use `Western New York`. City and area pages use `City, NY`. `Call Us Today!` is the one site-wide ending.
2. H1s are written per family (12 service hubs, 12 Buffalo service pages, 16 geo-area pages) with a different sentence form for each member. Every qualifier comes from a record: state-certified, licensed and insured (`facts/trust.yaml`), 100% service commitment, free estimate with a customized treatment plan after an onsite inspection, the Exchange St office and phone (`locations/buffalo-ny/info.md`), the three offices (`facts/gbp-profiles.yaml`), wasp removal (Buffalo GBP category), the geo-area towns and the 12 service records.
3. Brand: no business record states the business name. No title or description uses it, and `business-name` stays a schema token for the build to fill.
4. Schema geo office: the organization carries the Buffalo office address. Its `facts/office-coordinates.yaml` row has coordinates, so HOME, LOCATION, SERVICE and SERVICE-LOCATION routes bind base templates with `lat` 42.8754464 and `long` -78.8559144. No `-NO-GEO` template is emitted.
5. SERVICE-AREA is bound to the 16 geo-area routes because their route views name that template, although the Buffalo office is `plb`. These routes carry no `geo`.
6. `areaServed`: SERVICE and SERVICE-LOCATION use `City` "Buffalo" per the subroutine's variation table. SERVICE-AREA uses `AdministrativeArea` with the page's area name.
7. Route tokens set: page URLs on `https://buffaloexterminators.com` (the site named in `locations/*/info.md`), service and area names from the page plan, and a 15-20 word Service description built from record facts only. Site-wide tokens come from the build's facts file.
8. Sources: organization cites `locations/buffalo-ny/info.md`. WebPage entities cite `hero`, the branch entity cites `location-details`, Service entities cite `service-intro` (service pages) or `hero` (geo-area pages).
9. `HomeAndConstructionBusiness` kept as given. Schema.org has no pest control subtype under it.
10. BreadcrumbList is documented but kept out of the machine plan because it carries no `@id`.

## Handoff Notes

- Next skill: dev-build-astro.
- The HOME graph keeps `description`, `email`, `openingHoursSpecification`, `sameAs`, `priceRange` and `logo` as the template defines them. No business record backs any of these values, and none records the business name. The build must source each one or the schema conformance check will report the unresolved token.
- Phone in descriptions is the Buffalo office number (716) 800-2847.
- If the new site is not served from `https://buffaloexterminators.com`, the `service-url` and `location-url` route tokens in the plan must change with it.

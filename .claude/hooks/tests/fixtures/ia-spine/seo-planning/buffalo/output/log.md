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

Planned the title tag, meta description, H1 and JSON-LD schema for all 42 routes in the page plan on the `planning-local` route (LOCAL scope, no ecommerce addon). The planning check `check-seo-plan.ts` printed `SEO_PLAN_OK pages=42` and exited 0. `meta-plan-summary.js` reported no plan violations.

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-planning", "planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "Handoff scope=planning on route planning-local selects the whole-skill planning phase with the local meta and schema subroutines."
```

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/meta-mapping.md`: 42 rows, each with title, description (150-160 characters), H1 and target keyword. All titles, descriptions and H1s are distinct.
- `/.spec/workspaces/website/deliverables/testing/seo-planning/buffalo/schema-recommendations.md`: one schema plan block and one sources block. 42 routes bound: HOME 1, LOCATION 1, SERVICE-AREA 16, SERVICE 12, SERVICE-LOCATION 12.

## Decisions

1. Commercial titles use `[keyword words] - [place] - Call Us Today!` on all 42 pages. Region keywords keep `Western New York` in full so every keyword word appears in the title. City and area keywords use `City, NY`.
2. Every description and H1 qualifier comes from `facts/trust.yaml`, `locations/buffalo-ny/*.md` or `facts/local.md`. No property types, response times, reviews or brand name are claimed.
3. H1s are written per family (home, location, 16 geo areas, 12 region services, 12 Buffalo services) with a different sentence form for each member.
4. Schema type is `HomeAndConstructionBusiness` from the handoff. Schema.org has no pest-control subtype.
5. The organization entity carries the Buffalo office address. That office has coordinates, so all geo-bearing routes bind base templates and no `-NO-GEO` variant is emitted.
6. The 16 geo-area routes bind SERVICE-AREA because their wireframe views name that template type, although the office is PLB.
7. Plan graphs copy the subroutine's templates verbatim, with `HomeAndConstructionBusiness` in place of `[Business_Schema_Type]`. BreadcrumbList is left out because its example has no `@id`.
8. Page URL tokens (`service-url`, `location-url`, `current-url`) are not set, because the build's trailing-slash policy decides their exact form.

## Handoff Notes

- Next skill: dev-build-astro.
- Missing business records: business name, business description, email, opening hours, Facebook and Instagram URLs, price range and logo URL. The HOME graph requires them. Add them through admin-add-business-records before the build, or the build will carry unresolved tokens.
- The 12 region service routes leave `area-name` unset, because Western New York is not a City.

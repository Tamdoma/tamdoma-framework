---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md
  - /.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md
local_plans:
  - phases/whole-skill-planning
  - planning/meta-tag-generation
  - planning/schema-recommendation
---

# test-audit-technical-seo: producer-local (2026-11-24)

## Summary

Planning-local run for spine-local. The page plan has 4 routes: `/` (HOME), `/services/drain-cleaning/` (SERVICE), `/contact/` (SECONDARY, stem secondary-contact) and `/thank-you/` (SECONDARY, stem secondary). Both deliverables were written and `check-seo-plan.ts` printed `SEO_PLAN_OK pages=4` (exit 0).

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-planning", "planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "Route planning-local carries no entries; scope=planning selects whole-skill-planning, LOCAL scope with has_ecommerce=false selects the local meta and schema leaves."
```

## Deliverables

- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md`: title, description and H1 for all 4 routes. `meta-plan-summary.js` reported `plan_violations: []`. Titles are 47-60 chars, descriptions 154-159 chars.
- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md`: human JSON-LD examples, one `schema-plan:v1` block and one `schema-sources:v1` block.

## Decisions

1. Office geo: the `harrison` row in `facts/office-coordinates.yaml` is `coordinates: null`, so every route binds a `-NO-GEO` template (HOME-NO-GEO, SERVICE-NO-GEO, SECONDARY-CONTACT-NO-GEO, SECONDARY-NO-GEO). `lat`/`long` are not in `tokens`. The latitude/longitude lines in `business/info.md` were not used because the subroutine names the coordinates file as the geo source.
2. Token stamping: every route's `tokens` sets `site-url` = `https://spine.example.com/` and `page-url` = the route's absolute URL. Verified through `inject-schema-facts.ts` with empty facts: all bound `@id` values resolve with no bracket left. `/services/drain-cleaning/` also sets `service-name`, `area-name` and the Service description token.
3. Token spelling: graphs use `[site-url]` for the homepage URL and `[page-url]` for page-specific ids. With `site-url` ending in `/`, `[site-url]#organization` resolves to `https://spine.example.com/#organization`, which matches the verifier's default site-url.
4. `/thank-you/` has template_type SECONDARY but is neither About nor Contact. It binds a `SECONDARY` template (Template D graph, compact organization + WebPage), plus its `-NO-GEO` variant.
5. BreadcrumbList is left out of all graphs. The base examples A-D do not carry it, and it has no `@id`, which the plan reader requires.
6. Target Keyword is `-` on every route because no view has a `page_brief` read.

## Handoff Notes

- Next: dev-assemble-batch reads `schema-recommendations.md`. Business-wide tokens (name, phone, address, email, hours, social, logo, price range, description) must come from downstream facts built from `business/info.md`.
- The HOME template has one Monday-Friday hours row. The Saturday 09:00-14:00 hours in `business/info.md` have no row.
- The `/thank-you/` reply window in its meta description comes from the business hours. No record gives a faster reply time.

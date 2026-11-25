---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md
local_plans:
  - phases/whole-skill-planning
  - planning/meta-tag-generation
  - planning/schema-recommendation
---

# test-audit-technical-seo: producer-local (planning-local)

## Summary

Planned title tags, meta descriptions, H1s and JSON-LD schema for the 4 routes of the spine-local page plan (LOCAL scope, SAB, `Plumber`, no ecommerce). `check-seo-plan.ts` returned `SEO_PLAN_OK pages=4` (exit 0). `meta-plan-summary.js` returned no `plan_violations`.

```yaml
execution_log_entry:
  chosen_plan: ["phases/whole-skill-planning", "planning/meta-tag-generation", "planning/schema-recommendation"]
  rationale: "Route planning-local carries no entries; scope=planning selects whole-skill-planning, LOCAL with has_ecommerce=false selects the local meta and schema leaves."
```

## Deliverables

- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/meta-mapping.md`
- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-local/schema-recommendations.md`

## Decisions

1. Route bindings: `/` to `HOME-NO-GEO`, `/services/drain-cleaning/` to `SERVICE-NO-GEO`, `/contact/` (stem secondary-contact) to `SECONDARY-CONTACT-NO-GEO`, `/thank-you/` to `SECONDARY-OTHER-NO-GEO`. All are `-NO-GEO` because office `harrison` has `coordinates: null`. `lat`/`long` are not plan tokens.
2. `/thank-you/` has view `template_type: SECONDARY` and is neither About nor Contact. The local subroutine documents no such variant, so it uses `SECONDARY-OTHER`: the documented Page template (D) with `@type: WebPage`. The name follows the national subroutine's `SECONDARY-OTHER`.
3. Per the handoff objective, every route's `tokens` stamp `site-url` = `https://spine.example.com/` (from `business/info.md` `website`, trailing slash to match the verifier's `new URL('/', site)` default) and `page-url` = the route on that origin. Injecting with empty facts showed no `[site-url]` or `[page-url]` literal left in any bound graph.
4. The service route also stamps `service-name`, `area-name` and its Service description. Business-wide tokens (name, phone, address, hours, sameAs, logo) are left to build facts.
5. Bracket URL tokens use `[site-url]` for the homepage base and `[page-url]` for the current page, per the subroutine's machine-plan spelling. The subroutine's literal combo counties (Travis/Williamson) are tokenized as `[Area Name 1]`/`[Area Name 2]`.
6. BreadcrumbList is not in plan graphs: the base examples do not carry it inline and the reader requires an `@id`.
7. Titles: commercial routes use `[keyword] - Harrison, OH - Call Us Today!`. Contact and thank-you use `[headline] - Spine Plumbing Co`. The thank-you title and H1 state the outcome.

## Handoff Notes

- R1: Stamped `site-url`/`page-url` win over build facts in `inject-schema-facts.ts` and `verify-schema-conformance.js`. A build on a non-production origin will still emit `https://spine.example.com/` ids.
- R2: The HOME template has one Monday-Friday hours slot. Saturday 09:00-14:00 from `business/info.md` is not represented.
- Next skill: dev-build-astro.

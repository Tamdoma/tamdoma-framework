---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/testing/seo-planning/national/meta-mapping.md
  - .spec/workspaces/website/deliverables/testing/seo-planning/national/schema-recommendations.md
local_plans: []
---

# test-audit-technical-seo: national SEO planning

## Summary

Planned the title tag, meta description, H1 and JSON-LD for both page-plan routes (`/`, `/solutions/payroll-processing`) on the `planning-national` route. `check-seo-plan.ts` exits 0 with `SEO_PLAN_OK pages=2`. `meta-plan-summary.js` reports no plan violations.

Dispatch: route `planning-national` carries entries `planning/national-meta-tag-generation` then `planning/national-schema-recommendation`. Both ran inline in that order, with no local planning.

## Inputs

- Handoff: `/.spec/workspaces/website/orchestrator/handoffs/seo-planning.json` (`handoff-v1`)
- Page plan: 2 routes, keywords `payroll services for small business` (HOME) and `payroll processing services` (SOLUTION)
- Wireframes: both routes read through `read-wireframes.ts`, exit 0 (stems `home`, `solution`)
- Business records: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `industries/*`, `solutions/*`

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/national/meta-mapping.md`
- `/.spec/workspaces/website/deliverables/testing/seo-planning/national/schema-recommendations.md`

## Decisions

1. Titles follow the national commercial form `[keyword] - Ledgerline Payroll`, keyword words in plan order, no place.
2. Descriptions carry no place words, though the business serves New York, New Jersey and Pennsylvania. Lengths are 159 and 156.
3. H1 qualifiers come only from records: IRS reporting agent (`facts/trust.yaml`) for home, pay schedules and direct deposit (`solutions/payroll-processing.md`) for the solution page.
4. SOLUTION uses SoftwareApplication (B2B, software per `business/info.md`) linked by `publisher`, with no `offers` because no record gives a price.
5. BreadcrumbList is on every page, one item on home. Inner breadcrumbs have two items because `/solutions` is not a planned route.
6. WebSite has no SearchAction because nothing shows site search. No FAQPage.
7. The machine plan declares all nine national template types. Only HOME and SOLUTION are bound.

## Handoff Notes

- Next skill: dev-build-astro.
- `logo-url` and `social-urls` have no business record. The build must supply them or drop `logo` and `sameAs`.
- `site-url` is unknown. `current-url` derives from it at build.

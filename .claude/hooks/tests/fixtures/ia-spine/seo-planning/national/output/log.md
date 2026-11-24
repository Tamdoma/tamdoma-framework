---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/testing/seo-planning/national/meta-mapping.md
  - .spec/workspaces/website/deliverables/testing/seo-planning/national/schema-recommendations.md
local_plans:
  - planning/national-meta-tag-generation
  - planning/national-schema-recommendation
---

# Execution Log: test-audit-technical-seo, national SEO planning

## Summary

Planned the title, meta description, H1 and JSON-LD schema for both page plan routes (`/` HOME, `/solutions/payroll-processing` SOLUTION) for Ledgerline Payroll, a B2B payroll and HR software company. `check-seo-plan.ts` printed `SEO_PLAN_OK pages=2` (exit 0). `meta-plan-summary.js` returned no `plan_violations`.

Dispatch: route `planning-national` carries two entries, run inline in order: `planning/national-meta-tag-generation`, then `planning/national-schema-recommendation`. No local planning.

Startup: handoff `/.spec/workspaces/website/orchestrator/handoffs/seo-planning.json` validated as `handoff-v1`. All three input paths exist. Both routes read through `read-wireframes.ts` with exit 0.

## Deliverables

| File | Content |
|------|---------|
| `/.spec/workspaces/website/deliverables/testing/seo-planning/national/meta-mapping.md` | Title (56, 58 chars), description (158, 153 chars) and H1 for 2 routes, plus the script-built Summary table |
| `/.spec/workspaces/website/deliverables/testing/seo-planning/national/schema-recommendations.md` | Prose for HOME and SOLUTION, one `schema-plan:v1` block with all 9 national templates and 2 route bindings, one `schema-sources:v1` block |

## Decisions

1. Scope is NATIONAL from the route `planning-national`. No ecommerce subroutines ran: the route lists none and the handoff carries no `has_ecommerce`.
2. Target keyword for both routes is `payroll services for small business`, the page brief read query, per the subroutine rule. The solution page title and H1 lead with "payroll processing", the page plan keyword, to keep the two pages distinct.
3. No state names in titles, descriptions or H1s. The New York, New Jersey and Pennsylvania service area is a geographic modifier, which national scope bans.
4. Every claim in descriptions comes from records: IRS reporting agent and penalty guarantee (`facts/trust.yaml`), pay schedules and direct deposit (`solutions/payroll-processing.md`), tax filing (`solutions/payroll-tax-filing.md`). CTA is the demo, the site's primary conversion.
5. SOLUTION uses SoftwareApplication (B2B software per `business/info.md` and `facts/market.yaml`). It carries no `offers` because no record gives a price.
6. WebSite on HOME has no SearchAction because nothing describes site search.
7. BreadcrumbList is on every template. The SOLUTION trail is Home > page because `/solutions` (the `tree_parent`) is not a planned route.
8. No FAQPage on HOME despite its `faq` section. FAQ rich results stopped 2026-05.

## Handoff Notes

- Next skill: dev-build-astro.
- No business record gives the site URL, logo URL or social profile URLs. The tokens `[site-url]`, `[current-url]`, `[logo-url]` and `[social-urls]` need values before build. Drop `sameAs` if the client has no social profiles.
- Add `offers` to the SOLUTION SoftwareApplication once a price record exists.

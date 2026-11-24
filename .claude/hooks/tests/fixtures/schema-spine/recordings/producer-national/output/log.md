---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/meta-mapping.md
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/schema-recommendations.md
local_plans:
  - planning/national-meta-tag-generation
  - planning/national-schema-recommendation
---

# test-audit-technical-seo: producer-national

## Summary

Handoff `schema-spine-producer-national` (handoff-v1, route `planning-national`, scope `planning`, NATIONAL, B2B, no ecommerce). The route carried two targets, run inline in order: `planning/national-meta-tag-generation`, then `planning/national-schema-recommendation`. Four page-plan routes were planned: `/`, `/platform/`, `/about/`, `/contact/`. All four wireframe views read with exit 0.

Final check: `check-seo-plan.ts` printed `SEO_PLAN_OK pages=4` (exit 0). `meta-plan-summary.js` returned `plan_violations: []`. `inject-schema-facts.ts` with an empty facts map resolved every route graph with zero bracket tokens left.

## Deliverables

- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/meta-mapping.md`: title, description (159-160 chars) and H1 for 4 routes, plus the script-built Summary table.
- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-national/schema-recommendations.md`: JSON-LD per national template type, one `schema-plan:v1` block (scope `national`, `producer_revision` `national-schema-recommendation@1.0.2`, 9 templates, 4 bound routes) and one `schema-sources:v1` block.

## Decisions

1. Route tokens: every bound route stamps resolved values for every token its template uses (`site-url` `https://spine.example.com/`, `page-url` the absolute route URL, plus business name, logo, social, solution, phone and email values from `business/info.md`). This meets the objective that no bracket literal reaches downstream checks.
2. The current-page token is `[page-url]`, as the handoff objective names it, in place of the subroutine's `[Current_URL]` spelling.
3. `/about/` and `/contact/` both have view `template_type` SECONDARY. They bind SECONDARY-ABOUT and SECONDARY-CONTACT by page-plan `page_type` (ABOUT, CONTACT) and view stem.
4. SOLUTION uses SoftwareApplication (B2B SaaS) with `applicationCategory: BusinessApplication` and `brand` pointing at the Organization. `offers` is left out because no business record gives a price.
5. HOME carries no SearchAction (no record shows site search) and a one-item BreadcrumbList to keep breadcrumbs on every page.
6. Title tags: home and platform are national commercial (`keyword - brand`). About and contact are non-commercial (`page name - brand`). Each holds every plan keyword word.
7. Sources: the Organization and WebSite cite `business/info.md`. WebPage and BreadcrumbList cite the route's first section. SoftwareApplication cites `feature-grid`.

## Handoff Notes

- Next skill: dev-build-astro (meta-mapping to dev-extract-batch, schema-recommendations to dev-assemble-batch).
- Unbound templates (INDUSTRY, RESOURCE, CASE-STUDY, PRICING, SECONDARY-OTHER) are declared per the subroutine and carry unresolved tokens until a route binds them.
- Only `business/info.md` exists under the business folder. No founding date or leader names exist for the about page sections.

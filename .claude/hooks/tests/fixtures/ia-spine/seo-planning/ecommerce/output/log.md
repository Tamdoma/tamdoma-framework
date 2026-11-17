---
skill: test-audit-technical-seo
phase: seo-planning
scope: planning
status: success
result: DONE
written: 2
failed: 0
warnings: 0
started: "2026-11-17T15:27:12Z"
completed: "2026-11-17T15:28:52Z"
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/meta-mapping.md
  - /.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/schema-recommendations.md
local_plans:
  - planning/ecommerce-schema-recommendation
  - planning/ecommerce-meta-tag-generation
---

# test-audit-technical-seo: ecommerce SEO planning

## Summary

Planned the title, meta description, H1 and JSON-LD schema for the one route in the page plan, `/shop/sencha` (CATEGORY). `check-seo-plan.ts` printed `SEO_PLAN_OK pages=1` and `meta-plan-summary.js` reported no plan violations.

## Execution

- Handoff `31ce2e91-1aba-4ee4-b576-bded61cc725b` validated as `handoff-v1`, route `planning-ecommerce`, scope ECOMMERCE.
- Route entries run inline in order: `planning/ecommerce-schema-recommendation`, then `planning/ecommerce-meta-tag-generation`.
- `read-wireframes.ts --route /shop/sencha` exited 0: stem `category`, template CATEGORY, sections `hero, product-card-grid, flavor-profile, origin-and-harvest, tea-processing, brewing-guide, health-and-caffeine, faq`, target keyword `sencha green tea`.
- Business records read: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `policies/shipping.md`, `products/` files.

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/meta-mapping.md`
- `/.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/schema-recommendations.md`

## Decisions

- Root entity is `Organization`, not a LocalBusiness subtype, because the records describe an online-only DTC shop with no physical location.
- Title "Sencha Green Tea: Japanese Loose Leaf | Fernhollow Tea Co." (58 chars) names the keyword, the tea's origin and the shop's loose-leaf format. "Japanese" is the tea's origin, not a store geo modifier.
- Description (157 chars) uses only record-backed claims: Sencha 100 g at $14, US shipping in 3-5 days, 30-day returns on unopened tea. No free-shipping claim because no record holds one.
- H1 "Sencha, Japan's Everyday Green Tea" follows the hero heading directive.
- All 7 e-commerce templates are declared in the plan as the subroutine requires. Only CATEGORY is bound to a route.
- No FAQPage, AggregateRating or Review: FAQ rich results ended 2026-05 and the records hold no reviews.
- BreadcrumbList on `/shop/sencha` is Home > Sencha because the page plan has no parent page. ItemList product URLs are left as tokens because the page plan has no product routes.

## Handoff Notes

- Next skill: dev-build-astro.
- Site URL, logo and social profiles are not in the records, so `[site-url]`, `[logo-url]` and `[same-as-url]` stay as tokens.

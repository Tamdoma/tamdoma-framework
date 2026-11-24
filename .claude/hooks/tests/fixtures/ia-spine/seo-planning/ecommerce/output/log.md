---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/meta-mapping.md
  - .spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/schema-recommendations.md
local_plans:
  - planning/ecommerce-schema-recommendation
  - planning/ecommerce-meta-tag-generation
---

# test-audit-technical-seo: ecommerce SEO planning

## Summary

Planned the title, meta description, H1 and JSON-LD schema for the one route in the page plan, `/shop/sencha` (CATEGORY). Route `planning-ecommerce` ran its two entries in order: `planning/ecommerce-schema-recommendation`, then `planning/ecommerce-meta-tag-generation`. Final check `check-seo-plan.ts` printed `SEO_PLAN_OK pages=1` (exit 0). `meta-plan-summary.js` reported no plan violations.

## Inputs Read

- Handoff: `/.spec/workspaces/website/orchestrator/handoffs/seo-planning.json` (`handoff-v1`, scope `planning`, route `planning-ecommerce`)
- Page plan: `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml` (1 route)
- Route view: `read-wireframes.ts --route /shop/sencha` gave stem `category`, template_type `CATEGORY`, sections `hero, product-card-grid, sencha-flavor, sencha-production, brewing-guide, caffeine-and-health, faq`, target keyword `sencha green tea`
- Business records: `business/info.md`, `facts/market.yaml`, `facts/trust.yaml`, `policies/shipping.md`, `products/catalog-overview.md`, `products/departments/green-tea.md`, `products/departments/black-tea.md`, `products/sample-products/sencha-100g.md`, `products/sample-products/assam-100g.md`

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/meta-mapping.md`
- `/.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/schema-recommendations.md`

| Route | Title (chars) | Description (chars) | H1 | Schema template |
|-------|---------------|---------------------|----|-----------------|
| /shop/sencha | Buy Sencha Green Tea, Loose Leaf \| Fernhollow Tea Co. (53) | 160 | Loose-Leaf Sencha Green Tea | CATEGORY |

## Decisions

1. Ecommerce model: `facts/market.yaml` says `DTC`, read as D2C. Own brand in Product, single Offer, no seller.
2. Meta description uses only record-backed trust signals: 30-day returns on unopened tea, US shipping in 3-5 business days, Sencha 100 g at $14.00. No free-shipping, origin or organic claims because no record states them.
3. H1 keeps the target keyword words and adds "Loose-Leaf" from `business/info.md`. It is the only member of its family.
4. CATEGORY graph: Organization (compact), CollectionPage, ItemList, BreadcrumbList. No AggregateRating because no review record exists. No FAQPage even though the page has a `faq` section, because FAQ rich results stopped in 2026-05.
5. Schema sources for /shop/sencha: Organization cites `business/info.md`, CollectionPage cites section `hero`, ItemList cites section `product-card-grid`, BreadcrumbList cites `products/departments/green-tea.md`.
6. All seven ecommerce template types are in the machine plan, as the subroutine requires. Only CATEGORY is bound.
7. FUNCTIONAL graph is WebPage + BreadcrumbList only, following the machine-plan rule. The subroutine's section 3 table also lists compact Organization for FUNCTIONAL. The two rules conflict, and the machine-plan rule is the stricter one.
8. Route tokens bound: `business-name`, `current-page` (Sencha), `category` (Green Tea). URL tokens stay open because no record gives the site URL or product routes.

## Handoff Notes

- Next skill: dev-build-astro.
- Breadcrumb parent `/shop/green-tea` comes from the page plan `tree_parent` but is not a planned route.
- The ItemList template shows two `ListItem` entries, copied from the subroutine example. /shop/sencha has one product record (Sencha 100 g), so the build should emit one item.
- The HOME template's SearchAction uses `{search_term_string}`. The plan's token pattern also matches braces, so the verifier may report it as an open token when a HOME route is added later.
- The meta description quotes the $14.00 price. Update it if the product record changes.

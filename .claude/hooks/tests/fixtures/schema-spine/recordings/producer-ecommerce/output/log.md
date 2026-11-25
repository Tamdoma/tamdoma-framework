---
skill: test-audit-technical-seo
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/meta-mapping.md
  - .spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/schema-recommendations.md
local_plans:
  - planning/ecommerce-schema-recommendation
  - planning/ecommerce-meta-tag-generation
---

# test-audit-technical-seo: producer-ecommerce (2026-11-25)

## Summary

Route `planning-ecommerce` ran its two targets in order: `planning/ecommerce-schema-recommendation`, then `planning/ecommerce-meta-tag-generation`. Inputs: the page plan (4 routes), the spine-ecommerce wireframes read per route through `read-wireframes.ts` (HOME, PRODUCT, COLLECTION, FUNCTIONAL, all exit 0), and `business/info.md`. Every route's machine-plan `tokens` map carries the resolved `site-url` (`https://spine.example.com/`) and `page-url`. `check-seo-plan.ts` printed `SEO_PLAN_OK pages=4` (exit 0). `meta-plan-summary.js` reported no plan violations.

## Deliverables

- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/meta-mapping.md`: title, meta description and H1 for `/`, `/products/trail-pack/`, `/collections/packs/`, `/cart/`. Description lengths 151, 160, 156, 150.
- `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/schema-recommendations.md`: seven template graphs (HOME, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL), one `schema-plan:v1` block (`scope: ecommerce`, `producer_revision: ecommerce-schema-recommendation@1.0.2`), one `schema-sources:v1` block.

## Decisions

```yaml
execution_log_entry:
  chosen_plan: ["planning/ecommerce-schema-recommendation", "planning/ecommerce-meta-tag-generation"]
  rationale: "Resolved route planning-ecommerce carries these targets; executed in array order."
```

- D1. Organization `@type` is `OnlineStore`, the `business_schema_type` in `business/info.md` and an Organization subtype.
- D2. Route tokens stamp `site-url`, `page-url`, `page-name` and `business-name` on every route, plus HOME logo and social URLs, `product-name` (`Trail Pack 32L`, from the product wireframe) on the product route and `product-url-1` on the packs collection. Resolving each route graph left no bracket literal in any `@id`, `url` or breadcrumb value.
- D3. Product commerce tokens (description, images, sku, brand, price, currency, price-valid-until) stay unresolved. No business record carries them.
- D4. WebSite has no `SearchAction`. The page plan has no search route.
- D5. PRODUCT omits `aggregateRating`. A reviews section is planned, but no record shows reviews exist.
- D6. FUNCTIONAL is WebPage plus BreadcrumbList only, per the subroutine's machine-plan rule. The section 3 table also lists compact Organization for FUNCTIONAL. The machine-plan rule was followed because it is the specific graph instruction.
- D7. The ItemList template carries one `ListItem`. The plan has one product. The build adds one per product shown.
- D8. Trust signals in descriptions use only record facts (direct sale, Bend, Oregon, US shipping). The home value-props section calls for shipping, returns and warranty terms, but no record states them.

## Handoff Notes

- Next skill: dev-build-astro.
- Product record needed before build: description, image URLs, sku, brand, price, currency, price-valid-until.
- Add shipping, returns and warranty terms to business records if descriptions should quote them.
- `/cart/` must emit `noindex`.

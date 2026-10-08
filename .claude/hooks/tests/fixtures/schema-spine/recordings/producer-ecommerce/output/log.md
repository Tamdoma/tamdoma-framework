---
skill: test-audit-technical-seo
handoff_id: schema-spine-producer-ecommerce
handoff_path: /.spec/workspaces/schema-spine/orchestrator/handoffs/producer-ecommerce.json
route: planning-ecommerce
mode: direct
scope: planning
business_scope: ECOMMERCE
date: 2026-10-08
status: DONE
---

# Execution Log: test-audit-technical-seo (planning-ecommerce)

Route: planning-ecommerce

## Summary

Ecommerce SEO planning for Spine Outfitters (D2C) from the spine-ecommerce IA. Four IA routes mapped. Wrote schema recommendations with one `schema-plan:v1` machine plan and a meta mapping. Every route binding stamps resolved `site-url` and `page-url`, so all planned `@id` patterns resolve with no bracket literal.

Coverage: complete

## Startup

- Handoff loaded and `$schema: handoff-v1` validated.
- Inputs: scope `planning`, ia_path present and readable, business_name `Spine Outfitters`, business_type `D2C`, business_scope `ECOMMERCE`, has_ecommerce `false`.
- Route `planning-ecommerce` carries entries, so no local planning. Executed inline in declared order:
  1. `planning/ecommerce-schema-recommendation` (v1.0.2)
  2. `planning/ecommerce-meta-tag-generation`
- The route does not declare `planning/content-cluster-mapping`, so no `content-cluster-map.md` was written.

## Deliverables

| File | Content |
|------|---------|
| `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/schema-recommendations.md` | 7 template graphs (HOME, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL), 4 route bindings, one machine plan |
| `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/meta-mapping.md` | Titles and descriptions for 4 routes, Summary from `meta-plan-summary.js` |

## Verification

- `parseSchemaPlan` returns a plan with no error. Scope `ecommerce`, producer_revision `ecommerce-schema-recommendation@1.0.2`.
- Declared tokens equal used tokens (no undeclared, no unused).
- Every template `@id` resolves for every bound route using only stamped route tokens. No route token value contains a bracket or brace.
- Prose JSON-LD examples match the plan graphs exactly.
- `meta-plan-summary.js`: 4 records, `plan_violations: []`. Titles 55-56 chars, descriptions 155-157 chars.

## Decisions

- **D1 Token names.** The handoff asks for `site-url` and `page-url`. The plan uses `[site-url]` for the subroutine's `[Home_URL]` and `[page-url]` for its `[Current_URL]`. One name per concept avoids an unresolved alias.
- **D2 site-url value.** `https://spine.example.com`, taken verbatim from the IA. Organization `@id` is `https://spine.example.com#organization` on every page that carries it.
- **D3 No SearchAction.** The IA has no search route. A search URL pattern would be invented, so WebSite carries no `potentialAction`.
- **D4 Two-level breadcrumbs.** The IA tree places every non-home route directly under Home, so the PRODUCT breadcrumb is Home > product, not the three-level example.
- **D5 Conditional Product properties omitted.** No reviews, manufacturer IDs, or variants in the IA, so no aggregateRating, review, gtin, mpn, color, or size.
- **D6 FUNCTIONAL graph.** WebPage + BreadcrumbList only, per the machine plan rule, with noindex.
- **D7 Title separator.** Titles use ` - ` instead of ` | `. The shared meta-mapping parser splits table cells on every pipe, so a pipe inside a title corrupts the parsed record.
- **D8 Trust signals.** Descriptions use "sold direct from the brand" (D2C fact). No shipping, returns, or price claims, because the IA states none.
- **D9 page-name values.** Taken from the IA Title column. `/cart/` uses `Cart`, dropping the IA's `(noindex)` annotation.

## Handoff Notes

- Open schema tokens the IA cannot supply: `logo-url`, `social-profile-url` (HOME), `product-description`, `image-url-1`, `image-url-2`, `sku`, `price`, `currency-code`, `price-valid-until` (PRODUCT), `product-url-1`, `product-url-2` (COLLECTION). These must come from the schema facts file before render.
- Collection membership for `/collections/packs/` is not in the IA. ItemList length must follow the real product list.
- Product `availability` is fixed to `InStock` from the subroutine example and must match real stock.
- `has_ecommerce: false` with `business_scope: ECOMMERCE` is consistent. The hybrid rule applies only to LOCAL or NATIONAL.
- Consumers: `dev-assemble-batch` (schema_recommendations_path), `dev-extract-batch` (meta_mapping_path).

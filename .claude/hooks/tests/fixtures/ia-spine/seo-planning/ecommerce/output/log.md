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
  - planning/ecommerce-meta-tag-generation
  - planning/ecommerce-schema-recommendation
---

# test-audit-technical-seo: ecommerce SEO planning (2026-11-24)

## Summary

Handoff `7c6c01da-142b-434c-82de-c66f1045912b` (route `planning-ecommerce`, scope `planning`) was loaded and validated as `handoff-v1`. Scope resolved to ECOMMERCE from the route. The page plan holds one route, `/shop/sencha`, whose wireframe view has `template_type` CATEGORY, stem `category` and eight sections. Title, meta description and H1 were planned for it, and JSON-LD templates were written for all seven ecommerce template types with `/shop/sencha` bound to CATEGORY.

Route entries: `planning/ecommerce-schema-recommendation`, `planning/ecommerce-meta-tag-generation`. Both ran inline. The meta mapping was written before the schema file. Neither output reads the other, so the order does not change either result.

Checks:

- `meta-plan-summary.js --mapping meta-mapping.md`: one plan record, `plan_violations: []`.
- `check-seo-plan.ts`: `SEO_PLAN_OK pages=1`, exit 0.
- `parseSchemaPlan`: valid, scope `ecommerce`, 7 templates. All 7 fenced JSON blocks parse.

## Deliverables

- `/.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/meta-mapping.md`
- `/.spec/workspaces/website/deliverables/testing/seo-planning/ecommerce/schema-recommendations.md`

| Route | Template | Title (chars) | Description (chars) | H1 |
|-------|----------|---------------|---------------------|----|
| /shop/sencha | CATEGORY | Shop Loose-Leaf Sencha Green Tea \| Fernhollow Tea Co. (53) | 157 | Loose-Leaf Sencha Green Tea |

## Decisions

1. **Target keyword:** `sencha green tea`, from `page_brief.evidence.read.query`.
2. **Claims limited to records:** loose-leaf (`business/info.md`), Sencha 100 g at 14.00 USD (`products/sample-products/sencha-100g.md`), US shipping in 3-5 business days (`policies/shipping.md`), 30-day returns on unopened tea (`facts/trust.yaml`). No origin, cultivar, organic, review or free-shipping claim, because no record states one.
3. **Ecommerce model:** D2C (`facts/market.yaml` = DTC). Own brand, single Offer, no `seller`.
4. **CATEGORY ItemList has one ListItem:** the catalog holds one sencha product. The injector emits the template graph verbatim, so a second placeholder item would ship as an unresolved token.
5. **Omitted conditional entities:** no AggregateRating or review (no reviews in records), no gtin/mpn, no FAQPage.
6. **FUNCTIONAL template:** WebPage + BreadcrumbList only, per the subroutine's machine-plan rule for noindex pages. This overrides the mapping table's "Organization (compact)" for FUNCTIONAL.
7. **Route tokens stamped:** `business-name` = Fernhollow Tea Co., `category` = Green Tea (page plan `tree_parent` `/shop/green-tea` and `products/departments/green-tea.md`), `current-page` = Sencha. URL tokens are left open because no record states the domain.
8. **Schema sources for /shop/sencha:** Organization from `business/info.md`, CollectionPage from section `hero`, ItemList from section `product-card-grid`, BreadcrumbList from `products/departments/green-tea.md`.

## Handoff Notes

- Next skill: dev-build-astro.
- Build must supply `site-url`, `current-url`, `category-url` and `product-url-1` for `/shop/sencha`. The page plan has no product route, so the Sencha 100 g product URL is unknown.
- The breadcrumb parent `/shop/green-tea` is not a planned route.
- The HOME template's SearchAction `{search_term_string}` matches the schema-plan token pattern and will likely be flagged `SCHEMA_RESIDUAL_TOKEN` once a HOME route is bound. Not active in this run.

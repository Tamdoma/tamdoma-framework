---
skill: test-audit-technical-seo
handoff_id: schema-spine-producer-ecommerce
route: planning-ecommerce
mode: direct
scope: planning
business_scope: ECOMMERCE
date: 2026-10-08
status: complete
---

# Execution Log: test-audit-technical-seo (planning-ecommerce)

Route: planning-ecommerce

## Summary

Ran e-commerce SEO planning for the Spine Outfitters (D2C) IA. Produced schema recommendations for 7 e-commerce template types with a machine plan binding all 4 IA routes, and a meta mapping with a title tag and meta description for all 4 IA pages. All titles are 51-57 characters and all descriptions are 151-158 characters. No length or duplicate violations.

Coverage: complete

## Startup

- Handoff: `/.spec/workspaces/schema-spine/orchestrator/handoffs/producer-ecommerce.json`, `$schema: handoff-v1` valid.
- Inputs: `scope=planning`, `ia_path` exists, `business_name=Spine Outfitters`, `business_type=D2C`, `business_scope=ECOMMERCE` (explicit), `has_ecommerce=false`.
- IA parsed: 4 pages (`/` HOME, `/products/trail-pack/` PRODUCT, `/collections/packs/` COLLECTION, `/cart/` FUNCTIONAL noindex). Site URL `https://spine.example.com`.
- Route `planning-ecommerce` resolved with entries, so dispatch was mandatory and no local planning was done.

```yaml
execution_log_entry:
  chosen_plan: ["planning/ecommerce-schema-recommendation", "planning/ecommerce-meta-tag-generation"]
  rationale: "handoff.route planning-ecommerce carries these entries; executed inline with no substitution"
```

Both leaves ran inline in this session. `meta-mapping.md` was written to disk before `schema-recommendations.md`. The two outputs share no data dependency, so the content is the same as in route order.

## Deliverables

| File | Content | Verification |
|------|---------|--------------|
| `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/schema-recommendations.md` | JSON-LD `@graph` templates for HOME, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL. One machine plan block (`scope: ecommerce`, `producer_revision: ecommerce-schema-recommendation@1.0.1`), 4 routes bound. | `parseSchemaPlan` returns a plan with no error. 1 marker. All 6 fenced JSON blocks parse. Every bracket token used in the templates is declared and every declared token is used. Templates rendered with the route tokens passed the `verify-schema-conformance.js` route checks with 0 findings. |
| `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/meta-mapping.md` | Title and description for all 4 IA pages, plus a `## Summary` table. | `meta-plan-summary.js --mapping` returned 4 plan records and `plan_violations: []`. The Summary table is built from that output. |

No `content-cluster-map.md`: the `planning-ecommerce` route does not declare `planning/content-cluster-mapping`.

## Decisions

1. **E-commerce model is D2C.** From `business_type` and the IA ("direct-sale catalog"). Result: own brand only, one Offer per product, no `seller`.
2. **Organization type is generic `Organization`.** The store is not a local business and the IA lists no physical location.
3. **FUNCTIONAL template is WebPage + BreadcrumbList only.** The subroutine's section 3 table lists a compact Organization as a FUNCTIONAL secondary schema. Its Machine Plan spec and FUNCTIONAL validation rule say WebPage + BreadcrumbList only. The plan spec is the more specific rule, and no FUNCTIONAL entity references the Organization, so it was left out.
4. **WebSite SearchAction is not required.** Section 3 ties it to site search, and the IA defines no search route. The prose tells the builder to add it if search ships.
5. **No ItemList-to-product relationship in the plan.** The section 5 ListItem shape uses `url`, not `@id`. The verifier matches relationships only by `@id`, so a relationship would fail on a build that follows the documented template. The plan requires `ItemList.itemListElement` instead.
6. **AggregateRating and review are not planned.** The IA records no reviews.
7. **Trail Pack 32L is placed in the Packs collection.** The IA lists both pages but not their membership. This inference sets the product breadcrumb (Home > Packs > Trail Pack 32L) and the collection ItemList (`product-url-1`). It is flagged for confirmation.
8. **Titles use ` - ` instead of ` | `.** A pipe splits the markdown table cells that the meta-mapping parser reads. The subroutine allows either separator.
9. **No invented trust signals.** The IA gives no shipping, returns, or guarantee terms. Descriptions use the direct-from-brand fact only.
10. **Per-route tokens stamped:** `site-url`, `current-url`, `business-name`, `page-name` on every route. `product-name`, `category-name`, `category-url` on the product route, and `product-url-1` on the collection route. Every other token comes from build-time facts.

## Handoff Notes

- **Next skill:** dev-build-astro (`schema_recommendations_path`, `meta_mapping_path`).
- `/cart/` must emit `<meta name="robots" content="noindex">`.
- Build-time facts needed: `logo-url`, `same-as-url`, `product-description`, `image-url-1`, `image-url-2`, `sku`, `price`, `currency-code`, `price-valid-until`. Set `availability` from live inventory.
- Confirm that the Trail Pack 32L belongs to the Packs collection (decision 7).
- Once the business confirms shipping or returns terms, add them to the PRODUCT and COLLECTION descriptions, keeping each within 160 characters.

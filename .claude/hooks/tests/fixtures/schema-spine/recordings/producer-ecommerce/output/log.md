---
skill: test-audit-technical-seo
handoff_id: schema-spine-producer-ecommerce
route: planning-ecommerce
mode: direct
scope: planning
business_scope: ECOMMERCE
status: DONE
created: 2026-10-08
---

# Execution Log: test-audit-technical-seo (producer-ecommerce)

Route: planning-ecommerce

## Summary

Ran ECOMMERCE planning for the spine-ecommerce IA (Spine Outfitters, D2C). Wrote titles and meta descriptions for all 4 IA routes and JSON-LD recommendations for the 7 e-commerce template types, ending in one `schema-plan:v1` machine plan. Every route's tokens map carries resolved `site-url` and `page-url` values, so every plan `@id` and relationship resolves with no bracket literal.

Coverage: complete

## Startup

- Handoff: `/.spec/workspaces/schema-spine/orchestrator/handoffs/producer-ecommerce.json`, `$schema: handoff-v1` confirmed.
- Inputs resolved: scope=planning, ia_path present and read, business_name=Spine Outfitters, business_type=D2C, business_scope=ECOMMERCE, has_ecommerce=false.
- Route `planning-ecommerce` carries entries, so targets ran in declared order with no local planning.

```yaml
execution_log_entry:
  chosen_plan: ["planning/ecommerce-schema-recommendation", "planning/ecommerce-meta-tag-generation"]
  rationale: "Resolved route planning-ecommerce carries these entries; ECOMMERCE scope runs no hybrid or content-cluster targets."
```

## Deliverables

| File | Content |
|------|---------|
| `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/schema-recommendations.md` | JSON-LD for HOME, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL plus the `schema-plan:v1` machine plan |
| `/.spec/workspaces/schema-spine/deliverables/testing/seo-planning/spine-ecommerce/meta-mapping.md` | Titles and descriptions for `/`, `/products/trail-pack/`, `/collections/packs/`, `/cart/` |

`content-cluster-map.md` was not produced. The route does not declare `planning/content-cluster-mapping` (national scope only).

## Verification

- `meta-plan-summary.js --mapping meta-mapping.md`: 4 plan records, `plan_violations: []`. Titles 53-56 chars, descriptions 154-159 chars, all unique, brand in every title.
- `parseSchemaPlan` on schema-recommendations.md: valid, scope `ecommerce`, producer_revision `ecommerce-schema-recommendation@1.0.2`, 7 templates, 4 routes, each bound to a declared template. Exactly one marker.
- Resolving each bound template's derived `ids` and `required_relationships` with only its route tokens leaves no bracket literal. Example: `/products/trail-pack/` resolves `https://spine.example.com/products/trail-pack/#webpage -mainEntity-> https://spine.example.com/products/trail-pack/#product` and `-publisher-> https://spine.example.com/#organization`.
- `inject-schema-facts.ts` with an empty facts file: no route graph keeps a bracketed `@id`. `/cart/` resolves fully. Remaining tokens are business facts the IA does not supply (see Handoff Notes).
- All 8 JSON blocks in the file (7 prose examples plus the plan) parse with `JSON.parse`.

## Decisions

| ID | Decision | Reason |
|----|----------|--------|
| D1 | URL tokens normalized to `[site-url]` (homepage) and `[page-url]` (current page) in all graphs | The handoff objective names these tokens. The verifier resolves `@id` patterns only from route tokens, so two stamped URL tokens resolve every id. |
| D2 | `site-url` stamped as `https://spine.example.com/` with trailing slash | Gives the canonical `[Home_URL]#organization` form `https://spine.example.com/#organization`. |
| D3 | `ecommerce_model` = D2C | IA states a direct-sale catalog and business_type D2C. One Offer per product, own brand, no `seller`. |
| D4 | FUNCTIONAL graph is WebPage + BreadcrumbList only, no Organization | The subroutine's machine-plan spec requires this for noindex pages. Section 3 lists compact Organization for FUNCTIONAL, so the two sections conflict. The machine-plan spec was followed. |
| D5 | HOME WebSite has no SearchAction | The IA declares no site-search route. Adding `potentialAction` would point at a page that does not exist. |
| D6 | No `aggregateRating`, `review`, `gtin`, `mpn` on PRODUCT | The IA records no reviews or manufacturer IDs. The subroutine makes these conditional. |
| D7 | BUYING-GUIDE graph carries no ItemList | The subroutine marks it optional and tied to embedded product picks. |
| D8 | BreadcrumbList is Home only on HOME, Home > current page elsewhere | The IA has no `/products/` index and does not place Trail Pack under Packs. A 3-level crumb would invent a parent. |
| D9 | Organization compact = `name`, `url`. Full (HOME) adds `logo`, `sameAs` | Section 3 names `logo` and `sameAs` as the HOME additions. |
| D10 | WebPage links Organization via `publisher` and the breadcrumb via `breadcrumb`. HOME WebPage also has `isPartOf` WebSite | Ties every entity into the page graph with same-page references only. |
| D11 | Titles use ` - ` as the brand separator, not ` \| ` | A literal pipe inside a markdown table cell splits the cell in the meta-mapping reader, which would corrupt the plan records. |
| D12 | Route tokens also stamp `business-name`, `page-name`, and `product-name` (Trail Pack 32L) | Values come from the handoff and IA. The subroutine asks the producer to set known route token values. |
| D13 | No trust signals (shipping, returns) in descriptions | The IA supplies none. Inventing them is prohibited. |

## Handoff Notes

- Next skill: dev-build-astro (dev-extract-batch consumes meta-mapping, dev-assemble-batch consumes schema-recommendations).
- A facts file must supply the unresolved tokens before injection: `logo-url`, `social-profile-url` (HOME), `product-description`, `image-url-1`, `image-url-2`, `sku`, `price`, `currency-code`, `price-valid-until` (PRODUCT), `product-url-1`, `product-url-2` (COLLECTION). Producer-stamped route tokens take precedence over facts.
- The COLLECTION ItemList has two ListItems, matching the subroutine example. Resize it to the real product count of `/collections/packs/`.
- `/cart/` must ship `<meta name="robots" content="noindex">`. It is still a planned route and will be schema-checked.
- Source mismatch: the subroutine's section 3 lists compact Organization on FUNCTIONAL pages, while its machine-plan spec excludes it (D4). The subroutine examples also spell URL tokens `[Home_URL]`/`[Current_URL]` while the handoff uses `site-url`/`page-url` (D1). Aligning the subroutine would remove both ambiguities.

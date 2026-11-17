---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/fernhollow-tea.md
  - .spec/workspaces/website/deliverables/architecture/ia/navigation.md
  - .spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
  - .spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml
local_plans:
  - detection/competitors
  - mapping/title-suggestions
  - detection/ecommerce-model
  - mapping/product-catalog
  - mapping/commerce-pages
  - mapping/buying-guides
  - structure/url-design
  - output/site-tree-diagram
---

# arch-create-ia — ecommerce — 2026-11-17

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "detection/ecommerce-model", "mapping/product-catalog", "mapping/commerce-pages", "mapping/buying-guides", "structure/url-design", "output/site-tree-diagram"]
  rationale: "Handoff route ecommerce with a full-IA objective; ran the whole ecommerce route in order."
```

## Summary

Designed a 19-page IA for Fernhollow Tea Co. (DTC, `facts/market.yaml`). Business data path: `/.spec/shared/business/`. Marked 104 results across the 6 current reads (36 competitor, 56 article, 3 marketplace, 1 directory, 8 other). `plan-pages.ts` kept all 15 service pairs apart (10 keep at 0 shared pages, 5 thin through Assam), found no unread pages and no geo pages, and made Assam due for a title suggestion. The tree has Shop, two departments (Green Tea, Black Tea), four categories (Sencha, Matcha, Assam, Earl Grey), two products, three functional pages and the policy, contact, about and legal pages.

Checks:
- `plan-pages.ts --suggestions`: exit 0
- `check-page-plan.ts`: exit 0
- `check-keyword-duplicates.ts`: exit 0

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/fernhollow-tea.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

## Handoff Notes

### Decisions

- No merges. All 15 service pairs keep their own pages. Ten pairs share 0 competitor pages (keep band). The five pairs with Assam keep because the Assam read is thin.
- Homepage and Matcha share the query "matcha". Home holds "matcha" (the `phrases.yaml` homepage term). `/shop/matcha` takes "matcha powder" (135,000).
- No kept live URLs. The records name no live site.
- Departments and categories are kept for a 2-product catalog because the records name them and each answers its own searched query. Cost: Matcha and Earl Grey launch with no product, and product breadcrumbs run four levels.
- Two departments because the records name two.
- No collections, buying guides or comparison pages. The catalog is below the product counts these need.
- `/shop` holds "loose leaf tea" from `business/info.md`. This term has no volume in `phrases.yaml`.
- `/cart` and `/checkout` are noindex.

### Open

- Unread pages: none.
- Title suggestions: none. Assam is listed under `none` with reason `no_titles`: page 1 has no real competitor because "assam" returns the Indian state, not tea. "assam tea" (22,200) and "assam black tea" (14,800) are tea queries in the same group. A head-term change needs a new read and `targeted/apply-change`.
- Geo pages: none. Refused areas: none.
- Recorded-fact conflicts: none.
- Matcha and Earl Grey have no product record.
- `/shipping` and `/returns` (SECONDARY per `mapping/commerce-pages`) print `UNMAPPED_IA_PAGE` in `write-content/scripts/map-unit-types.ts` on ECOMMERCE scope.
- No record covers customer accounts or wishlists, so no account pages are planned.

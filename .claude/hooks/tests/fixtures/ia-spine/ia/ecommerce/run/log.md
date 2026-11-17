---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/ecommerce.md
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

# arch-create-ia — 2026-11-17 — ecommerce

## Summary

E-commerce route for Fernhollow Tea Co. (DTC, ships to the United States only). Marked 104 results across 6 current reads. Real page-1 competitors: matcha 3, green tea 5, earl gray black tea 4, black tea 5, sencha green tea 5, assam 0 (thin). The site has 19 routes: Home, Shop hub, 2 departments, 4 categories, 2 products, Our Story, cart, checkout, order tracking, contact, shipping, returns, privacy and terms.

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "detection/ecommerce-model", "mapping/product-catalog", "mapping/commerce-pages", "mapping/buying-guides", "structure/url-design", "output/site-tree-diagram"]
  rationale: "Route ecommerce runs the full e-commerce sequence"
```

Checks: `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0, `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/ecommerce.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

## Handoff Notes

### Decisions

- No merges. `plan-pages.ts` keeps every service pair on its own page: 10 pairs share 0 real competitor pages (keep band), and the 5 pairs with assam are thin because the assam read has no real competitor.
- Homepage/offering keyword: `/shop/matcha` holds "matcha". `/` takes "loose leaf tea", the business's own description in `business/info.md`.
- Categories follow the recorded departments and categories. Each category answers a browse query that differs from its product's size-specific name.
- DTC nav: Shop and Our Story. No Brands, Deals, Collections or Guides hubs.
- No kept live URLs: the business records list no live site.

### Open

- Unread pages: none.
- Title suggestion for assam (read `united-states--assam`): none, reason `no_titles`. Google reads "assam" as the Indian state, with 0 tea sellers on page 1. Consider "assam tea" (volume 22200) through the targeted route.
- Geo pages: none. Refused areas: none.
- Matcha and Earl Grey categories have no product records yet.
- Accounts and wishlist are unrecorded, so `/account`, `/account/orders` and `/account/wishlist` are not planned.
- Buying guides and comparisons are deferred until a category holds 5 or more products.
- Recorded-fact conflicts: none.

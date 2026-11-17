---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/deliverables/architecture/ia/fernhollow-tea.md
  - /.spec/workspaces/website/deliverables/architecture/ia/navigation.md
  - /.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml
  - /.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml
  - /.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml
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

# arch-create-ia — Fernhollow Tea Co. (ecommerce route)

## Summary

Ran the `ecommerce` route in order. Marked 104 results across the 6 current reads. The assam read is thin (0 competitors, all results about the Indian state). All 15 service pairs keep their own pages. The tree holds 19 pages: Home, Shop, 2 departments, 4 categories, 2 products, About, Contact, Cart, Checkout, Order Tracking, Shipping, Returns, Privacy and Terms. The e-commerce model is DTC (`facts/market.yaml`).

Checks: `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0, `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/fernhollow-tea.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

## Handoff Notes

### Decisions

- No merges. All 15 service pairs keep their own pages. Every read pair shares 0 competitor pages. Pairs with assam keep because the assam read is thin.
- Homepage and offering keyword: "matcha" is both the homepage term and the matcha offering query. `/shop/matcha` holds "matcha" because the store sells green and black tea, and the competitors for "matcha" are matcha stores and matcha collections. Home holds "online tea shop".
- Shop holds "loose leaf tea", matching the business record "online loose-leaf tea shop".
- Sencha and Assam stay category pages above their one product each. The category query differs from the product query, and the category URL holds when more pack sizes arrive.
- Departments and categories stay as pages despite a 2-product catalog because each holds a researched head term.
- No kept live URLs. The business records name no live site.
- No collections, buying guides or comparisons. The records name no collections, and no category has enough products for a guide or a comparison.

### Open

- Unread pages: none.
- Title suggestion for assam: none (`no_titles`). The "assam" read returned no tea seller on pages 1-2. `phrases.yaml` also lists "assam tea" (22,200) and "assam black tea" (14,800). The head term stays "assam" until changed through the targeted route.
- Geo pages: none. Refused areas: none.
- Account pages: not planned. No record says the store supports accounts or wishlists.
- Matcha and Earl Grey have no product records.

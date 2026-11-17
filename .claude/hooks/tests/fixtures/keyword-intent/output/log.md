---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/fernhollow-tea-co.md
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

# arch-create-ia — 2026-11-17 — keyword-intent

## Summary

E-commerce route for Fernhollow Tea Co. (DTC, ships to the United States). Marked 104 saved results across 6 current reads. 19-row tree: home, Shop hub, 2 departments (Green Tea, Black Tea), 4 categories (Matcha, Sencha, Assam, Earl Grey), 2 recorded products, Our Story, cart, checkout, order tracking and 5 policy/utility pages. No merges, no unread pages, no geo pages. One title suggestion was due (Assam) and has none: its read holds no real competitor.

Execution plan:

```yaml
execution_log_entry:
  chosen_plan: ["detection/competitors", "mapping/title-suggestions", "detection/ecommerce-model", "mapping/product-catalog", "mapping/commerce-pages", "mapping/buying-guides", "structure/url-design", "output/site-tree-diagram"]
  rationale: "ecommerce route, full skill outcome requested"
```

Checks: `plan-pages.ts --suggestions` exit 0, `check-page-plan.ts` exit 0, `check-keyword-duplicates.ts` exit 0.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/fernhollow-tea-co.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md`
- `/.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/competitors.yaml`
- `/.spec/workspaces/website/deliverables/architecture/ia/suggestions.yaml`

## Handoff Notes

### Decisions

- No merges. All 15 service pairs keep their own pages: 0 shared competitor pages on every pair (keep band), and every pair with Assam is thin because the Assam read has 0 real competitors.
- Homepage/offering keyword: the homepage term "matcha" is also the Matcha offering's query. `/shop/matcha` holds "matcha" because the page-1 competitors for it are matcha shops and matcha category pages. Home takes "loose leaf tea", which names the business as recorded.
- Sencha and Assam are category pages with one recorded product each. Their browse queries differ from the product names, and the records call the 2 products samples.
- No collections, buying guides or comparisons: no product sits in two categories, and no category has enough recorded products.
- Cart and checkout are noindex. Order tracking, shipping and returns stay indexable.
- No kept live URLs: the business records list no live site.

### Open

- Assam keyword intent: every saved result for "assam" (pages 1 and 2) is about the Indian state. No result sells tea, so `/shop/assam` targets a query with no shopper intent. Recommend "assam tea" (22,200/mo) or "assam black tea" (14,800/mo), then rereading the competition for the new term. Title suggestion: none (no_titles, read united-states--assam, 0 real competitors on page 1).
- Home keyword "loose leaf tea" has no volume in phrases.yaml. Confirm it or pick another home phrase.
- Matcha and Earl Grey have no recorded products.
- Account, order history and wishlist pages are not planned: the records do not say whether the store has accounts or wishlists.
- Unread pages: none. Geo pages: none. Refused areas: none. Recorded-fact conflicts: none.

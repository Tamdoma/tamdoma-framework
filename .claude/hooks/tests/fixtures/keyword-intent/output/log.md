---
skill: arch-create-ia
result: DONE
status: success
coverage: complete
units: []
inventory:
  - .spec/workspaces/website/deliverables/architecture/ia/architecture.md
  - .spec/workspaces/website/deliverables/architecture/ia/navigation.md
local_plans:
  - detection/business-scope
  - detection/ecommerce-model
  - mapping/product-catalog
  - mapping/commerce-pages
  - mapping/buying-guides
  - structure/url-design
  - output/site-tree-diagram
---

# arch-create-ia Execution Log: Emberline Ironworks (2026-11-14)

```yaml
execution_log_entry:
  chosen_plan: ["detection/business-scope", "detection/ecommerce-model", "mapping/product-catalog", "mapping/commerce-pages", "mapping/buying-guides", "structure/url-design", "output/site-tree-diagram"]
  rationale: "Handoff route ecommerce carries no entries and the objective asks for the full IA, so the whole e-commerce process kit ran."
```

## Summary

Built the e-commerce IA for Emberline Ironworks (DTC, 7 products) from `/.spec/shared/business/business/info.md`. 23 pages in total. Every new URL is within 2 levels. Each indexable URL owns one keyword. The keyword duplicate check exited 0.

## Deliverables Created

- `/.spec/workspaces/website/deliverables/architecture/ia/architecture.md` (5-column site tree, page summary, template registry, taxonomy, content-commerce map)
- `/.spec/workspaces/website/deliverables/architecture/ia/navigation.md` (primary, utility, mobile and footer navigation)

## Decisions

- Scope ECOMMERCE, model DTC. Both match the records and the handoff.
- Skillets and Griddles get no category page because each holds one product. The skillet and griddle sit directly under Shop.
- Dutch Ovens and Cast Iron Care get category pages. Each answers a broader query than any of its products.
- Shop owns the head term "cast iron cookware". Home owns "emberline ironworks".
- No Collections hub, Guides hub, blog, account or wishlist pages. None are in the records.
- Order Tracking carries `-` (FUNCTIONAL rule in the process kit). The commerce-pages subroutine recommends indexing it. The process kit and contracts both say FUNCTIONAL pages carry `-`, so that rule was used.
- The skillet guide is kept because the owner asked for it, even though its category has one product. It links to 4 products.
- The handoff `has_ecommerce: false` has no effect on the ECOMMERCE route.

## Handoff Notes

- **Downstream gap:** `bun .claude/skills/write-content/scripts/map-unit-types.ts <ia> ECOMMERCE` exits 1 with `UNMAPPED_IA_PAGE` for FAQ `/faq`, Shipping `/shipping` and Returns `/returns`. The IA kit requires these as SECONDARY pages (ECOM-3c, ECOM-5), but the mapper only maps SECONDARY rows at `/contact`, `/privacy` and `/terms`. write-content prep will stop on these rows until the mapper covers them.
- **Open:** The records list no live URLs. If emberline.example.com is already live, list its URLs so any live page this IA replaces keeps its URL.

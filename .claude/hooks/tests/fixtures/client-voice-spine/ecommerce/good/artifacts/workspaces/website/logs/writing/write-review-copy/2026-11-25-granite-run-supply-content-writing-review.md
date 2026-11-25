---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/website
---

# Copy review: granite-run-supply website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|

No page had a concrete defect, so no page was edited.

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

No approved spans exist on these pages, and `brand/approved-copy.md` does not exist (`brand/voice.md:3` says "Approved copy: none").

## Handoff Notes

- Completed: reviewed all 4 pages whole: `category-pages/camp-kitchen.md`, `product-pages/pantry-pack.md`, `product-pages/cooler-tote.md`, `product-pages/camp-kit.md`. Every address, price and fulfilment claim matches `business/info.md` or the product record. Every `state: known` purchase fact appears in the visible copy: pantry-pack "case of 24 pouches", cooler-tote "one tote per order" and "store at 4-8 °C", camp-kit "one kit per order" and "frame ships in a second parcel". All section markers, the frontmatter and the METADATA delimiter are unchanged. `check-review-edit.ts check` exits 0.
- Decisions:
  - The camp-kit purchase facts appear in both the product-title line and the specifications table. Both state the page's own `state: known` purchase facts, so the lane does not count them as repeats.
  - The writer kept quantities from the product records' Features and Specifications lists (for example "2 pots, 1 pan, 4 bowls and 4 cups" and "8,000 BTU per burner") and left out quantities from the Description prose. The records back both, so neither choice was changed.
  - The category page's product-guide stays general because the product records are not on that unit's `source_paths`. This is correct under writer-brief § 5.
  - "Add to cart" repeats across the three product pages. Without `unit_ids`, content-writing-verify decides cross-page repeats.
- Open:
  - Cooler tote: the owner should say whether "store at 4-8 °C" applies to the tote or to the food. The page also says "Ice keeps overnight in a car in summer". The writer already flagged this.
  - Pantry pack: the record says "Nine shelf-stable meals" but also "case of 24 pouches". The owner should explain how the two relate. The writer already flagged this.

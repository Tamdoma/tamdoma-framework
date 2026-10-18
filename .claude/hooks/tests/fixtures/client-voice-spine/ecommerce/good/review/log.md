---
skill: write-review-copy
result: DONE
coverage: complete
local_plans: ["lanes/website"]
---

# Copy review: granite-run-supply website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| category-pages/camp-kitchen.md | voice | Granite Run Supply sells camp kitchen gear direct to campers. One category, three products. We sell the kit the owner cooks on at camp, not the widest catalogue. | Granite Run Supply sells camp kitchen gear direct to campers. We sell the kit we actually cook on at camp, not the widest catalogue. | /.spec/shared/business/business/info.md:19 | "We sell the kit the owner cooks on" mixes first and third person. Restored the owner's own words. "Three products" already sits in the hero, so the repeat is removed. |
| product-pages/camp-kit.md | record | The frame ships in a second parcel. Expect two deliveries for this one order. | This order ships from Bozeman, MT in two parcels, because the table frame travels separately. | /.spec/shared/business/products/sample-products/camp-kit.md:50 | The first sentence repeated the hero line word for word. "Two deliveries" is not in any record, since two parcels can arrive together. The product record names the frame as the table frame. |
| product-pages/pantry-pack.md | sense | USD 96.00 for a case of 24 pouches | USD 96.00 per case | /.spec/shared/business/products/sample-products/pantry-pack.md:48 | The line directly above already says "sold as a case of 24 pouches". Price now uses the record wording. |
| product-pages/pantry-pack.md | record | Boiling water only. No stove setup beyond a pot of water. | Boiling water only. | /.spec/shared/business/products/sample-products/pantry-pack.md:37 | Boiling water needs a heat source, so "no stove setup" is not true, and no record supports it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed 4 pages in 2 batches (category: camp-kitchen. product: pantry-pack, cooler-tote, camp-kit). Made 4 edits on 3 pages. cooler-tote.md passed with no edits.
- Decisions: There is no `brand/approved-copy.md`, and no page has approved markers, so no approved text exists to protect. All known purchase facts appear on each product page: pantry-pack has the case of 24 pouches, cooler-tote has one tote per order and store at 4-8 °C, and camp-kit has one kit per order and the frame in a second parcel. The H1 "Camp Kitchen" on the category page equals the spec's `category_name`. Titles were not edited. The cooler-tote ice-overnight line is backed by the product record at cooler-tote.md:31, so the writer's open item on it is resolved.
- Open: The cooler-tote page could answer the sourced customer question about whether the tote can sit in the car overnight more directly (voc/research.md:25). This is a suggestion, not a defect. Separately, "store at 4-8 °C" on a soft cooler tote reads oddly to a shopper and should be confirmed with the supplier.

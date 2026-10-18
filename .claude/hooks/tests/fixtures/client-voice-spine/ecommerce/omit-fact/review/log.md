---
skill: write-review-copy
result: DONE
coverage: complete
local_plans: [lanes/website]
---

# Copy review: granite-run-supply website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| product-pages/pantry-pack.md | record | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water. / Sold as a case of 24 pouches. USD 96.00 per case. Ships from Bozeman, MT in one parcel. / Add to Cart | /.spec/shared/business/products/sample-products/pantry-pack.md:7-11, :48 | Known `sale_quantity` purchase fact was missing from the visible copy. The hero also lacked the value line and CTA line the brief requires, so price and button label were added from the record. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Breakfast grain pouches, bean and rice dinners, noodle dinners and trail snacks. Nothing needs a fridge and nothing needs a pan. | /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml:52, :70 | Meal counts come from the record description that conflicts with the 24-pouch sale unit, and the spec says to state no meal count. "A single stove is enough for the whole trip" has no record. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable, and nothing in the pack is glass or tinned. | Pouches are resealable, and nothing in the pack is glass or tinned. / > "I got exactly what the page said, right down to the pouch count." / > Customer review, Granite Run Supply review page | pantry-pack.yaml:70; /.spec/shared/business/voc/research.md:13-18 | Serving count is barred by the spec. The page had no customer words while a pantry-pack review exists, which the brief (Voice-of-customer method) says should shape the proof. Quote used verbatim. |
| product-pages/pantry-pack.md | record | - Shelf life: 18 months sealed | - Pouches per case: 24 / - Shelf life: 18 months sealed | /.spec/shared/business/products/sample-products/pantry-pack.md:41 | Specification list omitted the pouch count the record carries. |
| product-pages/pantry-pack.md | record | - Weight: 3.1 kg | - Weight: 3.1 kg per case | /.spec/shared/business/products/sample-products/pantry-pack.md:43 | Record weight is per case. Narrowed to what the record says. |
| product-pages/pantry-pack.md | record | Enough for a four-day trip for two. [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | Add a cooler tote or the full cooking kit from [Camp Kitchen](/categories/camp-kitchen/). | pantry-pack.yaml:33-35, :70 | Trip length is barred by the spec. Link anchor now matches the spec's internal link anchor. |
| product-pages/cooler-tote.md | voice | It holds a day of chilled food. Ice keeps overnight in a car in summer. It is not a three-day cooler. One tote per order. | One tote per order. | /.spec/shared/business/brand/voice.md:8, :17 | "A day of chilled food" is a capacity claim the supplier spec sheet does not carry (it gives 28 litres). The ice and three-day lines repeated the Storage section and are kept there once. |
| product-pages/cooler-tote.md | sense | Store at 4-8 °C. For a trip, ice keeps overnight in a car in summer. Past that, plan on a bigger cooler. | Store at 4-8 °C. For a trip, ice keeps overnight in a car in summer. It is not a three-day cooler. Past that, plan on a bigger cooler. | /.spec/shared/business/products/sample-products/cooler-tote.md:31 | Moved the three-day limit here from the hero so it is stated once, next to the customer's storage question. |
| product-pages/cooler-tote.md | sense | It is part of [Camp Kitchen](/categories/camp-kitchen/). | Find food and cooking gear to pack in it under [Camp Kitchen](/categories/camp-kitchen/). | Brief: Step 4 sibling repetition | Same sentence appeared on sibling page camp-kit.md. Kept there, reworded here with the same link. |
| product-pages/cooler-tote.md | voice | ## Carry the day's food cold | ## Keep your camp food cold | /.spec/shared/business/brand/voice.md:17 | Heading repeated the "a day of food" capacity claim the spec sheet does not carry. |
| product-pages/camp-kit.md | sense | a utensil roll and a dish tub. One kit per order. The frame ships in a second parcel. | a utensil roll and a dish tub. One kit per order. | /.spec/shared/business/products/sample-products/camp-kit.md:50 | The two-parcel fact was stated in the very next line of the hero as well. Kept the record's price line. |
| product-pages/camp-kit.md | sense | This is a bundled order, and the frame ships in a second parcel. The table frame travels separately from the rest of the kit, so watch for two deliveries. | This is a bundled order, so watch for two deliveries. | /.spec/shared/business/products/sample-products/camp-kit.md:17-18 | Repeated the hero's "frame travels separately" line within the page. The `bundle_fulfilment` fact remains in the hero and the specifications table. |
| category-pages/camp-kitchen.md | sense | Shelf-stable food, a soft cooler and a full cooking setup, sold direct to campers. Every listing says what ships in the box. | Shelf-stable food, a soft cooler and a full cooking setup, sold direct to campers. | Brief: Step 4 repetition | "Every listing says what ships in the box" repeated the category-intro paragraph, which says it in fuller form. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed 4 pages in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). Made 13 edits. Purchase facts with `state: known` are now present on all three product pages. `check-review-edit.ts check` exits 0.
- Decisions: H1s kept. Category H1 "Camp Kitchen" equals `category_name`, and product H1s equal `product_name`. contracts.md lists no product or category H1 source, and `seo.title` is never the source. Kept "ice keeps overnight in a car in summer" because the product record and spec back it, and it matches the owner's habit of naming the limit. Repeated price and two-parcel lines in the CTA sections were kept because they sit next to checkout, which the owner asks for. No `brand/approved-copy.md` exists and no page carries approved markers, so there are no approved-text conflicts.
- Open: pantry-pack.md's writer Handoff Notes (after `<!-- METADATA -->`, left byte-identical) still say the page gives no sale quantity. That is now stale because the review added it. pantry-pack.md frontmatter lacks `created`, `skill`, `status` and `business`, and it has a `title` key. Frontmatter is out of review scope, so the writer must fix it. The pantry-pack record description still says "Nine shelf-stable meals ... two people eat well for four days", which conflicts with the 24-pouch supplier sale unit. The client should correct the record. The cooler-tote storage spec "store at 4-8 °C" reads oddly next to the car-overnight answer. The client should confirm what it means. Cooler-tote "plan on a bigger cooler" points to a product the store does not sell (taste).

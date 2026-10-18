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
| category-pages/camp-kitchen.md | sense | The box list is the promise. Every listing says what ships, down to the sale unit. If a bundle ships in two parcels, the page says so before checkout. | The box list is the promise, down to the sale unit. If a bundle ships in two parcels, the page says so before checkout. | /.spec/shared/business/business/info.md:20 | "Every listing says what ships" repeated the hero line "Each listing says what ships in the box." on the same page. |
| product-pages/camp-kit.md | sense | Everything you need to cook a real meal, nothing you don't. The box list is the promise: | What ships in the box: | /.spec/shared/business/brand/voice.md:11-12 | Both owner phrases already carry the Camp Kitchen category page hero and intro. Repeated on the product page they read as boilerplate. |
| product-pages/camp-kit.md | sense | If it ships in two parcels, we say so. This one does. The table frame travels separately, so the kit leaves Bozeman, MT in two parcels. | If it ships in two parcels, we say so. This one does: the table frame travels separately from Bozeman, MT. | /.spec/shared/business/products/sample-products/camp-kit.md:49 | "Two parcels" was stated twice in one paragraph. |
| product-pages/camp-kit.md | sense | \| Stove \| Two burners, 8,000 BTU per burner \| / \| Cook set \| 2 pots, 1 pan, 4 bowls, 4 cups \| / \| Prep table \| Folding, 60 x 40 cm \| / \| Utensils \| Steel utensil roll \| / \| Dish tub \| Collapsible \| / \| Ships \| Two parcels from Bozeman, MT \| | (rows removed; table keeps Stove weight, Cook set material, Table load, Bundle) | camp-kit.yaml product_specifications | The rows repeated the box list and the shipping line word for word. The Ships row also repeated the Bundle row. The table now holds the spec's product_specifications. |
| product-pages/cooler-tote.md | sense | The tote has a stiff base, a welded liner and a lid that opens flat. You reach the bottom without unpacking the whole bag. The base is rigid, so it stands when loaded. | The lid opens flat, so you reach the bottom without unpacking the whole bag. The base is rigid, so it stands when loaded. | /.spec/shared/business/products/sample-products/cooler-tote.md:28,34-36 | The base, liner and flat lid were each described twice in two paragraphs. |
| product-pages/cooler-tote.md | record | Plan on overnight. Ice keeps overnight in a car in summer, and no longer than that. | (removed) | /.spec/shared/business/products/sample-products/cooler-tote.md:30 | This repeated the hero line. "No longer than that" also goes beyond the record, which says only that it is not a three-day cooler. |
| product-pages/cooler-tote.md | sense | \| Liner \| Welded, leak-proof, drains at one corner \| / \| Base \| Rigid, stands when loaded \| / \| Carry \| Shoulder strap and two grab handles \| / \| Ships \| One parcel from Bozeman, MT \| | (rows removed; table keeps Capacity, Empty weight, Outer, Storage) | cooler-tote.yaml product_specifications | The rows repeated the description prose on the same page. |
| product-pages/cooler-tote.md | record | Need cold food for a weekend in the car? Add the tote to your cart. | Need ice to last the night in the car? Add the tote to your cart. | /.spec/shared/business/products/sample-products/cooler-tote.md:30 | "A weekend in the car" implies more than the recorded limit of overnight in a car in summer. |
| product-pages/cooler-tote.md | sense | Pair it with the [Pantry Pack](/products/pantry-pack/) or the [Camp Kitchen Kit](/products/camp-kit/), or see the full [Camp Kitchen](/categories/camp-kitchen/) range. | Bring the [Pantry Pack](/products/pantry-pack/) for meals that need no fridge, cook on the [Camp Kitchen Kit](/products/camp-kit/), or browse all of [Camp Kitchen](/categories/camp-kitchen/). | /.spec/shared/business/products/sample-products/pantry-pack.md:28 | Same sentence as on the sibling Pantry Pack page. Reworded for this page with the same links. |
| product-pages/pantry-pack.md | sense | One sale unit is a case of 24 pouches. The pouches are resealable, with no tins and no glass. | The pouches are resealable, with no tins and no glass. | /.spec/shared/business/products/sample-products/pantry-pack.md:10 | The case of 24 pouches is already in the hero and the specifications table. |
| product-pages/pantry-pack.md | sense | \| Sale unit \| Case of 24 pouches \| / \| Ships \| One parcel from Bozeman, MT \| | (rows removed; table keeps Pouches per case, Shelf life, Weight, Storage) | pantry-pack.yaml product_specifications | Sale unit repeated Pouches per case. Ships repeated the shipping line in the description. |
| product-pages/pantry-pack.md | sense | Pair it with the [Cooler Tote](/products/cooler-tote/) or the [Camp Kitchen Kit](/products/camp-kit/), or see the full [Camp Kitchen](/categories/camp-kitchen/) range. | Boil the water on the [Camp Kitchen Kit](/products/camp-kit/) stove, keep chilled food in the [Cooler Tote](/products/cooler-tote/), or browse all of [Camp Kitchen](/categories/camp-kitchen/). | /.spec/shared/business/products/sample-products/cooler-tote.md:28, pantry-pack.md:37 | Same sentence as on the sibling Cooler Tote page. Reworded for this page with the same links. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed 4 pages in 2 batches: category (camp-kitchen) and product (pantry-pack, cooler-tote, camp-kit). Made 12 edits. The pages have no approved spans, and brand/approved-copy.md does not exist (voice.md:3 says "Approved copy: none").
- Decisions: the category H1 "Camp Kitchen" stays. It equals `category_name`, and the lane forbids `seo.title` ("Camp Kitchen Gear") as the H1 source. Each product H1 equals `product_name`. Spec tables now hold only each spec's `product_specifications` rows. Rows the writer added repeated the prose. The camp-kit page still states the two-parcel shipment once each in the hero, description, Bundle row and CTA. This follows the owner's rule (info.md:21) and the customer quote that two-box disclosure drove the purchase. "Add to Cart" in both hero and CTA is the button label, not repeated prose.
- Open: the cooler-tote record says "store at 4-8 °C" (supplier spec sheet). The client support question asks whether the tote can sit in a car overnight (voc/research.md:25). Read next to "ice keeps overnight in a car", the storage line is unclear: it does not say whether it means the tote or its contents. The client should confirm what the supplier line means. The writer left that customer question unused. Once the storage line is clarified, the CTA could answer it in the customer's words. The pantry-pack quote attribution says "after a four-day trip". This is record context, not a serving claim, but the client may prefer to drop it given the spec's no-serving-claim note.

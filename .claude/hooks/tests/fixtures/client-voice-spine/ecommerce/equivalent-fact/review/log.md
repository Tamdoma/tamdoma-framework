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
| category-pages/camp-kitchen.md | sense | Granite Run Supply sells camp kitchen gear direct to campers. This category holds three products, not the widest catalogue. It is the kit we actually cook on. | Granite Run Supply sells camp kitchen gear direct to campers. It is not the widest catalogue. | .spec/shared/business/business/info.md:19 | "Three products" and "the gear we cook on" already stated in the hero. Repeated passage within the page. |
| category-pages/camp-kitchen.md | sense | The box list is the promise. Each page names what ships and the unit you buy. If a bundle ships in two parcels, the page says so before checkout. | The box list is the promise. If a bundle ships in two parcels, the page says so before checkout. | .spec/shared/business/business/info.md:20 | Repeats the hero line "Every listing says what ships in the box, down to the sale unit." |
| product-pages/camp-kit.md | record | The stove packs into the cook set and the table folds flat. | The stove packs into the cook set and the table folds. | .spec/shared/business/products/sample-products/camp-kit.md:31 | Record says the table folds to the length of the crate, not flat. Narrowed to what the record supports. |
| product-pages/camp-kit.md | sense | The box list is the promise. If it ships in two parcels, we say so: the frame ships in a second parcel. | The box list is the promise. If it ships in two parcels, we say so. | .spec/shared/business/products/sample-products/camp-kit.md:16 | Second-parcel fact already stated in the hero before checkout. Repeated passage within the page. |
| product-pages/camp-kit.md | sense | 60 x 40 cm, with a 15 kg load. | 60 x 40 cm. Table load: 15 kg. | .spec/shared/business/products/sample-products/camp-kit.md:45 | "With a 15 kg load" reads as if the table ships loaded. Restated as the record's rating. |
| product-pages/camp-kit.md | sense | Back to [Camp Kitchen](/categories/camp-kitchen/). | (removed) | Writer brief 7. Structural outputs | Second Camp Kitchen link on the page, repeated with the cta link and on sibling cooler-tote. The cta link keeps the spec internal link. |
| product-pages/camp-kit.md | sense | USD 329.00 for one kit. The frame ships in a second parcel. Browse the rest of [Camp Kitchen](/categories/camp-kitchen/). | USD 329.00 for one kit. Browse the rest of [Camp Kitchen](/categories/camp-kitchen/). | .spec/shared/business/products/sample-products/camp-kit.md:16 | Third repeat of the second-parcel sentence. Hero keeps it, spec table keeps the Bundle row. |
| product-pages/cooler-tote.md | sense | The lid opens flat, so you reach the bottom without unpacking the whole bag. The base is rigid, so the tote stands when loaded. | The lid opens flat, so you reach the bottom without unpacking the whole bag. | .spec/shared/business/products/sample-products/cooler-tote.md:36 | Repeats the "Rigid base / The tote stands when loaded." feature block on the same page. |
| product-pages/cooler-tote.md | sense | ### How long ice lasts Ice keeps overnight in a car in summer. It is not a three-day cooler. | (removed) | .spec/shared/business/products/sample-products/cooler-tote.md:31 | Same two sentences already in the hero. Hero keeps the limit. |
| product-pages/cooler-tote.md | sense | Back to [Camp Kitchen](/categories/camp-kitchen/). | (removed) | Writer brief 7. Structural outputs | Second Camp Kitchen link on the page, repeated on sibling camp-kit. The cta link keeps the spec internal link. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in two batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 10 edits on 3 pages. pantry-pack needed no edit.
- Decisions: pantry-pack states the sale unit as "24 pouches per case". It means the same as the purchase fact "case of 24 pouches", so it passes untouched. Every `known` purchase fact (pantry-pack sale quantity, cooler-tote sale quantity and storage, camp-kit sale quantity and bundle) is present in the visible copy. H1s match `product_name` and `category_name`. contracts.md lists no H1 source for product or category pages, and titles are not edited anyway. The "Add to Cart", "Shop Camp Kitchen" button labels and the cta "Browse the rest of Camp Kitchen" line repeat across sibling pages as UI labels, not passages, and were kept. No approved markers exist on any page and `brand/approved-copy.md` does not exist. voice.md says "Approved copy: none".
- Open: The cooler-tote page does not answer the recorded customer question about leaving the tote in the car overnight beyond "Ice keeps overnight in a car in summer" and "Store at 4-8 °C". The owner should confirm how those two facts fit together. The writer left out record-backed lines (pantry-pack "nine meals, two people for four days", cooler-tote "two 2-litre bottles plus a small lidded box", camp-kit "fits one plastic crate") on a strict reading of the voice rule. They are in the product records, so the owner may want them back. The camp-kit "frame" is not defined in the records.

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
| category-pages/camp-kitchen.md | sense | Granite Run Supply sells camp kitchen gear direct to campers, online only. This is one category with three products. | (removed) | Step 4 repeat rule | Repeats the hero line "Three products, sold direct online." on the same page. |
| category-pages/camp-kitchen.md | sense | Every listing says what ships in the box, down to the sale unit. If a bundle ships in two parcels, the page says so before checkout. | If a bundle ships in two parcels, the page says so before checkout. | Step 4 repeat rule | First sentence repeats the hero line "Every page lists what ships in the box, down to the sale unit." |
| product-pages/pantry-pack.md | sense | One sale unit is a case of 24 pouches. The pouches are resealable, with no tins and no glass. Sealed, they keep for 18 months. | The pouches are resealable, with no tins and no glass. Sealed, they keep for 18 months. | Step 4 repeat rule | Sale unit is already stated in the hero, specifications and CTA. Body prose repeated it. |
| product-pages/cooler-tote.md | sense | Ice keeps overnight in a car in summer. For a trip longer than that, this is the wrong cooler. | (removed) | Step 4 repeat rule | Repeats the hero line "Ice keeps overnight in a car in summer. It is not a three-day cooler." |
| product-pages/cooler-tote.md | sense | The storage temperature is store at 4-8 °C. For the car, ice keeps overnight in summer. | In a car in summer, ice keeps overnight. | /.spec/shared/business/products/sample-products/cooler-tote.md:31 | "The storage temperature is store at" is ungrammatical and repeats "Store at 4-8 °C." two lines above. The answer to the customer's car question is kept, in plain words. |
| product-pages/camp-kit.md | sense | Two parcels, stated up front: the frame ships in a second parcel. That is the frame of the folding prep table. Everything else ships in the first. | Two parcels, stated up front: the folding prep table's frame travels separately. Everything else ships in the first parcel. | /.spec/shared/business/products/sample-products/camp-kit.md:50 | Repeated the hero sentence "The frame ships in a second parcel." word for word. Now it only says which frame, as the record does. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed 4 pages in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). Made 6 edits, all repeat or sense fixes. Every `state: known` purchase fact (pantry-pack sale quantity, cooler-tote sale quantity and storage, camp-kit sale quantity and bundle fulfilment) is in the visible copy, so no record-lens inserts were needed. Prices, specs and product claims match the product records. All three VoC quotes appear verbatim. No approved-text markers are on any page and `brand/approved-copy.md` does not exist, so there are no approved-text conflicts.
- Decisions: the purchase facts restated in the hero, the specifications table and the CTA block were kept. Those are separate buy-box slots, and the owner's rule says the two-parcel note shows before checkout. Only repeats in body prose were removed. H1s and titles were not touched. The category H1 "Camp Kitchen" equals `category_name` and the product H1s equal `product_name`. The contracts' H1 source list has no category or product entry, so the writer's choice stands.
- Open: the category hero CTA "Shop Camp Kitchen" sits on the Camp Kitchen page itself and has no target. The client should confirm the label or give a target. On cooler-tote, the supplier storage line "Store at 4-8 °C." sits next to a customer question about leaving the tote in the car overnight. The client should confirm what the 4-8 °C storage rule applies to (the tote or its contents) so the answer can be clearer.

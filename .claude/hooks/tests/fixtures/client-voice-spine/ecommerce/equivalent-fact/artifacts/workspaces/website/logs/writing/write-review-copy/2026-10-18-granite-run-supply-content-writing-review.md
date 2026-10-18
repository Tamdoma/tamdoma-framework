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
| category-pages/camp-kitchen.md | sense | Three products, each listed down to the sale unit: shelf-stable meals, a soft cooler and a full cooking kit. | Three products: shelf-stable meals, a soft cooler and a full cooking kit. | Step 4 repeat rule | "down to the sale unit" repeated in the intro line "Every listing says what ships in the box, down to the sale unit." Kept the owner's line in the intro. |
| category-pages/camp-kitchen.md | sense | [Shop Camp Kitchen gear](/products/camp-kit/) | [Shop the Camp Kitchen Kit](/products/camp-kit/) | .spec/workspaces/website/context/writing/granite-run-supply/unit-specs/internal-links.yaml:13 | Label promised the whole category but the link opens one product page. Label now names the linked product. |
| category-pages/camp-kitchen.md | sense | Granite Run Supply sells camp kitchen gear direct to campers online. This category holds three products. We sell | Granite Run Supply sells camp kitchen gear direct to campers online. We sell | Step 4 repeat rule | "Three products" already stated in the hero. |
| product-pages/camp-kit.md | voice | This is the setup the owner cooks on for a week. | This is the setup we cook on for a week. | .spec/shared/business/products/sample-products/camp-kit.md:29 | Third-person "the owner" breaks Priya's first-person voice. Record says "the setup we cook on for a week". |
| product-pages/camp-kit.md | sense | The frame ships in a second parcel because the table frame travels separately. Ships from Bozeman, MT. Expect two boxes, not one. | The table frame travels separately, so the kit ships from Bozeman, MT in two parcels. Expect two boxes, not one. | .spec/shared/business/products/sample-products/camp-kit.md:50 | Opening sentence repeated the hero sentence "The frame ships in a second parcel." The purchase fact stays in the hero and spec table. |
| product-pages/cooler-tote.md | sense | 28 litres, a stiff base, a welded liner and a lid that opens flat. Ice keeps overnight in a car in summer. It is not a three-day cooler. | 28 litres, a stiff base, a welded liner and a lid that opens flat. | Step 4 repeat rule | The ice limit was stated three times on the page. Kept once, under "How long ice lasts". |
| product-pages/cooler-tote.md | sense | Ice keeps overnight in a car in summer. It does not keep ice for three days. A customer asked before a weekend trip: "Does the tote have to go straight in a fridge, or can it sit in the car overnight?" Store the tote at 4-8 °C. For overnight in a car in summer, ice keeps, as above. | A customer asked before a weekend trip: "Does the tote have to go straight in a fridge, or can it sit in the car overnight?" Ice keeps overnight in a car in summer. It does not keep ice for three days. Store the tote at 4-8 °C. | .spec/shared/business/products/sample-products/cooler-tote.md:31 | Removed the repeat and the unclear "as above". The question now comes before its answer. The storage purchase fact stays word for word. |
| product-pages/cooler-tote.md | sense | - Welded leak-proof liner that drains at one corner / - Rigid base / - Lid that opens flat, no lid flop / - Shoulder strap and two grab handles | - Welded leak-proof liner that drains at one corner / - Shoulder strap and two grab handles | Step 4 repeat rule | Rigid base and flat lid were already in the paragraph above. They also did not fit the "Built to carry and drain" heading. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 pages. One category batch (camp-kitchen) and one product batch (pantry-pack, cooler-tote, camp-kit). Made 8 edits on 3 pages. No approved markers exist on any page, and `brand/approved-copy.md` does not exist. voice.md says "Approved copy: none". No titles changed.
- Decisions: The pantry-pack sale unit "24 pouches per case" means the same as the purchase fact "case of 24 pouches", so it passes untouched per lane step 7. All known purchase facts are present on every product page. Sale quantity, storage 4-8 °C and the frame's second parcel are each checked against the unit spec and product record. Every price, the Bozeman, MT origin and each spec value match the business records. All three customer quotes match voc/research.md word for word. The category H1 "Camp Kitchen" uses `category_name`. contracts.md gives no H1 source for category or product pages, and the lane bars `seo.title`, so it stays. Repeating the sale unit and price in the hero, spec table and CTA is normal for a product page and is not counted as a repeated passage.
- Open: The owner should confirm how "store at 4-8 °C" fits with the tote sitting in a car overnight in summer. The page states both record facts, but a reader may see them as conflicting. Taste note: pantry-pack links to Camp Kitchen twice, once in the description and once in the CTA.

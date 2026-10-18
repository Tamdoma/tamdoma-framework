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
| product-pages/pantry-pack.md | record | One sale unit is a case of 12 pouches | One sale unit is a case of 24 pouches | /.spec/shared/business/products/sample-products/pantry-pack.md:10 | Contradicted purchase_facts sale_quantity "case of 24 pouches". |
| product-pages/pantry-pack.md | record | A case of 12 pouches, enough for a four-day trip for two. | A case of 24 pouches. It ships from Bozeman, MT in one parcel. | /.spec/shared/business/products/sample-products/pantry-pack.md:10, :48 | Wrong pouch count. The "four-day trip for two" duration comes from the "nine meals" description that conflicts with the supplier sale unit, and voice.md bars quantity claims the spec sheet does not carry. Parcel count is from the record Price section. |
| product-pages/pantry-pack.md | record | Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Everything in the pack needs boiling water only. Nothing needs a fridge and nothing needs a pan. | /.spec/shared/business/products/sample-products/pantry-pack.md:28 | "A single stove is enough for the whole trip" has no record. Replaced with the record's own line. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. | The pack is built around what actually gets eaten at camp. | /.spec/shared/business/products/sample-products/pantry-pack.md:30; brand/voice.md:8 | "Sized for two people" is a capacity claim the spec sheet does not carry. "Rather than eating bars" has no record. |
| product-pages/pantry-pack.md | record | Weight: 3.1 kg | Weight: 3.1 kg per case | /.spec/shared/business/products/sample-products/pantry-pack.md:43 | Record gives weight per case. |
| product-pages/pantry-pack.md | brief | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water. / USD 96.00 per case of 24 pouches / [Add to Cart](/products/pantry-pack/) | writer-brief.md "7. Structural outputs"; pantry-pack.yaml product_price | Hero lacked the value line and CTA line, and the page never stated the price. Matches sibling product heroes. |
| product-pages/pantry-pack.md | brief | (no customer quote on page) | A customer wrote after a four-day trip with the pack: "I got exactly what the page said, right down to the pouch count." | /.spec/shared/business/voc/research.md:13-15; writer-brief.md "3. Voice-of-customer method" | The only pantry-pack review was dropped. Quoted as recorded. |
| product-pages/cooler-tote.md | sense | The lid opens flat, so you can reach the bottom without lid flop. | The lid opens flat, so you can reach the bottom without unpacking the whole bag. | /.spec/shared/business/products/sample-products/cooler-tote.md:29 | Mixed two record lines into a sentence that does not make sense. |
| product-pages/cooler-tote.md | sense | Store at 4-8 °C. One customer asked before buying: "Does the tote have to go straight in a fridge, or can it sit in the car overnight?" Ice keeps overnight in a car in summer, and the tote itself is stored at 4-8 °C. | One customer asked before buying: "Does the tote have to go straight in a fridge, or can it sit in the car overnight?" The supplier spec sheet says to store the tote at 4-8 °C. | /.spec/shared/business/products/sample-products/cooler-tote.md:14 | Storage stated twice and the overnight line repeated from the section above. Kept one of each. |
| product-pages/camp-kit.md | sense | One kit per order. The frame ships in a second parcel. The record notes that the table frame travels separately, and the kit ships from Bozeman, MT in two parcels. | One kit per order. It ships from Bozeman, MT in two parcels because the table frame travels separately. | /.spec/shared/business/products/sample-products/camp-kit.md:50 | "The record notes" is writer process text. "Frame ships in a second parcel" repeated the hero line. |
| product-pages/camp-kit.md | sense | That was the reason I bought." Expect two boxes. | That was the reason I bought." | writer-brief.md "6. Clear sentences" | "Expect two boxes" repeated the CTA's "Expect two parcels". |
| category-pages/camp-kitchen.md | sense | Three products, each listed down to what ships and how it ships. The box list is the promise. | Three products. The box list is the promise. | /.spec/shared/business/business/info.md:20 | Repeated the intro's "Every listing says what ships in the box". |
| category-pages/camp-kitchen.md | sense | [See the three products](/products/pantry-pack/) | [Shop the Pantry Pack](/products/pantry-pack/) | internal-links.yaml:5-7 | Anchor promised three products but linked one product page. |
| category-pages/camp-kitchen.md | sense | Granite Run Supply sells camp kitchen gear direct to campers. One category, three products. | Granite Run Supply sells camp kitchen gear direct to campers. | /.spec/shared/business/products/catalog-overview.md:5 | "Three products" repeated the hero. |
| category-pages/camp-kitchen.md | voice | We sell the kit the owner cooks on at camp, not the widest catalogue. | We sell the kit we actually cook on at camp, not the widest catalogue. | /.spec/shared/business/business/info.md:19 | "We" plus "the owner" mixed voices. Restored the owner's words. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 15 edits. No approved text exists (voice.md: "Approved copy: none", no approved markers on pages). Titles and H1s untouched. Purchase facts with `state: known` now appear on every product page.
- Decisions: The pantry-pack record description says "Nine shelf-stable meals" for two people over four days, which conflicts with the supplier sale unit of 24 pouches. The supplier value wins per the spec notes, so the page carries no meal count or duration claim. The cooler-tote storage (4-8 °C) and "ice keeps overnight in a car" records sit uneasily together. The page states both facts once and makes no claim reconciling them. Category H1 "Camp Kitchen" is left as written: titles are not edited and contracts.md lists no category H1 source.
- Open: Client should resolve the pantry-pack record conflict (nine meals vs 24 pouches) and clarify what "store at 4-8 °C" means for the cooler tote, since a customer asked about leaving it in a car. Pantry-pack's fixture HTML comment (planted wrong sale quantity) and its writer Handoff Notes after METADATA still describe "12 pouches". Both are non-rendered writer notes, and the METADATA tail stays byte-identical under the lane. Cart links point at each product route because no cart route exists in the spec.

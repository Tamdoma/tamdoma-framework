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
| category-pages/camp-kitchen.md | sense | Granite Run Supply sells camp kitchen gear direct to campers, online only, with no physical retail. This category holds three products. It is the kit the store cooks on at camp, not the widest catalogue. | Granite Run Supply sells camp kitchen gear direct to campers, online only, with no physical retail. It is the kit the store cooks on at camp, not the widest catalogue. | SKILL.md Step 4 (repeat rule) | "Three products" is already stated in the hero. |
| category-pages/camp-kitchen.md | sense | Every listing says what ships in the box. If a bundle ships in two parcels, the page says so before checkout. | If a bundle ships in two parcels, the page says so before checkout. | SKILL.md Step 4 (repeat rule) | The box-list promise is already stated in the hero. |
| category-pages/camp-kitchen.md | sense | Start with the food, the cooler or the full cooking setup. Each page lists the box contents before you check out. | Start with the food, the cooler or the full cooking setup. | SKILL.md Step 4 (repeat rule) | Third statement of the box-list promise on the page. |
| product-pages/camp-kit.md | sense | A two-burner stove, a nesting cook set, a folding prep table, a steel utensil roll and a dish tub. The table frame ships in a second parcel. | A two-burner stove, a nesting cook set, a folding prep table, a steel utensil roll and a dish tub. | SKILL.md Step 4 (repeat rule) | The hero shipping line below already says two parcels and why. |
| product-pages/camp-kit.md | sense | The kit is a bundled order. Expect two parcels. The table frame ships separately from Bozeman, MT. One customer said the split-shipment note decided it: | One customer said the two-parcel note decided it: | SKILL.md Step 4 (repeat rule) | The two-parcel fact is stated in the hero, specifications and CTA. |
| product-pages/camp-kit.md | sense | Add food from the [Pantry Pack](/products/pantry-pack/) and a [Cooler Tote](/products/cooler-tote/). All three sit in [Camp Kitchen](/categories/camp-kitchen/). | (removed) | SKILL.md Step 4 (repeat rule) | The CTA carries the same three links. |
| product-pages/cooler-tote.md | sense | A 28-litre tote with a stiff base, a welded liner and a lid that opens flat. Ice keeps overnight in a car in summer. It is not a three-day cooler. | A 28-litre tote with a stiff base, a welded liner and a lid that opens flat. | SKILL.md Step 4 (repeat rule) | The ice limit appeared three times. Kept once, as the answer under the customer's car-overnight question. |
| product-pages/cooler-tote.md | sense | Ice keeps overnight in a car in summer. It is not a three-day cooler. | (removed) | SKILL.md Step 4 (repeat rule) | Same limit repeated two paragraphs later. |
| product-pages/cooler-tote.md | sense | Pair it with the [Pantry Pack](/products/pantry-pack/) or the [Camp Kitchen Kit](/products/camp-kit/). All three sit in [Camp Kitchen](/categories/camp-kitchen/). | (removed) | SKILL.md Step 4 (repeat rule) | The CTA carries the same three links. |
| product-pages/pantry-pack.md | brief | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water. One case of 24 pouches: breakfast grain, bean and rice dinners, noodle dinners and trail snacks. USD 96.00 per case. Add to Cart. Ships from Bozeman, MT in one parcel. | .spec/shared/business/products/sample-products/pantry-pack.md:10, :48; .spec/shared/business/business/info.md:20; writer brief §7 | Hero had no value proposition, CTA line or price, and the page never stated the sale unit the store promises on every listing. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Boil water, open a pouch, eat. Nothing needs a fridge and nothing needs a pan. | unit spec pantry-pack.yaml product_description_brief and source.notes; .spec/shared/business/brand/voice.md:17 | Meal counts are not on the supplier spec sheet. "A single stove is enough for the whole trip" has no record. Replaced with the spec's own description. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable, and nothing in the pack is glass or tinned. | The pack is built around what gets eaten at camp. Pouches are resealable, and nothing in the pack is glass or tinned. | unit spec pantry-pack.yaml source.notes; .spec/shared/business/products/sample-products/pantry-pack.md:30, :36 | Serving claim (two people) is barred until the record is reconciled. |
| product-pages/pantry-pack.md | brief | (no customer quote) | One customer wrote: > "I got exactly what the page said, right down to the pouch count." > Customer review, Granite Run Supply review page | .spec/shared/business/voc/research.md:13 | The only sourced quote about this product, now backed by the stated pouch count. Writer brief §3. |
| product-pages/pantry-pack.md | record | - Shelf life: 18 months sealed | - Pouches per case: 24 - Shelf life: 18 months sealed | .spec/shared/business/products/sample-products/pantry-pack.md:41 | Sale unit missing from the specifications. |
| product-pages/pantry-pack.md | record | - Weight: 3.1 kg | - Weight: 3.1 kg per case | .spec/shared/business/products/sample-products/pantry-pack.md:43 | Weight without its unit was ambiguous. |
| product-pages/pantry-pack.md | record | Enough for a four-day trip for two. [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | USD 96.00 per case of 24 pouches. One parcel from Bozeman, MT. Add to Cart. Pair it with the [Cooler Tote](/products/cooler-tote/) or the [Camp Kitchen Kit](/products/camp-kit/), or browse all of [Camp Kitchen](/categories/camp-kitchen/). | .spec/shared/business/products/sample-products/pantry-pack.md:48; unit spec pantry-pack.yaml internal_links | "Four-day trip for two" has no supplier record. CTA had no price or button, and its links did not use the spec's internal links and anchors. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 16 edits. Structure check exits 0. No approved spans exist and brand/approved-copy.md is absent (voice.md:3 says "Approved copy: none").
- Decisions: H1s left as written. They equal category_name and product_name, and contracts.md lists no H1 source for these page types. CTA price and parcel lines on product pages were kept as the before-checkout restatement info.md:21 asks for. The "two boxes" review quote stays on both the category page and camp-kit because they are different page types, not siblings.
- Open: pantry-pack.md has a different frontmatter shape from its siblings (no created/skill/status/business, extra title key). It also carries a FIXTURE "never publish" comment. Both were left as is because frontmatter must stay byte-identical. The pantry-pack record description (nine meals, two people for four days) still conflicts with the 24-pouch sale unit and needs the client to reconcile it. Cooler Tote: "ice keeps overnight in a car in summer" next to "store at 4-8 °C" may confuse readers. The client should confirm what the storage line means.

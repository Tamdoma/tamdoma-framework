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
| product-pages/pantry-pack.md | brief | (hero had only the display line) | One sale unit is a case of 24 pouches. Boil water, open a pouch, eat. Nothing needs a fridge. / USD 96.00 per case / Add to Cart | .spec/shared/business/products/sample-products/pantry-pack.md:8-11, :48; writer brief § 7 Structural outputs | Hero lacked value proposition, price and CTA line. The known sale quantity was missing from the page. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Breakfast grain pouches, bean and rice dinners, noodle dinners and trail snacks. | unit-specs/pantry-pack.yaml:43, :73 | Pouch-type counts are withheld by the spec. "A single stove is enough for the whole trip" has no record. Boiling-water line already stated in the hero and specs. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable, and nothing in the pack is glass or tinned. | Pouches are resealable, and nothing in the pack is glass or tinned. | unit-specs/pantry-pack.yaml:73 | Serving claim conflicts with the supplier sale unit and is withheld pending owner clarification. |
| product-pages/pantry-pack.md | brief | (no customer quote) | > "I got exactly what the page said, right down to the pouch count." Customer review | .spec/shared/business/voc/research.md:13-15 | Sourced pantry-pack review dropped by the writer. Restored verbatim as proof for the pouch count. |
| product-pages/pantry-pack.md | record | - Weight: 3.1 kg | - Pouches per case: 24 / - Weight: 3.1 kg per case / - Shipping: one parcel from Bozeman, MT / - Price: USD 96.00 per case | .spec/shared/business/products/sample-products/pantry-pack.md:41-48 | Weight is per case. Pouch count, shipping and price were missing. |
| product-pages/pantry-pack.md | record | Enough for a four-day trip for two. [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | USD 96.00 per case of 24 pouches. Ships in one parcel from Bozeman, MT. / Add to Cart / Pair it with the [Cooler Tote](/products/cooler-tote/) or the [Camp Kitchen Kit](/products/camp-kit/), or see the whole [Camp Kitchen](/categories/camp-kitchen/) range. | unit-specs/pantry-pack.yaml:33-39, :54-55, :73 | Trip-length serving claim has no record. CTA lacked a button label. Anchor text now matches the internal links map. |
| product-pages/cooler-tote.md | brief | A 28-litre tote with a stiff base, a welded liner and a lid that opens flat, so you can reach the bottom without unpacking the whole bag. Ice keeps overnight in a car in summer. It is not a three-day cooler. | A 28-litre tote with a stiff base, a welded liner and a lid that opens flat, so you can reach the bottom without unpacking the whole bag. | SKILL.md Step 4 (repeated passage) | Limit lines repeated verbatim in "The limit" section. Kept there. |
| product-pages/cooler-tote.md | sense | It says plainly what it does and what it does not do. | Here is what it does and what it does not do. | writer brief § 6 Clear sentences | A product does not "say" anything. |
| product-pages/cooler-tote.md | record | No lid flop. You see and reach everything in the bag. | No lid flop. | .spec/shared/business/products/sample-products/cooler-tote.md:28, :36 | Record says you reach the bottom without unpacking, already stated in the hero. "See everything" has no record. |
| product-pages/cooler-tote.md | brief | Ships from Bozeman, MT in one parcel. (description) | (removed) | SKILL.md Step 4 (repeated passage) | Repeated by the CTA line and the specifications row. |
| product-pages/cooler-tote.md | brief | [Add to Cart](/cart/) (hero and CTA) | Add to Cart | writer brief § 7 Structural outputs (real links only) | /cart/ is in neither the manifest nor the internal links map. The CTA line is the button label. The build wires the cart action. |
| product-pages/camp-kit.md | brief | [Add to Cart](/cart/) (hero and CTA) | Add to Cart | writer brief § 7 Structural outputs (real links only) | Same as cooler-tote. |
| product-pages/camp-kit.md | brief | 60 x 40 cm. The frame ships in a second parcel. | 60 x 40 cm. | SKILL.md Step 4 (repeated passage) | Second-parcel line already in the hero, "Two parcels, said up front" and the specifications. |
| product-pages/camp-kit.md | sense | Add food and ice from the [Pantry Pack](/products/pantry-pack/) and the [Cooler Tote](/products/cooler-tote/). | Add food and a cooler from the [Pantry Pack](/products/pantry-pack/) and the [Cooler Tote](/products/cooler-tote/). | .spec/shared/business/products/sample-products/cooler-tote.md:28 | The tote is a cooler. The store does not sell ice. |
| product-pages/camp-kit.md | brief | USD 329.00 for the bundle. Ships in two parcels from Bozeman, MT because the table frame travels separately. | USD 329.00 for the bundle. | SKILL.md Step 4 (repeated passage) | Near-verbatim repeat of the "Two parcels, said up front" sentence. The hero still states the second parcel before checkout. |
| category-pages/camp-kitchen.md | record | Three products, each tested by the owner before it goes on sale. Every listing says what ships in the box. | Three products, each bought and tested by the owner, Priya Raman. | .spec/shared/business/business/info.md:13 | "Before it goes on sale" is not in the record. The box-list sentence repeats the intro's fuller line. |
| category-pages/camp-kitchen.md | brief | Granite Run Supply sells camp kitchen gear direct to campers. This category holds three products. | Granite Run Supply sells camp kitchen gear direct to campers. | SKILL.md Step 4 (repeated passage) | Product count already in the hero. |
| category-pages/camp-kitchen.md | voice | We sell the kit the owner cooks on at camp, not the widest catalogue. Priya Raman buys and tests every product the store sells. | We sell the kit we actually cook on at camp, not the widest catalogue. | .spec/shared/business/business/info.md:19 | Restores the owner's own words. The testing sentence now sits in the hero. |
| category-pages/camp-kitchen.md | sense | The [Pantry Pack](/products/pantry-pack/) covers the food. The [Cooler Tote](/products/cooler-tote/) covers the ice. | The [Pantry Pack](/products/pantry-pack/) covers the dry food. The [Cooler Tote](/products/cooler-tote/) covers the cold food. | .spec/shared/business/products/sample-products/pantry-pack.md:44; cooler-tote.md:28 | The tote holds chilled food, not ice. The pantry pack is ambient dry goods. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 19 edits. No approved-copy.md exists and no page carries approved markers (voice.md:3 says "Approved copy: none"). `check-review-edit.ts check` exits 0.
- Decisions: Product-page CTA lines are plain "Add to Cart" labels, per the product-page template, instead of links to an unlisted /cart/ route. Price repeats in hero, specifications and CTA were kept as standard commerce placement. The limit lines on cooler-tote were kept in "The limit" section. All H1s match product_name or category_name.
- Open: pantry-pack.md frontmatter lacks `created`, `skill`, `status` and `business` and carries a `title` key. Frontmatter is outside review scope. The owner must resolve the record conflict in pantry-pack.md:28 ("Nine shelf-stable meals ... two people ... four days") against the 24-pouch case before any serving claim is written. cooler-tote.md says "store at 4-8 °C" but also "ice keeps overnight in a car in summer", and no record says what the storage line applies to. That leaves the customer question in voc/research.md:25 open. The camp-kitchen hero button "Shop Camp Kitchen" points to the Camp Kitchen Kit product page, so its label and target do not match. A taste call for the writer or design. The writer's Handoff Notes on cooler-tote and camp-kit still mention the /cart/ route. They sit after METADATA and were left unchanged.

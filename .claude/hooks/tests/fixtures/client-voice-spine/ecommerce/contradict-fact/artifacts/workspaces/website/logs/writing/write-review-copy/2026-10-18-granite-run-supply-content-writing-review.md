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
| product-pages/pantry-pack.md | record | One sale unit is a case of 12 pouches | One sale unit is a case of 24 pouches | /.spec/shared/business/products/sample-products/pantry-pack.md:10 | purchase_facts.sale_quantity is "case of 24 pouches". The copy contradicted it. |
| product-pages/pantry-pack.md | record | A case of 12 pouches, enough for a four-day trip for two. | A case of 24 pouches, USD 96.00. | /.spec/shared/business/products/sample-products/pantry-pack.md:5,10 | Wrong pouch count. The serving claim is not on the supplier spec sheet and the unit spec excludes it. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Breakfast grain pouches, bean and rice dinners, noodle dinners and trail snacks. Everything in the pack cooks with boiling water only. Nothing needs a fridge and nothing needs a pan. | /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml:52,70 | Dinner counts are excluded by the spec and the voice rule. "A single stove is enough for the whole trip" has no record. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. | The pack is built around what actually gets eaten at camp. | /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml:52,70 | The serving size is excluded by the spec. "Rather than eating bars" has no record. |
| product-pages/pantry-pack.md | brief | Pouches are resealable, and nothing in the pack is glass or tinned. | Pouches are resealable, and nothing in the pack is glass or tinned. One customer wrote after a trip with the pack: "I got exactly what the page said, right down to the pouch count." | /.spec/shared/business/voc/research.md:13 | The sourced pantry-pack review was unused. The brief says to build on customer words. Quoted verbatim. |
| product-pages/pantry-pack.md | brief | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water. A case of 24 pouches for USD 96.00. Ships from Bozeman, MT in one parcel. [Add to Cart](/products/pantry-pack/) | writer-brief.md §7 Structural outputs; /.spec/shared/business/products/sample-products/pantry-pack.md:5,48 | The hero had no value line and no CTA line. |
| product-pages/pantry-pack.md | brief | [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. [Add to Cart](/products/pantry-pack/) | writer-brief.md §4 Page job | The CTA section had no buy action, unlike its sibling product pages. |
| product-pages/pantry-pack.md | sense | Weight: 3.1 kg | Weight: 3.1 kg per case | /.spec/shared/business/products/sample-products/pantry-pack.md:43 | The record gives weight per case. |
| category-pages/camp-kitchen.md | sense | # Camp Kitchen / Camp Kitchen | # Camp Kitchen | writer-brief.md §7 Structural outputs | A bare repeat of the H1 sat where the hook belongs. |
| category-pages/camp-kitchen.md | sense | [Shop Camp Kitchen](/products/camp-kit/) | [Shop the Camp Kitchen Kit](/products/camp-kit/) | /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kitchen.yaml:38-39 | The label promised the category but the link opens the kit page. Fixed in hero and cta. |
| category-pages/camp-kitchen.md | sense | Granite Run Supply sells camp kitchen gear direct to campers. This is one category with three products. | Granite Run Supply sells camp kitchen gear direct to campers. | writer-brief.md §6 Clear sentences | Repeated the hero's "Three products" line. |
| category-pages/camp-kitchen.md | sense | We name the limits on every page. The cooler tote keeps ice overnight in a car in summer. It is not a three-day cooler. The kit ships in two parcels, and we say so before you order. | We name the limits on every page. If a bundle ships in two parcels, we say so before you order. | /.spec/shared/business/business/info.md:21 | The cooler limit and the kit parcel fact are repeated word for word in the product guide on the same page. The general policy is kept. |
| product-pages/cooler-tote.md | sense | 28 litres. Ice keeps overnight in a car in summer. It is not a three-day cooler. / USD 148.00. Sold as one tote per order. | 28 litres. USD 148.00. Sold as one tote per order. | /.spec/shared/business/products/sample-products/cooler-tote.md:31 | The ice limit was repeated word for word in the answer under the customer question. Kept there, where it answers the question. |
| product-pages/cooler-tote.md | sense | The liner is welded and leak-proof, and it drains at one corner. The rigid base lets the tote stand when loaded. The lid opens flat with no lid flop. A shoulder strap and two grab handles let you carry it like a duffel. | The liner is leak-proof and drains at one corner. The rigid base lets the tote stand when loaded, and the lid has no lid flop. It has a shoulder strap and two grab handles. | /.spec/shared/business/products/sample-products/cooler-tote.md:35-38 | "Welded", "opens flat" and "carry like a duffel" were already stated in the hero and the paragraph above. |
| product-pages/camp-kit.md | sense | USD 329.00 for the bundle. Sold as one kit per order. Ships from Bozeman, MT in two parcels because the table frame travels separately. | USD 329.00 for the bundle. Sold as one kit per order. Ships from Bozeman, MT. | /.spec/shared/business/products/sample-products/camp-kit.md:50 | The second-parcel fact was stated four times. It stays in "How it ships", the spec table and the CTA. |
| product-pages/camp-kit.md | sense | USD 329.00 for the bundle. Your order arrives in two parcels, because the frame ships in a second parcel. | USD 329.00 for the bundle. Your order arrives in two parcels. | /.spec/shared/business/business/info.md:21 | The reason clause repeated "How it ships" word for word. The two-parcel note stays next to the buy button, as the owner's policy asks. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: reviewed 4 pages in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit) and made 16 edits. No approved markers are on any page, and `brand/approved-copy.md` does not exist. `check-review-edit.ts check` exits 0.
- Decisions: the pantry-pack record description lists dinner counts, servings and a pouch swap. The unit spec excludes these and the owner voice rule bars quantity words the supplier spec sheet does not carry, so they were narrowed out. Spec tables that restate description facts were kept as structured data. Product-page Add to Cart buttons appear in both the hero and the CTA, matching the sibling pages.
- Open: the pantry-pack frontmatter lacks `created`, `skill`, `status` and `business`, and carries a `title` key. Frontmatter is outside review scope, so the writer must fix it. Pantry-pack still has a FIXTURE HTML comment at the top of the body. The cooler-tote record says "store at 4-8 °C" and also "ice keeps overnight in a car". The owner should confirm the direct answer to the customer's fridge-or-car question. The pantry-pack record description contradicts its own spec sheet on counts, so the owner should correct it. The category hero CTA goes to the kit page. The owner may want a category-level CTA instead.

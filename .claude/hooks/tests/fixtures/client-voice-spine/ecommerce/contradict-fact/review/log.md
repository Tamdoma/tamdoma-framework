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
| product-pages/pantry-pack.md | record | - One sale unit is a case of 12 pouches | - One sale unit is a case of 24 pouches | /.spec/shared/business/products/sample-products/pantry-pack.md:10 | Purchase fact `sale_quantity` is "case of 24 pouches". The copy contradicted it. |
| product-pages/pantry-pack.md | record | A case of 12 pouches, enough for a four-day trip for two. [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | Add one case to your cart, or see the rest of the range in [Camp Kitchen](/categories/camp-kitchen/). | /.spec/shared/business/products/sample-products/pantry-pack.md:10; unit spec pantry-pack.yaml `source.notes`, `inputs.internal_links` | Wrong pouch count. The four-day-for-two claim comes from a record line prep dropped because it conflicts with the 24-pouch sale unit. Anchor text now matches the spec's internal link. |
| product-pages/pantry-pack.md | record | Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Everything in the pack cooks with boiling water only. | /.spec/shared/business/products/sample-products/pantry-pack.md:37 | No record says one stove covers a whole trip. Narrowed to the feature line. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable, and nothing in the pack is glass or tinned. | The pack is built around what actually gets eaten at camp. Pouches are resealable, and nothing in the pack is glass or tinned. One customer wrote after a four-day trip: "I got exactly what the page said, right down to the pouch count." | unit spec pantry-pack.yaml `product_description_brief`, `source.notes`; /.spec/shared/business/voc/research.md:13 | "Sized for two people" was dropped by prep as conflicting, and "rather than eating bars" has no record. Replaced with the spec's wording. The pouch-count review is the sourced quote about this product and was missing (Writer Brief 2, 3). |
| product-pages/pantry-pack.md | record | - Weight: 3.1 kg | - Weight: 3.1 kg per case | /.spec/shared/business/products/sample-products/pantry-pack.md:43 | Record gives weight per case. |
| product-pages/pantry-pack.md | brief | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water.<br><br>One sale unit is a case of 24 pouches. Nothing needs a fridge and nothing needs a pan. Ships from Bozeman, MT in one parcel.<br><br>USD 96.00 per case<br><br>Add to Cart | Writer Brief 7 (hero carries hook, value proposition and CTA line); /.spec/shared/business/products/sample-products/pantry-pack.md:28,48 | Hero had only the hook. Price, value line and CTA line were missing. |
| product-pages/cooler-tote.md | sense | It holds a day of chilled food. Ice keeps overnight in a car in summer. It is not a three-day cooler. One tote per order. | It holds a day of chilled food. One tote per order. | /.spec/shared/business/products/sample-products/cooler-tote.md:31 | The ice limit was stated twice on the page. Kept once, in the answer to the customer's car question. |
| product-pages/cooler-tote.md | sense | A soft cooler that holds a day of chilled food and carries like a duffel. It has a stiff base, a welded liner, and a lid that opens flat so you can reach the bottom without unpacking the whole bag.<br><br>It holds two | The tote holds two | /.spec/shared/business/products/sample-products/cooler-tote.md:29 | Repeated the hero (day of food, duffel) and the feature subsections (base, liner, flat lid). |
| product-pages/cooler-tote.md | sense | Carry it like a duffel. | Sling it over a shoulder or lift it by either handle. | /.spec/shared/business/products/sample-products/cooler-tote.md:38 | Repeated the hero hook. New line states the strap and two handles from the record. |
| product-pages/cooler-tote.md | record | Store the tote at 4-8 °C. | Store at 4-8 °C. | /.spec/shared/business/products/sample-products/cooler-tote.md:14 | Record says "store at 4-8 °C" and does not say the tote is the thing stored. |
| product-pages/camp-kit.md | voice | This is the setup the store cooks on for a week, | This is the setup we cook on for a week, | /.spec/shared/business/products/sample-products/camp-kit.md:29; /.spec/shared/business/brand/voice.md:8 | Priya speaks as "we" on this page and in the record. "The store" read as third person. |
| product-pages/camp-kit.md | sense | because the table frame travels separately. The frame ships in a second parcel, and we say so before checkout. One customer | because the table frame travels separately. One customer | /.spec/shared/business/products/sample-products/camp-kit.md:50 | Second-parcel fact was stated twice in one paragraph and again in the hero and heading. |
| category-pages/camp-kitchen.md | sense | Pantry food, a cooler tote and a full cooking kit for campers who cook real meals at camp. Granite Run Supply sells the gear its owner, Priya Raman, cooks on herself. | Pantry food, a cooler tote and a full cooking kit for car campers and overlanders who cook real meals at camp. | /.spec/shared/business/voc/research.md:4 | Owner sentence repeated the intro paragraph. Audience line moved here from the intro. |
| category-pages/camp-kitchen.md | sense | We sell direct to campers, with no physical retail. This category holds three products. | We sell direct to campers, with no physical retail. | /.spec/shared/business/products/catalog-overview.md:14 | Product count already stated twice in the hero. |
| category-pages/camp-kitchen.md | sense | We write for car campers and overlanders who cook real meals at camp and buy gear online. The range is | The range is | /.spec/shared/business/voc/research.md:4 | "We write for" is wrong for a store, and the audience line repeated the hero. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in two batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 15 edits. No approved text exists (voice.md:3 says "Approved copy: none", no approved-copy.md, no approved markers in pages). `check-review-edit.ts check` exits 0.
- Decisions: Category H1 "Camp Kitchen" kept. It equals `category_name`, and the lane forbids `seo.title` as H1 source. The camp-kit purchase facts ("one kit per order", "frame ships in a second parcel") and cooler-tote facts ("one tote per order", "store at 4-8 °C") already appear in copy and were not changed. The "Nobody else tells you..." quote appears on both the category page and camp-kit. They are different page types, so it is not a sibling repeat.
- Open: pantry-pack frontmatter lacks `created`, `skill`, `status` and `business` and carries a FIXTURE comment. The Handoff Notes after its METADATA still say "case of 12 pouches". Both sit in structure the review must keep byte-identical, so the writer must fix them. The pantry-pack record description (pantry-pack.md:28) says "Nine shelf-stable meals" against a 24-pouch case. The client should correct the record. Pantry-pack specifications use a list while siblings use a table (taste).

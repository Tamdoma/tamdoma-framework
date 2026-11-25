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
| product-pages/pantry-pack.md | record | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water.<br><br>USD 96.00 per case. One sale unit is a case of 24 pouches. It ships from Bozeman, MT in one parcel. | inputs.product_record_path (/.spec/shared/business/products/sample-products/pantry-pack.md:5, :8-11, :48) | The known sale_quantity fact was missing, and the product-title brief asks for price and what ships. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip.<br><br>The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable, and nothing in the pack is glass or tinned. | Nine shelf-stable meals for camp cooking, portioned so two people eat well for four days. Boil water, open a pouch, eat. Nothing needs a fridge and nothing needs a pan.<br><br>The pack holds breakfast grain pouches, two bean and rice dinners, two noodle dinners and trail snacks. Swap any pouch for a second of another kind. Pouches are resealable, and nothing in the pack is glass or tinned. | /.spec/shared/business/products/sample-products/pantry-pack.md:28-30, :36 | "A single stove is enough for the whole trip" and "rather than eating bars" have no record. Opening fragment fixed. Brief asks how the product is used, so the record's use line and swap option are added. |
| product-pages/pantry-pack.md | record | - Shelf life: 18 months sealed ... - Weight: 3.1 kg | - Sale unit: case of 24 pouches<br>- Shelf life: 18 months sealed ... - Weight: 3.1 kg per case | inputs.product_record_path (/.spec/shared/business/products/sample-products/pantry-pack.md:8-11, :43) | Specs brief asks for applicable purchase facts. Weight is per case in the record. |
| product-pages/pantry-pack.md | brief | Enough for a four-day trip for two. | Add to cart<br><br>Enough for a four-day trip for two. | pantry-pack.yaml sections.cta.brief.resolution_brief | CTA brief asks for an add-to-cart call to action. None was present. |
| product-pages/pantry-pack.md | record | - Decisions: The page describes the meals and the cooking method only. It gives no sale quantity and no pouch count.<br>- Open: The supplier spec sheet is the only source for the sale unit, and this page does not state one. | - Decisions: Review added the price, the sale unit (case of 24 pouches) and the one-parcel shipment from the product record.<br>- Open: The record says both "nine meals" and "case of 24 pouches" without saying how the pouches make up the meals. Owner to confirm before publishing. | /.spec/shared/business/products/sample-products/pantry-pack.md:28, :34 | Old notes no longer matched the page after the sale-unit fix. |
| category-pages/camp-kitchen.md | sense | Pantry food packs, cooler totes and camp cooking kits, sold direct online to car campers and overlanders. | Pantry food packs, cooler totes and camp cooking kits, sold direct online. | writer-brief § 6 | The audience was stated in the hero, the intro heading and the intro body. The intro keeps it, since its brief asks who the category suits. |
| category-pages/camp-kitchen.md | record | Start with the [pantry food pack](/products/pantry-pack/) | Start with the [Pantry Pack](/products/pantry-pack/) | /.spec/shared/business/products/catalog-overview.md:9 | Product-guide brief says to use the catalog overview. Use the product's real name. |
| category-pages/camp-kitchen.md | record | Choose the [camp cooking kit](/products/camp-kit/) | Choose the [Camp Kitchen Kit](/products/camp-kit/) | /.spec/shared/business/products/catalog-overview.md:11 | Same reason. "Camp cooking kit" is not the product name. |
| product-pages/camp-kit.md | sense | It ships from Bozeman, MT in two parcels, because the table frame ships in a second parcel. | It ships from Bozeman, MT in two parcels, because the table frame travels separately. | /.spec/shared/business/products/sample-products/camp-kit.md:50 | The old reason restated the claim instead of explaining it. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed 4 pages in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). Made 9 edits on 3 pages. cooler-tote.md passed with no edits. Every known purchase fact is now stated on each product page.
- Decisions: There is no brand/approved-copy.md, and voice.md says "Approved copy: none", so no page has approved spans. The FIXTURE comment and the extra `title` key in pantry-pack.md's frontmatter were left as written, because frontmatter and titles are never edited. A purchase fact repeated in a product page's hero and specs was kept, per lanes/website step 4.
- Open:
  - pantry-pack.md uses title case for its H2s ("Meals That Cook With Boiling Water"). The other pages use sentence case. This is a style note only.
  - pantry-pack: the record does not say how the 24 pouches make up the nine meals.
  - cooler-tote: the writer's open question still stands. The record does not say whether "store at 4-8 °C" applies to the tote or to the food.

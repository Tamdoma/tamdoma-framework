---
skill: write-review-copy
result: DONE
coverage: complete
units: []
local_plans:
  - lanes/website
---

# Copy review: granite-run-supply website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| product-pages/pantry-pack.md | record | One sale unit is a case of 12 pouches | One sale unit is a case of 24 pouches | /.spec/shared/business/products/sample-products/pantry-pack.md:10 (inputs.product_record_path, purchase_facts.sale_quantity) | Copy contradicted the known sale quantity. Corrected to the entry's value. |
| product-pages/pantry-pack.md | record | A case of 12 pouches, enough for a four-day trip for two. [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | Add to cart / The Pantry Pack is part of our [camp kitchen gear](/categories/camp-kitchen/), alongside the cooler tote and the full cooking kit. | /.spec/shared/business/products/sample-products/pantry-pack.md:10; unit spec sections.cta.brief | Wrong sale quantity removed (the specifications section states the correct one). The brief asks for an add-to-cart CTA, which was missing. The link moved off click-style words onto words naming its subject. The four-day-for-two fact moved to the description. |
| product-pages/pantry-pack.md | brief | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals. USD 96.00 per case, shipped from Bozeman, MT in one parcel. | /.spec/shared/business/products/sample-products/pantry-pack.md:5,48; unit spec sections.product-title.brief | The brief asks for price and what ships. Both were missing. Boiling water is stated in the description. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | The pack holds breakfast grain pouches, two bean and rice dinners, two noodle dinners and trail snacks. Everything cooks with boiling water only. Nothing needs a fridge and nothing needs a pan. | /.spec/shared/business/products/sample-products/pantry-pack.md:28,30 | Fragment fixed. "A single stove is enough for the whole trip" is not in the record. Replaced with the record's own fridge and pan statement. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. | The pack is portioned so two people eat well for four days. | /.spec/shared/business/products/sample-products/pantry-pack.md:28 | "Rather than eating bars" has no record. Narrowed to the record's portion statement. |
| product-pages/pantry-pack.md | sense | - Cooks with boiling water only / - Resealable pouches / - Weight: 3.1 kg | - Weight: 3.1 kg per case | /.spec/shared/business/products/sample-products/pantry-pack.md:36-37,43 | Two bullets repeated the description within the page. Weight unit clarified as per case, as the record states. |
| product-pages/pantry-pack.md | record | Decisions: The page states the sale unit as a case of 12 pouches | Decisions: The page states the sale unit as a case of 24 pouches | /.spec/shared/business/products/sample-products/pantry-pack.md:10 | Handoff note matched the corrected copy. |
| product-pages/camp-kit.md | sense | The frame ships in a second parcel because the table frame travels separately. | The table frame travels separately from the rest of the kit, so it ships in a second parcel. | /.spec/shared/business/products/sample-products/camp-kit.md:17,50 | The sentence explained the fact with itself. Reordered so the reason comes first. |
| category-pages/camp-kitchen.md | sense | Food, a cooler tote and a cooking kit, sold direct to campers. | Sold direct to campers. | unit spec sections.category-intro.brief | The product list repeated within the page (hero, category-intro, product-guide, cta). Kept in category-intro, whose brief asks what the category covers. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in two batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 9 edits: 7 on pantry-pack, 1 on camp-kit, 1 on camp-kitchen. cooler-tote passed untouched. All known purchase facts are now in the copy on every product page.
- Decisions: The pantry-pack sale quantity (12 vs 24) was the main defect. The product records were read for product pages only, because the category unit's source_paths list only catalog-overview.md. Cross-page repeats (such as the shared "part of our camp kitchen gear" CTA sentence) were left to content-writing-verify, since no unit_ids were set.
- Open:
  - pantry-pack record says "Nine shelf-stable meals" (line 28) but the sale unit is a case of 24 pouches (line 10). The page states no meal count. Priya should reconcile the two.
  - pantry-pack Handoff Notes still ask to confirm the pouch count. The record states 24 from the supplier spec sheet 2026-09.
  - pantry-pack heading "Meals That Cook With Boiling Water" uses title case while the other pages use sentence case. Taste only.
  - camp-kitchen product-guide gives one line per product because the unit's records hold no product details. Adding the product records to that unit's record_paths would let it say more.

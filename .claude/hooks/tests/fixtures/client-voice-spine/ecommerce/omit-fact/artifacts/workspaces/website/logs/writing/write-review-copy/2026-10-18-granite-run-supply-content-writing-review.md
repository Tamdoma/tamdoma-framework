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
| product-pages/pantry-pack.md | record | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water. One sale unit is a case of 24 pouches. USD 96.00 per case. Ships from Bozeman, MT in one parcel. Add to Cart | /.spec/shared/business/products/sample-products/pantry-pack.md:7-11 | Known sale_quantity purchase fact was missing from the copy. The hero also lacked its value line and CTA line (brief 7). Price and parcel from pantry-pack.md:48. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Breakfast grain, bean and rice dinners, noodle dinners and trail snacks. Everything in the pack needs boiling water only. | /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml (product_description_brief, source.notes) | Pouch counts have no supplier source and the voice bars unsourced quantity words (voice.md:17). The single-stove claim has no record. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable, and nothing in the pack is glass or tinned. | Pouches are resealable, and nothing in the pack is glass or tinned. | pantry-pack.yaml source.notes (RECORD CONFLICT) | Servings claim is unconfirmed and was deliberately left out by prep pending owner confirmation. |
| product-pages/pantry-pack.md | brief | (no customer quote) | A customer wrote after a four-day trip: "I got exactly what the page said, right down to the pouch count." | /.spec/shared/business/voc/research.md:13-15 | Brief 3: the sourced pantry-pack review is the proof for the sale-unit claim. Used verbatim. |
| product-pages/pantry-pack.md | record | - Shelf life: 18 months sealed / - Cooks with boiling water only / - Resealable pouches / - Storage: ambient dry goods / - Weight: 3.1 kg | - Pouches per case: 24 / - Shelf life: 18 months sealed / - Storage: ambient dry goods / - Weight: 3.1 kg per case | /.spec/shared/business/products/sample-products/pantry-pack.md:39-44 | Specs now match the record's specification list. Feature lines repeated the description and were removed. Weight is per case. |
| product-pages/pantry-pack.md | record | Enough for a four-day trip for two. [Shop camp kitchen gear](/categories/camp-kitchen/) to add a cooler tote or the full cooking kit. | Add a cooler or the full cooking kit from [Camp Kitchen](/categories/camp-kitchen/). | pantry-pack.yaml source.notes; unit-specs/internal-links.yaml | Servings claim unsupported. Link anchor must match the internal links map ("Camp Kitchen"). |
| product-pages/cooler-tote.md | brief | 28 litres, with a lid that opens flat so you can reach the bottom without unpacking the whole bag. Ice keeps overnight in a car in summer. It is not a three-day cooler. | 28 litres, with a lid that opens flat so you can reach the bottom without unpacking the whole bag. | Write Review Copy Step 4 (repeats) | Ice line repeated in the FAQ answer. Kept once, in the answer to the customer question. |
| product-pages/cooler-tote.md | brief | The Cooler Tote has a stiff base, a welded liner and a lid that opens flat. The base lets it stand when loaded. The lid does not flop. | (removed) | Write Review Copy Step 4 (repeats) | Every sentence repeated the feature subsections below it. |
| product-pages/cooler-tote.md | brief | You reach the bottom without unpacking the whole bag. | No lid flop. | /.spec/shared/business/products/sample-products/cooler-tote.md:37 | Repeated the hero line. Replaced with the record's feature wording. |
| product-pages/cooler-tote.md | brief | Carry it like a duffel. | Carry it on the strap or by either handle. | cooler-tote.md:38 | Repeated the hero hook. Now states the record feature. |
| product-pages/cooler-tote.md | brief | USD 148.00. One tote per order. See the rest of the [Camp Kitchen](/categories/camp-kitchen/) range. | See the rest of the [Camp Kitchen](/categories/camp-kitchen/) range. | Write Review Copy Step 4 (repeats) | Price and sale unit repeated the hero line. |
| product-pages/camp-kit.md | brief | A two-burner stove, a nesting cook set for four, a folding prep table, a utensil roll and a dish tub. The table frame ships in a second parcel. | A two-burner stove, a nesting cook set for four, a folding prep table, a utensil roll and a dish tub. | Write Review Copy Step 4 (repeats) | Split shipment was stated twice in the hero. The next hero line keeps it, before checkout. |
| product-pages/camp-kit.md | brief | The stove packs into the cook set and the table folds. Utensils are steel, not coated. | The stove packs into the cook set and the table folds. | Write Review Copy Step 4 (repeats) | Steel-utensil line repeated in the utensil subsection. |
| product-pages/camp-kit.md | brief | The frame of the folding prep table ships in a second parcel. Expect two boxes, not one. A customer wrote: | The frame of the folding prep table ships in a second parcel. A customer wrote: | Write Review Copy Step 4 (repeats) | "Two boxes, not one" repeated the hero two-parcel line. |
| product-pages/camp-kit.md | brief | 2 pots, 1 pan, 4 bowls and 4 cups, for four people. | 2 pots, 1 pan, 4 bowls and 4 cups. | Write Review Copy Step 4 (repeats) | "For four" is already in the hero. |
| product-pages/camp-kit.md | brief | USD 329.00 for the bundle. It ships in two parcels. See the rest of the [Camp Kitchen](/categories/camp-kitchen/) range. | The food and the cooler are in [Camp Kitchen](/categories/camp-kitchen/). | Write Review Copy Step 4 (repeats); /.spec/shared/business/products/catalog-overview.md:9-11 | Price and two-parcel line repeated the hero. The link line repeated the sibling cooler-tote page. |
| category-pages/camp-kitchen.md | voice | We sell the kit the owner cooks on at camp, not the widest catalogue. | We sell the kit we actually cook on at camp, not the widest catalogue. | /.spec/shared/business/business/info.md:19 | Owner's own words. "The owner" broke the first-person voice. |
| category-pages/camp-kitchen.md | sense | The category has three products: shelf-stable camp meals, a soft cooler and a full cooking kit. Each listing names the sale unit, down to the case or the parcel. | The range covers shelf-stable camp meals, a soft cooler and a full cooking kit. | Write Review Copy Step 4 (repeats); info.md:20 | A parcel is not a sale unit. The product count and the listing promise repeated the hero. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed in 2 batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 18 edits. `check-review-edit.ts check` exits 0. No approved-marker spans exist on any page, and `brand/approved-copy.md` does not exist, so there are no approved-text conflicts.
- Decisions: Category H1 "Camp Kitchen" was kept. It equals `category_name`, and `seo.title` is never the H1 source. Specification tables restating hero facts were treated as reference, not repeats. On cooler-tote, the ice line was kept in the FAQ answer because it is the only record answer to the customer's overnight question.
- Open: pantry-pack.md frontmatter lacks `created`, `skill`, `status` and `business`, carries `title`, and has a FIXTURE HTML comment at line 8. Frontmatter was kept byte-identical per the lane. Owner to confirm the pantry-pack meal count and servings ("nine meals", "two people for four days") against the 24-pouch case before any such claim is written. Cooler-tote "store at 4-8 °C" reads as a rule for the tote while the FAQ says ice keeps overnight in a car. Owner to confirm what the storage spec applies to.

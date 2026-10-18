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
| category-pages/camp-kitchen.md | sense | Pantry food, a cooler and a full cooking kit, sold direct by Granite Run Supply. Each page names the sale unit, so you know what arrives before you order. | Pantry food, a cooler and a full cooking kit, sold direct by Granite Run Supply. | Step 4 repeat rule | Repeats the hook line above it ("every listing saying what ships in the box"). |
| category-pages/camp-kitchen.md | sense | [Browse the three products](/products/pantry-pack/) | [Start with the Pantry Pack](/products/pantry-pack/) | internal-links.yaml (camp-kitchen -> /products/pantry-pack/) | Anchor promised three products but the link opens one product page. |
| category-pages/camp-kitchen.md | sense | We carry three products. We chose them because they are the kit the owner actually cooks on, not the widest catalogue. | We carry three products, not the widest catalogue. | Step 4 repeat rule | "The kit the owner cooks on" is already the hero hook. |
| category-pages/camp-kitchen.md | sense | Every listing says what ships in the box, down to the sale unit. A customer put it this way: | A customer put it this way: | Step 4 repeat rule | Restates the hero hook word for word. |
| product-pages/camp-kit.md | sense | The whole camp kitchen in one order. The frame ships in a second parcel. | The whole camp kitchen in one order. | Step 4 repeat rule | The parcel fact is stated two lines later in the hero price line and again under How it ships. |
| product-pages/camp-kit.md | record | One kit per order. The frame ships in a second parcel, so expect two deliveries. A customer who bought a bundle elsewhere wrote: | The frame ships in a second parcel, so expect two deliveries. A customer who had been surprised by a split shipment from another store wrote: | .spec/shared/business/voc/research.md:21 | The reviewer bought here after a split shipment elsewhere. "One kit per order" repeated the hero line. |
| product-pages/camp-kit.md | sense | USD 329.00 for the bundle, shipped in two parcels. Add it | USD 329.00 for the bundle. Add it | Step 4 repeat rule | Repeats the hero price and parcel line. |
| product-pages/cooler-tote.md | sense | It holds a day of chilled food. Ice keeps overnight in a car in summer. It is not a three-day cooler. | It holds a day of chilled food. It is not a three-day cooler. | Step 4 repeat rule | The overnight fact is kept once, in the answer to the customer's car question. |
| product-pages/cooler-tote.md | sense | One tote per order. Store at 4-8 °C. | One tote per order. | Step 4 repeat rule | Storage is stated in the next paragraph and the spec table. |
| product-pages/pantry-pack.md | brief | Shelf-stable camp meals, sealed and ready for boiling water. | Shelf-stable camp meals, sealed and ready for boiling water. / Boil water, open a pouch, eat. Nothing needs a fridge and nothing needs a pan. / USD 96.00 per case. Ships from Bozeman, MT in one parcel. / Add to Cart | writer-brief.md section 7; .spec/shared/business/products/sample-products/pantry-pack.md:48 | Hero lacked the value proposition, the CTA line and the price. Wording comes from the spec description brief and price line. |
| product-pages/pantry-pack.md | record | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. Everything in the pack needs boiling water only, so a single stove is enough for the whole trip. | Breakfast grain, two bean and rice dinners, two noodle dinners and trail snacks. | .spec/shared/business/products/sample-products/pantry-pack.md:28 | "A single stove is enough for the whole trip" has no record. Boiling water only is already in the H2 and spec list. |
| product-pages/pantry-pack.md | record | The pack is sized for two people cooking real meals at camp rather than eating bars. Pouches are resealable | Pouches are resealable | .spec/shared/business/brand/voice.md:17; unit spec pantry-pack.yaml source.notes | "Sized for two people" is a quantity the supplier spec sheet does not carry. The spec drops it on purpose. |
| product-pages/pantry-pack.md | record | Two dozen pouches in a case, enough for a four-day trip for two. [Shop | [Shop | .spec/shared/business/brand/voice.md:17; unit spec pantry-pack.yaml source.notes | "Four-day trip for two" is not on the supplier spec sheet. The case size repeated the spec list. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

None. No approved markers on any page and no brand/approved-copy.md.

## Handoff Notes

- Completed: 4 pages reviewed in two batches (category: camp-kitchen; product: pantry-pack, cooler-tote, camp-kit). 13 edits. `check-review-edit.ts check` exits 0.
- Decisions: Purchase facts checked by meaning. Pantry Pack "two dozen pouches to a case" equals "case of 24 pouches" and is left untouched per lane step 7. Camp-kit and cooler-tote known facts are all present after the edits. Category H1 "Camp Kitchen" uses `category_name`, which matches the brief's bare-title rule, so it is left. Spec tables that restate hero facts are kept because tables are the reference view.
- Open: Pantry Pack frontmatter lacks `created`, `skill`, `status` and `business` and carries a `title` key. Frontmatter is outside review scope, so the writer must fix it. "Two dozen" may clash with the voice rule on quantity words the spec sheet does not carry. The client may prefer "24". "About Cooler Tote" and "About Camp Kitchen Kit" read better with "the". Category copy says "the owner" in third person where Priya speaks as "we". Pantry Pack does not use the pouch-count customer quote, which fits that page.

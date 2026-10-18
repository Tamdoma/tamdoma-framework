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
| category-pages/camp-kitchen.md | sense | [Browse the three products](/products/pantry-pack/) | [Start with the Pantry Pack](/products/pantry-pack/) | /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/camp-kitchen.yaml:32 | The label promised all three products but the link opens one product page. |
| category-pages/camp-kitchen.md | voice | The range is small on purpose: we sell the kit the owner actually cooks on at camp, not the widest catalogue. | The range is small on purpose. It is not the widest catalogue. | Brief: Website Writer Brief, 6. Clear sentences; /.spec/shared/business/business/info.md:19 | Repeated the hero hook ("The gear we cook on at camp") on the same page and switched from "we" to "the owner" mid-sentence. Kept the hero line. |
| product-pages/pantry-pack.md | sense | ## About Pantry Pack | ## About the Pantry Pack | Brief: Website Writer Brief, 6. Clear sentences | Missing article. |
| product-pages/pantry-pack.md | sense | ### Features / - One sale unit is a case of 24 pouches / - Shelf stable for 18 months sealed / - Resealable pouches, no tins and no glass / - Cooks with boiling water only | (removed) | /.spec/shared/business/products/sample-products/pantry-pack.md:34 | Every bullet repeated a sentence already on the page (hero, description prose, spec table). Purchase fact "case of 24 pouches" stays in hero, description, specs and CTA. |
| product-pages/cooler-tote.md | sense | Ice keeps overnight in a car in summer. It is not a three-day cooler. USD 148.00, one tote per order, ships from Bozeman, MT in one parcel. | USD 148.00, one tote per order, ships from Bozeman, MT in one parcel. | /.spec/shared/business/products/sample-products/cooler-tote.md:31 | The ice and three-day lines were repeated word for word in the Q&A answer. Kept them where they answer the customer's question. |
| product-pages/cooler-tote.md | sense | ## About Cooler Tote | ## About the Cooler Tote | Brief: Website Writer Brief, 6. Clear sentences | Missing article. |
| product-pages/cooler-tote.md | sense | Ice keeps overnight in a car in summer. Store the tote at 4-8 °C. It is not a three-day cooler. | Ice keeps overnight in a car in summer. It is not a three-day cooler. For storage, the supplier spec sheet says to store the tote at 4-8 °C. | /.spec/shared/business/products/sample-products/cooler-tote.md:45 | Placed between two car-overnight lines, the 4-8 °C instruction read as the answer to the car question and contradicted it. Separated it as the supplier storage fact. Purchase fact "store at 4-8 °C" kept. |
| product-pages/cooler-tote.md | sense | ### Features / - Welded leak-proof liner, drains at one corner / - Rigid base so it stands when loaded / - Lid opens flat, no lid flop / - Shoulder strap and two grab handles | (removed) | /.spec/shared/business/products/sample-products/cooler-tote.md:35 | Every bullet repeated the description prose directly above it. |
| product-pages/camp-kit.md | sense | ## About Camp Kitchen Kit | ## About the Camp Kitchen Kit | Brief: Website Writer Brief, 6. Clear sentences | Missing article. |
| product-pages/camp-kit.md | record | The order arrives in two parcels because the table frame travels separately. One customer, burned by another store's split shipment, wrote: | One customer, surprised by another store's split shipment, wrote: | /.spec/shared/business/voc/research.md:21 | The two-parcel sentence repeated the hero and the same paragraph's closing line. The quote context records "surprised", not "burned". Purchase fact "frame ships in a second parcel" stays in the paragraph. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: 4 pages reviewed (category batch: camp-kitchen; product batch: pantry-pack, cooler-tote, camp-kit). 10 edits. No approved text on any page (no approved markers, no brand/approved-copy.md). Titles, frontmatter, section markers and METADATA blocks untouched. All `state: known` purchase facts are present in visible copy on each product page.
- Decisions: H1s kept. Category H1 "Camp Kitchen" equals `category_name`, product H1s equal `product_name`, and `seo.title` is not the H1 source. Price and sale quantity restated in each product CTA were kept as buy-point information, not treated as repeated passages. Camp kit "What is in the box" list kept because it carries specs the prose omits and the box list is the owner's stated promise. Pantry pack "Nine meals" and "two people, four days" stay out per the spec note.
- Open: Owner to confirm what "store at 4-8 °C" on the cooler tote refers to (the empty tote or its contents). Pantry pack spec table has both "Sale unit: Case of 24 pouches" and "Pouches per case: 24". The quote "I got exactly what the page said, right down to the pouch count." appears on both the category page and the pantry pack page. Camp kit spec table restates the box list details.

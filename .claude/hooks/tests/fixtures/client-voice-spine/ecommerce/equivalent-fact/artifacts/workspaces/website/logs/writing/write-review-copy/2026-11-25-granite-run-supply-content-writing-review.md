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
| product-pages/pantry-pack.md | brief | > "I got exactly what the page said, right down to the pouch count." > > Customer review | (removed) | writer-brief § 2 Customer words; /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml `inputs.reviews: []` | A `voc/research.md` quote is never presented as this client's review. `inputs.reviews` is empty and no section brief asks for reviews or testimonials. |
| product-pages/pantry-pack.md | brief | Part of [Camp Kitchen](/categories/camp-kitchen/). | (removed) | writer-brief § 7 Structural outputs (Links); pantry-pack.yaml `inputs.internal_links[0].section: cta` | The category link belongs in `cta`, where it already sits. This fragment duplicated it in `product-description` outside a sentence. |
| product-pages/pantry-pack.md | sense | Add to Cart (in product-title) | (removed) | writer-brief § 4 Page job; pantry-pack.yaml `sections.product-title.brief` | Repeat within the page: the `cta` section carries the add-to-cart button. The product-title brief asks for name, price and what ships only. |
| product-pages/pantry-pack.md | sense | \| Pouches per case \| 24 \| | (removed) | /.spec/shared/business/products/sample-products/pantry-pack.md:41 | Repeat within the table: the Sale unit row already states 24 pouches per case. |
| product-pages/pantry-pack.md | sense | \| Price \| USD 96.00 per case \| | (removed) | pantry-pack.yaml `sections.specifications.brief` | Repeat within the page: price is stated in product-title and cta. Price is not a specification. |
| product-pages/pantry-pack.md | brief | Also in [Camp Kitchen](/categories/camp-kitchen/): [Cooler Tote](/products/cooler-tote/) and [Camp Kitchen Kit](/products/camp-kit/). | The Pantry Pack sits in our [Camp Kitchen](/categories/camp-kitchen/) range beside the [Cooler Tote](/products/cooler-tote/) and the [Camp Kitchen Kit](/products/camp-kit/). | writer-brief § 7 Structural outputs (Links); /.spec/shared/business/products/sample-products/pantry-pack.md:24 | A link sits inside a sentence about the subject. The fragment is rewritten as a sentence with the same link targets. |
| product-pages/pantry-pack.md | record | One customer quote used, as recorded. (Handoff Notes) | No customer quote is used: `inputs.reviews` is empty and no section brief asks for reviews. | pantry-pack.yaml `inputs.reviews` | The note described the removed quote. |
| product-pages/cooler-tote.md | sense | \| Liner \| Welded, leak-proof, drains at one corner \| / \| Base \| Rigid \| / \| Carry \| Shoulder strap and two grab handles \| | (removed) | /.spec/shared/business/products/sample-products/cooler-tote.md:35-38 | Repeat within the page: product-description already states the welded leak-proof liner that drains at one corner, the stiff base and the strap and handles. These are record features, not specifications. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 4 pages (category-pages/camp-kitchen.md, product-pages/pantry-pack.md, product-pages/cooler-tote.md, product-pages/camp-kit.md). 8 edits on pantry-pack and cooler-tote. camp-kitchen and camp-kit had no concrete defect and are untouched. No approved spans exist on any page and `brand/approved-copy.md` does not exist.
- Decisions: Every `state: known` purchase fact is present by meaning on its product page. Pantry Pack "24 pouches per case" matches the record's "case of 24 pouches" in equivalent words, so it passes untouched. The Cooler Tote "store at 4-8 °C" and the Camp Kitchen Kit "frame ships in a second parcel" and "one kit per order" match their records. Repeated purchase-fact sentences on camp-kit (second parcel stated three times) are exempt as repeats under the website lane. The extra Pantry Pack links to the Cooler Tote and Camp Kitchen Kit are not in `inputs.internal_links` but are kept, since the brief does not forbid them and both routes are real catalogue routes. Cross-page repeats (the "is part of our camp kitchen gear" CTA sentence on cooler-tote and camp-kit) are left to content-writing-verify.
- Open: camp-kitchen hero "Camp kitchen gear we actually cook on." and intro "We sell the kit we actually cook on at camp" restate one idea. This is a taste call and kept as the hook's backing in the owner's words. The Pantry Pack record says "Nine shelf-stable meals" but the sale unit is 24 pouches. The owner should reconcile meals versus pouches before any meal count is used. The Cooler Tote "store at 4-8 °C" versus "ice keeps overnight in a car in summer" question, which the writer raised, stays open for the owner. Pantry Pack headings use title case ("Add Pantry Pack to Your Order") unlike sibling pages. This is a taste note.

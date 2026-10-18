---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: camp-kitchen
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/category-pages/camp-kitchen.md
  - unit_id: pantry-pack
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/pantry-pack.md
  - unit_id: cooler-tote
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/cooler-tote.md
  - unit_id: camp-kit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/category-pages/camp-kitchen.md
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/pantry-pack.md
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/cooler-tote.md
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md
---

# Write batch ecommerce-writing-r1-b1

All four units were created. Mode for every unit: create.

## Reads

- /.spec/shared/business/brand/voice.md (voice, approved by Priya Raman on 2026-10-01; no approved-copy file in source_paths, so no exact-wording lines apply)
- /.spec/shared/business/voc/research.md
- The four unit specs under /.spec/workspaces/website/context/writing/granite-run-supply/unit-specs/

No neutral-draft approval was used. Voice sources were present for every unit.

## Decisions

- Category H1 uses `category_name` ("Camp Kitchen") verbatim per the render-ready contract. The work item title "Camp Kitchen Gear" is the SEO title only.
- Purchase facts with `state: known` appear verbatim in visible copy: "case of 24 pouches" (pantry-pack), "one tote per order" and "store at 4-8 °C" (cooler-tote), "one kit per order" and "frame ships in a second parcel" (camp-kit). `not_applicable` facts are not surfaced.
- Claims the specs flag as not on the supplier spec sheet (nine meals, serving counts, tote fit claims, "for four", crate sizing) were left out. The brief line "holds a day of chilled food" on the cooler tote was also left out under the voice rule on capacity claims.
- Customer quotes are used only as recorded in voc/research.md: the pouch-count review on pantry-pack, the two-boxes review on camp-kit and the category page, the storage question on cooler-tote.
- Product pages carry one spec internal link each. Cross-links to the other two products use the batch work item routes.
- Sections follow each spec's section list. Filter, sort, grid, reviews, cross-sell and FAQ sections were not written. Schema markup notes are in each page's Handoff Notes.

## Open

- Cart and shop CTA targets are not in the specs.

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
    findings:
      - "Nine meals / two people for four days left out: not tied to the supplier spec sheet, and the link to 24 pouches is unclear."
      - "Pouch swap offer left out: the record does not say how or when."
  - unit_id: cooler-tote
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/cooler-tote.md
    findings:
      - "Owner to confirm what 'store at 4-8 °C' applies to: it reads as conflicting with overnight ice retention in a summer car, and a customer asked about this."
      - "Description-only capacity claims left out: not tied to the supplier spec sheet."
  - unit_id: camp-kit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md
    findings:
      - "Crate fit claims left out: no crate size recorded."
inventory:
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/category-pages/camp-kitchen.md
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/pantry-pack.md
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/cooler-tote.md
  - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md
---

# Write batch ecommerce-writing-r1-b1

All four units were written in create mode from their specs and `source_paths` records. No approved copy exists, so there are no approved-text conflicts.

## Decisions

- The voice file bars quantity, capacity and storage claims the supplier spec sheet does not carry. Description-only quantity and capacity claims in the product records were left out.
- The cooler tote ice limit was kept. The record states it, and the voice file shows the owner naming that limit.
- No spec carries review rows, so no customer quote appears on any page.

## Open

- pantry-pack: confirm the meal count, people and days, and how a pouch swap works.
- cooler-tote: confirm what the 4-8 °C storage instruction applies to, and whether the tote can sit in a car overnight. Resolve this before publishing.
- cooler-tote: confirm the bottle and four-person capacity claims against the supplier spec sheet.
- camp-kit: confirm the crate size, and whether the two parcels arrive together.
- camp-kitchen: the unit's records carry no prices or per-product contents.

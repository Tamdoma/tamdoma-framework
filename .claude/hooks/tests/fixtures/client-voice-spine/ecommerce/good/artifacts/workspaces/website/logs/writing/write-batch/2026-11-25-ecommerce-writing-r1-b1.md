---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: camp-kitchen
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/writing/pages/granite-run-supply/category-pages/camp-kitchen.md
    findings:
      - "Spec has no inputs.category_name, which units/category-page lists as required with fail-fast. The contracts say category display names come from record files, so the page was written with the name from catalog-overview.md. Prep or the subroutine needs fixing."
  - unit_id: pantry-pack
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/pantry-pack.md
    findings:
      - "Description meal counts and people/day claims left out; nine meals versus 24 pouches needs owner confirmation."
      - "Pouch swap offer left out because the record does not say how or when."
  - unit_id: cooler-tote
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/cooler-tote.md
    findings:
      - "Owner needs to confirm what 'store at 4-8 °C' applies to, next to the record's overnight-ice statement."
      - "Description capacity claims beyond 28 litres left out."
  - unit_id: camp-kit
    result: done
    outputs:
      - .spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md
    findings:
      - "Crate-fit claims left out because the crate size is not recorded."
---

# Write batch ecommerce-writing-r1-b1

Four pages written: one category page and three product pages.

## Open

- A1 camp-kitchen: resolve the `inputs.category_name` mismatch between the category-page subroutine and the contracts. Product prices and details are not on this unit's source list, and filter and sort options are not specified.
- A2 pantry-pack: confirm the meal counts ("nine meals", "two people ... four days", dinner counts) against the supplier spec sheet and the 24-pouch case. Define the pouch swap offer. Ingredients, allergens and flavours are not recorded.
- A3 cooler-tote: confirm what the 4-8 °C storage line applies to, and record the answer to the customer's "car overnight" question. Confirm the overnight-ice statement and the left-out capacity claims. Dimensions and care instructions are not recorded.
- A4 camp-kit: record the crate size, stove fuel type, total kit weight, utensil roll contents and whether both parcels arrive the same day.
- A5 all units: the business records are marked as fixtures that must never be published.
- A6 all units: `route` uses the trailing-slash form from the unit specs. The project's URL policy file was not on any source list, so that form is unchecked.

---
skill: write-batch
result: DONE
coverage: complete
units:
  - unit_id: camp-kitchen
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/category-pages/camp-kitchen.md
    findings:
      - "Category records give no prices, specifications or parcel counts per product."
  - unit_id: pantry-pack
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/pantry-pack.md
    findings:
      - "Meal count, serving duration, dinner counts and pouch swapping left out pending owner confirmation."
  - unit_id: cooler-tote
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/cooler-tote.md
    findings:
      - "Storage fact 'store at 4-8 °C' is stated as recorded but needs owner check."
      - "Description-only capacity claims left out pending owner confirmation."
  - unit_id: camp-kit
    result: done
    outputs:
      - /.spec/workspaces/website/deliverables/writing/pages/granite-run-supply/product-pages/camp-kit.md
    findings:
      - "Week-long use and crate-fit claims left out pending owner confirmation."
---

# Write batch ecommerce-writing-r1-b1

Four pages written: one category page and three product pages. Voice source: brand/voice.md (voice description, no approved copy).

## Decisions

- Quantity, capacity and storage claims come from each product record's Features, Specifications and purchase facts. Claims found only in a Description are left out, following voice.md. The one exception is the cooler tote's ice limit, which states what the tote cannot do and answers a recorded customer question.
- Purchase facts marked not_applicable are not surfaced.
- No customer quotes are used because no unit has assigned reviews.

## Open

1. Cooler Tote: confirm what "store at 4-8 °C" applies to before publishing.
2. Pantry Pack: confirm "nine meals" and "two people for four days", and how they relate to 24 pouches. Also confirm the dinner counts and how pouch swapping works.
3. Cooler Tote: confirm the day-of-food, bottle and four-person capacity claims.
4. Camp Kitchen Kit: confirm the week-long use and crate-fit claims. Second parcel timing is not recorded.
5. Camp Kitchen: product grid data source and filter setup are not defined.
6. The business, catalog and product records are marked as invented test fixtures that must never be published.

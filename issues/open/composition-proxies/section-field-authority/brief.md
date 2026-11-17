# Brief: section-field-authority

## What

The composition-coverage gate takes a section's required fields from the binding's shown props, the one naming authority, instead of name-keyed lists in the shape schema. A section declared as fed from outside (the form extraction-coverage-evidence reads) may hold an empty list. The alias-shadow check and the hero H1 eyebrow duplication check are removed. `N1_SOURCE_DUPLICATE_BODY` still fails on two identical bodies from one source.

## Why

737 correct sections failed `composition-coverage --strict` because the shape schema and component props name fields differently (#658), and Shopify-fed catalog sections failed for empty lists filled at runtime (#659). alias-shadow flags intended `data.a || data.b` fallbacks and the eyebrow rule turns a writing preference into a block; neither has a source (P7).

Blocked-by: extraction-coverage-evidence (outputs consumed are named in the design).

## Done-criteria

1. A section whose fields are named as its binding's shown props passes the gate even when the shape schema names them differently, and a section missing a shown prop's value still fails `SECTION_FIELD_EMPTY`. Proof: own test with a fail-first case from #658.
2. A catalog section carrying the outside-source declaration with an empty item list passes; the same section without the declaration fails. Proof: own test, both cases.
3. A page using `data.a || data.b` and a hero H1 starting with its eyebrow value both pass the gate with no finding; two identical bodies from one source still fail `N1_SOURCE_DUPLICATE_BODY`. Proof: own test, one deliberate break for the kept check.

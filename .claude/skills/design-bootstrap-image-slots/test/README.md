# Image Bootstrap Harness

The harness covers scaffold, schema/data contracts, shared logo primitives, composition portability, manifest named-error validation, shared-library version-file failure, golden fixture loading, and the full bootstrap pipeline.

Golden SVG sampling stays intentionally small until Leaf 7 locks token shape:

- One fixture per ungated composition primitive.
- Family-generator fixtures add one sample per logo or background family as family behavior expands.
- Each family fixture must exercise every declared `supports` axis over the sampled set.
- The synthetic 10-site uniqueness and background-dominance tests exercise cartesian behavior over the current Leaf 7 token-shape snapshot.

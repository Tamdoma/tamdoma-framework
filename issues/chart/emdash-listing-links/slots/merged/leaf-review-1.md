# Merged: leaf-review-1

Skipped batch (one consultant return): B t69y (restarted fresh), collected 2026-12-14T19:14:28Z. Return: slots/leaf-review-1-B.md.

- F1 [B] container selection alone misses sections whose lookup key differs from the extracted consumer key: fixed. template-section-source criterion 1 narrowed to sections whose existing lookup key names a key under `sections`. The exclusion is in its design. The different mechanism was filed as https://github.com/Tamdoma/tamdoma-framework/issues/1069 (created). A verified `pass-consumer-override-two-instances/compositions/service.json` (consumers cta-top and cta-bottom, mapping cta).
- F2 [B] one fixture leaves one call site unproven: fixed. Criterion 1 and the design's recorded run name both kept fixtures (rule-built routed loop and data-dir loop). Route-mode observation added to readiness proofs.
- F3 [B] the offer proof bypasses route wiring: fixed. child-listing-round-trip criterion 6 is added (both offer route patterns and Sections pass the slug, checked in generated route files against the schema slug), with its recorded run in the design.

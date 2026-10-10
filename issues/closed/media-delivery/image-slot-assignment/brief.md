# Brief: image-slot-assignment

## What
Every declared image slot is resolved before the composition audit. Mockup pages keep their reviewed assignments. Pages without mockups pick from the optimized pool with the map revision recorded. Templates bind to an assignment manifest per real page, section and slot, so no single sample photo is reused across entities. Suggestions never satisfy a slot. The audit fails singular and plural gaps per slot with per-finding triage. The audit is the existing composition slot audit (`test-audit-design-impeccable` `phases/composition-slot-audit.md`), which calls one shared slot checker and derives its `missing_slots` repair units with the assignment handoff (A,B). design-compose-batch create and repair reads gain the assignment handoff (`design-compose-batch SKILL.md:21-57`). Singular `image` normalizes to plural `images` before extraction. Every instantiated slot is rechecked before assembly, and absent `requiresImage`, optional galleries, an empty pool or late base-variant selection never hide a gap.

It produces the assignment manifest that site-media-publisher consumes (A,B). It consumes photo-intake-optimizer's managed photo pool and map revision (what pages without mockups pick from), residue-triage's per-finding triage (gap findings), and composition-contract's family-membership-resolver (the real pages and entities a template instantiates, which the manifest is keyed by).

## Why
GitHub Tamdoma/tamdoma-framework#151: the composition slot audit passes image sections with no photo assigned, and templates reuse one sample photo across every entity.

## Done-criteria
1. A composition with a singular image slot holding only a suggestion fails the audit for that slot. Criteria 1-4 run through the composition slot audit route and its shared slot checker, never through a checker the route does not call (A,B).
2. An empty plural `images` slot fails, and a card grid with one of four images missing fails naming the card.
3. A template entity with no assignment-manifest entry fails naming page, section and slot, and two entities never share one sample photo through the template.
4. A required hero with an empty pool fails, and an optional gallery with no images does not hide a required slot's gap elsewhere on the page.
5. Mockup pages keep their reviewed assignments unchanged. Pages without mockups record the pool map revision of each pick.
6. A singular `image` field is normalized to `images` before extraction, and the extracted data holds the array.
7. Each audit gap appears as its own triage problem. After a repair, compose batch repair reads the assignment handoff, and the pre-assembly recheck passes only when every instantiated slot has bytes.
8. The audit's `missing_slots` repair units for a singular suggestion-only slot, an empty plural slot and a missing instantiated template slot each carry the assignment handoff (A,B).
9. Real runs (A,B): one recorded composition slot audit run on the criterion 8 fixture reports all three gaps, and one recorded design-compose-batch repair run reads the assignment handoff and fills the slot with an assigned identity. Each recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest` through the real slot checker and recheck.
10. Spine (A,B): this leaf adds the assignment stage (compose worker replay, then the real slot checker and manifest) to the media spine in `bun run hooks:selftest` and deletes its stand-in.

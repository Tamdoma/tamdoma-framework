# family-membership: A view (written before reading B)

HEAD 09f8b8047, 2026-10-06.

## Facts
- Composition pages[] already exists (contracts.md:98) and the validator resolves it to the manifest (composition-validator.md:248). It is the approved record of which pages use a template.
- Two readers recompute membership from writer page_type: extract-template-family.ts:526-571 and compute-content-batch-assignments.md:86. coverage.md:55,73-74 guesses data paths from page_type.
- page_type is a writer label. Writers reuse it freely (Stopsol: 10 custom pages as service). It is form, not membership.

## D1 · Authority
- 1a (recommended): composition pages[] is the one authority. Every reader (batching, extraction, assembly routes, coverage data path) reads it through one shared helper. page_type stays a writer hint only.
- 1b: the plan/manifest owns membership and compositions copy it. Two records that can drift.
- 1c: keep page_type and require writers to label correctly. Fragile, the bug class remains.

## D2 · Key
- 2a (recommended): the writer page slug (manifest unit route/slug), as validator:248 already does. Template unit_id is the family name, so it cannot identify a member page.

## D3 · Function check
- Each listed slug has exactly one writer page. Each writer page belongs to exactly one family or one custom composition. Missing, orphan or duplicate fails, because a page would not build or would build twice.

## Effects
- With agent extraction (shape-acceptance), extract-template-family.ts discoverPages is either retired or becomes the shared membership reader. Coverage reads the data path from the build record, not a page_type guess.

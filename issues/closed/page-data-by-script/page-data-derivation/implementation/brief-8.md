# Brief 8 — check.fix U8: reader and generator repairs (B/F8, B/F6)

## Assignment
Two independent repairs in the composition-readers/generator lane. You run in parallel with the extractor repair; your files are disjoint from it. Findings: `review-B.md` F8 and F6.

## Lane HEAD
`a87ef4c71a (U6 derive-core repair landed)` — filled before spawn; already contains the derivation-core repair.

## Files you own
- `.claude/skills/dev-build-astro/scripts/lib/composition/verify-composition-coverage.js`
- `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts`
- `.claude/hooks/tests/emdash-block-map/block-map.test.ts` (existing file — find exact name by `ls .claude/hooks/tests/emdash-block-map/`)
- `.claude/hooks/tests/heading-only-extraction.test.ts`
- `integrations/emdash-kit/block-map.json` (regenerated output)

Do not touch the extractor, derive/grammar/writer files, `check-review-edit.ts`, `buffalo-snapshot.test.ts`, or any fixture under `test/extract-template-family-fixtures/`.

## Findings to repair

### R1 (B/F8) — coverage reader rejects valid typed `shown: steps`
The `heading-only-extraction` hook test binds `steps` to a fragment ref and requires `shown: ['heading','steps']`. The leaf removed `steps` from `shown` in that fixture even though the typed entry contains all steps — because `verify-composition-coverage.js`'s typed-entry path doesn't recognize `steps` populated as a typed item array (`steps[]` items under the entry, e.g. `{title,content,href?}` per CollectionSpec), so it reports `SECTION_FIELD_EMPTY … shown:steps` on valid data.

Required:
- Restore `steps` in the test's `shown` list (revert that fixture weakening — cite `review-B.md F8` as the source).
- In `verify-composition-coverage.js`, the `binding.consumer_id` typed path already wins; extend the field-empty check for `shown` so an item-typed bound prop counts as populated when its typed array is non-empty. Use the same `entry[props]`/`items` presence logic the other typed props use — do not add a special-case for `steps` specifically; `shown` must work for every bound item prop.

### R2 (B/F6) — EmDash generator dropped the listing-field policy
`generate-emdash-block-map.ts:104-131` replaced `roleFields` wholesale, removing the text-only carve-out, and now emits editable repeater fields for listing roles — e.g. required `related-links.items[].href`, `service-area-grid.items[].links` — where links come from menus/collections/code, not writer prose. Design M1 keeps `roleFields` unchanged in policy; only the names shared with the new vocabulary change. `block-map.test.ts` currently expects the new repeaters.

Required:
- Restore the existing `roleFields` listing policy (the text-only carve-out for listing roles) while keeping the vocabulary renames the contract requires (`links`→`items`, `description`→`content`, etc. — the names `component_props` now declares).
- Regenerate `integrations/emdash-kit/block-map.json` so it reflects the restored policy.
- Update `block-map.test.ts` to assert the restored policy (repeater fields absent for listing roles; text fields present), not the current expectation.

## Constraints
- Minimum diff; no unrelated cleanup. `Test-Change:` trailers for every test path touched (`heading-only-extraction.test.ts`, `block-map.test.ts`, regenerated `block-map.json`).
- The generator's emitted `component_props`-derived names stay — only the listing-role carve-out returns.
- If `heading-only-extraction.test.ts`'s restored `shown: steps` now fails for a different reason, report it as a mismatch — do not weaken the fixture.

## Checks
- `bun run hooks:typecheck`
- `bun run test:emdash-kit` (or the block-map check alias) — must be green after regeneration.
- `bun test .claude/hooks/tests/heading-only-extraction.test.ts .claude/hooks/tests/emdash-block-map/block-map.test.ts` (adjust filenames to what exists)
- `bun run test:composition-coverage` if it exists, else the nearest coverage-reader test.

## Report
Commit SHA(s), findings repaired, check lines with exit codes, mismatches.

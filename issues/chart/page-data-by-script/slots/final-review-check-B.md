# Focused check of the final review picks, slot B (page-data-by-script, 2026-11-24)

Checked M1 to M7 in slots/final-review-correction.md against main 42c14b81ff and the six drafts. Main's changes since 915c373d08 touch satellite and site-design files and one `package.json` test line, none of them a file this chart names. Framework paths are under `.claude/`.

## M2

none

## M4

none. `hooks/infrastructure/handoff-resolver.ts` `createDraftHandoff` copies a phase's blueprint `inputs:` into the handoff. `meta_mapping_path` is optional in `dev-build-astro/SKILL.md`, so the resolver's draft for `development-data-extraction-prep` neither binds it nor lists it as missing today. The blueprint `inputs:` line is what makes the bind certain.

## M5

none

## M6

none

## M7

none

## M3

- `--site-media-map` and `--component-map` required on every write breaks one caller no draft names.
  - Evidence: `hooks/tests/website-writer-context.test.ts` `extractFamily` runs `extract-template-family.ts` with `--family --composition --members --writer-manifest --writer --out` and expects exit 0 and a written file. Two tests use it ("extract-template-family.ts output is identical" and the inline approved span case). Criterion 10 lists five selftests and this is not one of them. The test's composition holds one hero section and no image.
  - Consequence: both tests fail in `hooks:selftest` once the two flags are required.
  - Change: page-data-derivation criterion 10 names `website-writer-context.test.ts`, and its call passes the two files.

## M1

- The `DATASOURCE_OWNED_DEFINING_PROPS` rename breaks a fixture test no draft names.
  - Evidence: `skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` case `fail-props-owned-links` asserts the output includes `dataSource-owned defining prop "links"`. Its fixture `test/canonical-data-source-fixtures/fail-props-owned-links/composition-maps/custom/homepage.json` supplies `props.links` on a `related-links` section. `checkDataSourceOwnedProps` in `verify-composition-coverage.js` flags only the names in the constant. `test:canonical-data-sources` runs in `framework:verify:rest-b`.
  - Consequence: with the constant at `['items']`, `props.links` is no longer flagged, and the case fails.
  - Change: page-data-derivation criterion 1 names `verify-canonical-data-source-fixtures.js` and the `fail-props-owned-links` fixture. The fixture supplies `props.items` and the assertion reads `"items"`.

## Most important

M1 and M3 are sound as picks. Each leaves one verify test unnamed, and each fix is one more file in a criterion's list.

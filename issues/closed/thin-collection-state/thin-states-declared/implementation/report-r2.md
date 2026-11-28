# Repair report R2 — consistent variant thin_form resolution

Commit: 3b39382877d45eb7e5fc504009b6532b522dd541 (one commit on the worktree detached HEAD, over creation commit d08b1b883ac7c195d11d2b5f7da964f0c8819c9e)

## Red-first confirmation (before the change)

`bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts` — 21 pass / 4 fail; failing cases:

1. verify-composition-coverage > a blank collection on a selected image variant fails when the variant declares nothing, even though the base declares
2. verify-composition-coverage > a blank collection on a selected image variant passes when the variant declares, even though the base does not
3. verify-thin-state > red: an empty-member section on an image variant that declares is judged even though the base does not
4. verify-thin-state > an empty-member section on an image variant declaring nothing is not judged, even though the base declares

The candidate-lane variant cases were already green and stayed green.

`bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` — failing cases:

1. fail-template-thin-variant-undeclared: expected output to include SECTION_FIELD_EMPTY (blank items wrongly valid through the base entry declaration)
2. pass-template-thin-variant-declared: expected exit 0 (blank items wrongly invalid; variant declaration ignored)

## After the change

Both commands fully green, recorded through akrogon:

- check r2-gates: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/check-r2-gates-1795629235797-907296.log — 25 pass / 0 fail, all six variant cases green
- check r2-extract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/check-r2-extract-1795629250729-908635.log — every fixture PASS including fail-template-thin-variant-undeclared and pass-template-thin-variant-declared

Regression checks beyond the brief: `bun run test:extract-template-family` (fixture runner plus buffalo-snapshot, buffalo-pages, item-stability) 54 pass / 0 fail; check-review-edit-derivation + thin-docs 29 pass / 0 fail.

## Report lines

Changed files and reasons:
- .claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js — new exported helper thinFormKeyOf(section, components): the effective map key is the base entry's nonempty imageVariant when the section carries variant "image", else the section's component key; no status dependence, mirroring composition-page-map-resolver.js sectionComponent selection (criterion 1).
- .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js — thinFormOf resolves through thinFormKeyOf instead of components[section.component] (criterion 2).
- .claude/skills/dev-build-astro/scripts/verify-thin-state.js — declaration check reads components[thinFormKeyOf(section, components)] instead of components[component] (criterion 3).
- .claude/skills/dev-build-astro/scripts/extract-template-family.ts — thinValid computed on the helper's effective key via the file's existing sectionContract import (no mirror needed — the TS file already imports the canonical helper's module); additionally, a member whose collection count is 0 or 1 on a thin-declaring component renders the thin form, and the thin form carries no image, so the fold's implicit image slot for a bare variant "image" is suppressed for that member (required for criterion 7: pass-template-thin-variant-declared otherwise keeps failing on IMAGE_ALT_MISSING even with correct thin resolution — the note form renders no image, making the alt requirement a false positive; explicitly declared images[] slots still fold).
- .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js — thinForm computed through thinFormKeyOf on the components map instead of thinFormDeclares over the status-filtered resolved entry (criterion 5; identical verdicts for matched entries, intentional change for needs-creation entries).
- .claude/skills/dev-build-astro/scripts/check-extracted-entries.js — same replacement (criterion 5).

Tests run:
- akrogon run-check --name r2-gates: bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts — check r2-gates: 0 (25/25 pass)
- akrogon run-check --name r2-extract: bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts — check r2-extract: 0 (all fixtures pass)
- bun run test:extract-template-family — 54 pass / 0 fail
- bun test --isolate check-review-edit-derivation.test.ts thin-docs.test.ts — 29 pass / 0 fail

Known limitations: `bun run hooks:typecheck` reports two TS2783 errors ('astroComponent'/'status' specified more than once) in .claude/hooks/tests/thin-composition-gates.test.ts lines 122-123 — pre-existing in the locked red-first test commit 88c1e9bc3b, not introduced by this unit and not fixable here (tests are locked). No errors in any file this unit changed.

Unverified criteria: none — all seven acceptance criteria verified green.

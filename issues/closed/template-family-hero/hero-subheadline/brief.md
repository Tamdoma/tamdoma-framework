# Brief: hero-subheadline

## What
`applyRoleProjection` case `hero` in `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` projects the first post-H1 paragraph into `subheadline` and the remaining paragraphs into `body` and `blocks`, as the hero `extractor_projection` in `.claude/skills/_shared/schemas/section-shape-contract.ts:123-131` states. The `fail-shape-mismatch` fixture supplies the hero `eyebrow` composition prop so it reaches the FAQ shape mismatch it exists to test. `test:extract-template-family` runs in `framework:verify:core`.

## Why
The hero case sets only heading and body (extract-template-family.ts:316-319), so every family with a hero halts with `SECTION_FIELD_EMPTY: <slug>/hero:hero:subheadline`. The fixture runner fails on unmodified code (`[FAIL] fail-shape-mismatch/services ... HALT: SECTION_FIELD_EMPTY: plumbing/hero:hero:eyebrow`) and nothing runs it in verify.

## Done-criteria
1. (both) A hero lead with two or more paragraphs yields `subheadline` = the first paragraph, and `body` and `blocks` = the remaining paragraphs in order with formatting kept. The first paragraph appears in neither `body` nor `blocks`.
2. A hero lead with exactly one paragraph yields `subheadline` = that paragraph and an empty `body`, and extraction passes.
3. A hero with no post-H1 paragraph and no `subheadline` composition prop halts with `SECTION_FIELD_EMPTY: <slug>/hero:hero:subheadline`. A fixture covers it.
4. `fail-shape-mismatch/services` halts with `SECTION_SHAPE_MISMATCH`, `plumbing/faq`, `declared=faq`, `detected=paragraphs`, and not on any hero field.
5. `pass-three-families` passes, and its expected output shows the split subheadline, body and blocks.
6. Non-hero role projection output is unchanged. The existing fixtures for other roles pass without edits to their expected output.
7. `bun run test:extract-template-family` passes all fixtures, and the script is part of `framework:verify:core` in package.json.
8. `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Needs
None.

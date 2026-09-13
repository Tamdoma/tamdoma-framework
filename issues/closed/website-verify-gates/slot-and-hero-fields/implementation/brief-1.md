# Implementation brief-1: contract, fixtures, pinned test

## 1. Goal

Update the section-shape contract so hero requires `eyebrow`/`subheadline` and every role lists all declared slots; update fixtures and the pinned hooks test. Plan decisions D1, D2, D5, D6, D7, D8 in `issues/open/website-verify-gates/slot-and-hero-fields/plan.md`.

## 2. Acceptance criteria

1. Hero entry: `fields: ['eyebrow', 'heading', 'subheadline', 'body', 'ctaText', 'ctaHref', 'blocks[].shape']`, `required_fields: ['heading', 'eyebrow', 'subheadline']`, `component_props: ['eyebrow', 'heading', 'subheadline', 'body', 'ctaText', 'ctaHref', 'blocks']`, `extractor_projection` per plan D1.
2. `faq` gains `heading` in `fields` (first position) and `component_props`; `body-prose` gains `heading`, `body` in `fields`; `client-gallery` gains `items[].title`, `items[].description` in `fields`.
3. `test/section-required-fields/`: `pass-custom-hero-heading` renamed to `pass-custom-hero-complete` with `eyebrow`+`subheadline` added; new `fail-custom-hero-eyebrow-empty`, `fail-custom-hero-subheadline-empty`, `pass-template-hero-complete`; `fail-template-conditional-present-empty` gains populated `eyebrow`+`subheadline`.
4. `test/section-content-purity/`: `pass-custom-hero-no-label` renamed to `pass-custom-hero-category-label` using `serviceCategory` as the label field; `pass-custom-hero-bare-with-label`, `pass-custom-hero-exact-equality`, `fail-custom-hero-eyebrow-prefix`, `fail-template-hero-eyebrow-prefix` gain `subheadline`.
5. `scan-section-shape-alignment.test.ts` T01b asserts `hero.required_fields` is `['heading', 'eyebrow', 'subheadline']`.
6. `section-shape-contract.md` vocabulary table rows for hero/faq/body-prose/client-gallery match the TS; audit-verdicts hero row updated per plan D8.
7. `bun run test:section-required-fields`, `bun run test:section-content-purity`, `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts` exit 0.

## 3. Read-first list

- `issues/open/website-verify-gates/slot-and-hero-fields/plan.md` (D1, D2, D5–D8 — binding)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (hero entry ~lines 123-131)
- `.claude/skills/_shared/schemas/section-shape-contract.md` (vocabulary table + audit verdicts)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`loadSectionShapeContract` — string-literal arrays only)
- `.claude/skills/dev-build-astro/test/section-required-fields/pass-custom-hero-heading/fixture.json` and `fail-template-conditional-present-empty/fixture.json` (shapes to copy)
- `.claude/skills/dev-build-astro/test/section-content-purity/pass-custom-hero-no-label/fixture.json` (rename source)
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts` T01b (~line 102)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `section-shape-contract.ts`: edit hero entry per criterion 1; edit `faq`, `body-prose`, `client-gallery` per criterion 2. Keep `as const` and string-literal arrays — the JS loader parses via babel, no expressions.
- `section-shape-contract.md`: update the four vocabulary table rows; audit-verdicts hero row → verdict `fixed`, `required_fields` shipped `heading, eyebrow, subheadline`, fixture evidence `pass-custom-hero-complete` / `fail-custom-hero-empty` / `fail-custom-hero-eyebrow-empty` / `fail-custom-hero-subheadline-empty` / `pass-template-hero-complete`; add the note that `eyebrow`/`ctaText`/`ctaHref` are satisfied through composition `props`, not writer markdown.
- Fixtures: `fixture.json` shape `{ kind, slug, templateType?, expectStatus, expectIncludes?, composition, data }`. New fail fixtures use `expectIncludes` with the exact `SECTION_FIELD_EMPTY:homepage/hero:hero:<field>` string. `pass-template-hero-complete`: `kind: "template"`, `templateType: "service"`, slug `plumbing`, hero entry flat at `data.hero` with `eyebrow`, `heading`, `subheadline` populated.
- `scan-section-shape-alignment.test.ts` T01b (~line 102): assert `hero.required_fields` deep-equals `['heading', 'eyebrow', 'subheadline']`; update the test title to match.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-composition-coverage.js`, `section-contract.js`, `verification-gates.json`, `content-extraction.md`, `kit/contracts.md`, or `content-extraction-finalize.md` — D9/D3/D4 own those; contracts.md and finalize belong to brief-2; exception: revised brief from B.
- Do not add `ctaText`/`ctaHref` to `required_fields` — CTA is per-page-type, not role-level; exception: revised brief.
- Do not touch `NARRATIVE_FIELD_PATHS_BY_ROLE` or `H1_LABEL_FIELDS` — unchanged semantics; exception: revised brief.
- Do not weaken `expectIncludes` or delete fixtures to make them pass — repair the fixture data; exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. Create the three new fixture dirs (`fail-custom-hero-eyebrow-empty`, `fail-custom-hero-subheadline-empty`, `pass-template-hero-complete`) per criterion 3 — copy the `fail-custom-hero-empty`/`pass-custom-hero-heading` shapes. Run `bun run test:section-required-fields`; expect FAIL on the two new fail fixtures (red evidence — old contract has no eyebrow/subheadline requirement). Paste output.
2. Edit `section-shape-contract.ts` per criteria 1–2.
3. Rename + edit `pass-custom-hero-heading` → `pass-custom-hero-complete`; edit `fail-template-conditional-present-empty` per criterion 3.
4. Rename + edit `pass-custom-hero-no-label` → `pass-custom-hero-category-label` (label field `serviceCategory`, distinct value from `heading`); add `subheadline` to the other four purity hero fixtures per criterion 4.
5. Update T01b per criterion 5.
6. Sync `section-shape-contract.md` per criterion 6.
7. Run `bun run test:section-required-fields`, `bun run test:section-content-purity`, `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts` — all exit 0 (green). Paste output.
8. Run the §7 changed-test command.

Advisory size: ~8 files, under ~35 turns.

## 7. Commands

`AKROGON_BASE=e378be1c99b0c4c73b241c90e08aaef5c7e50d55` then `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`.

Criterion checks: `bun run test:section-required-fields`, `bun run test:section-content-purity`, `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts`.

## 8. Done-when, evidence and report

Criteria 1–7 verified; red output from step 1 and green output from step 7 pasted; changed-test command output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

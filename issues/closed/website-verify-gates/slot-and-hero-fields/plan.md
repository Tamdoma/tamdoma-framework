# Plan: slot-and-hero-fields

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: the fixture root is `.claude/skills/dev-build-astro/test/section-required-fields/` — the brief's `scripts/test/` prefix is stale; the runner is `scripts/verify-section-required-fields-fixtures.js`. The `composition-coverage` gate already loads `required_fields` dynamically from `section-shape-contract.ts` via `scripts/lib/composition/section-contract.js` (babel AST parse), so the gate consumes the updated contract with zero script edits. One required edit sits outside the design's named files: `.claude/hooks/tests/scan-section-shape-alignment.test.ts` T01b pins `hero.required_fields === ['heading']` verbatim and must be updated for done-criterion 4 — noted for review.

## Decisions

- D1: Hero entry in `section-shape-contract.ts` becomes the full declared slot set. `fields: ['eyebrow', 'heading', 'subheadline', 'body', 'ctaText', 'ctaHref', 'blocks[].shape']`, `required_fields: ['heading', 'eyebrow', 'subheadline']`, `component_props: ['eyebrow', 'heading', 'subheadline', 'body', 'ctaText', 'ctaHref', 'blocks']`. `extractor_projection`: "Project hero H1 into heading; project the first post-H1 paragraph into subheadline; project remaining paragraphs into body and blocks; project a trailing CTA line into ctaText and ctaHref. eyebrow is satisfied from composition props — writer markdown carries no eyebrow line." `writer_pattern`, `shape_kind`, `allows_absent_when` unchanged. CTA fields are declared but not role-required: commercial page types require them via the D3 table; non-commercial heroes legitimately omit them.
- D2: Slot-completeness audit for the remaining 12 roles, checked against the component-to-parser registry in `kit/contracts.md` §B (the canonical statement of which props components consume). Three gaps: `faq` — registry priority 1 emits `{heading, items}` but `heading` is in neither list; add `heading` to `fields` (first position) and `component_props`. `body-prose` — registry priority 6 emits `{heading, body}` and `component_props` already declares both; add `heading`, `body` to `fields`. `client-gallery` — `component_props` declares `items` with no item paths in `fields`; add `items[].title`, `items[].description`. All other roles already enumerate their declared slots.
- D3: New section in `dev-build-astro/kit/contracts.md` — "Per-Page-Type Required Hero Fields", keyed on writer manifest `page_type`. Rows: `service`, `location`, `core`, `solution`, `industry` → hero required, fields `eyebrow, heading, subheadline, ctaText, ctaHref` (writer templates for these types include a CTA line). `resource`, `buying-guide` → hero required, fields `eyebrow, heading, subheadline` (template hero has no CTA). `custom`, `secondary`, `legal`, `product`, `category`, `comparison` → hero optional, baseline fields enforced when present (templates declare no hero section or a non-hero lead). Unlisted `page_type` → no gate. `ctaText`/`ctaHref` are the field names, matching the `cta` role's pair.
- D4: New step in `subroutines/finalize/content-extraction-finalize.md` after Step 4 (content coverage), before Step 5 return — "Per-Page-Type Hero Field Gate". For each `pages[]` entry with `status: complete`: resolve `page_type` against the D3 table (unlisted → skip); locate the page data file by trying `src/data/pages/<slug>.json` (slug `homepage` aliases to `home`), then `src/data/<page_type>s/<slug>.json`, then `src/data/<page_type>/<slug>.json` — `.json` only, first match wins. Hero entry = `data.sections.hero`, `data.hero`, or any `hero--<derived>` key under either level. Presence `required` with no data file or no hero entry → `HALT: HERO_REQUIRED_ABSENT:<slug>`. Hero entry present → for each required field in the row, missing or empty-after-normalization → `HALT: SECTION_FIELD_EMPTY:<slug>/hero:hero:<field>` (same code as the build-lane gate). Unreadable JSON → HALT naming the file. Add a matching line to the subroutine's Validation Checklist.
- D5: `test/section-required-fields/` changes. Rename `pass-custom-hero-heading` → `pass-custom-hero-complete` and add `eyebrow` + `subheadline` to its data entry (name reflects the new contract). New `fail-custom-hero-eyebrow-empty` (heading + subheadline present, eyebrow absent → `SECTION_FIELD_EMPTY:homepage/hero:hero:eyebrow`). New `fail-custom-hero-subheadline-empty` (heading + eyebrow present, `subheadline: ""` → `SECTION_FIELD_EMPTY:homepage/hero:hero:subheadline`). New `pass-template-hero-complete` (template `service` hero with all three fields → pass, mirrors the custom lane). `fail-template-conditional-present-empty` gains populated `eyebrow` + `subheadline` so its sole violation stays the whitespace heading. `fail-custom-hero-empty`, `fail-custom-atom-hero-empty`, `pass-custom-conditional-absent`, `pass-template-conditional-absent` unchanged — `expectIncludes` still matches.
- D6: `test/section-content-purity/` changes. `pass-custom-hero-bare-with-label` and `pass-custom-hero-exact-equality` gain `subheadline` (they already carry `eyebrow` + `heading`). Rename `pass-custom-hero-no-label` → `pass-custom-hero-category-label`: a hero without `eyebrow` can no longer pass, so switch its label field to `serviceCategory` — keeps a distinct no-duplication case and covers the third `H1_LABEL_FIELDS` entry. `fail-custom-hero-eyebrow-prefix` and `fail-template-hero-eyebrow-prefix` gain `subheadline` so the duplication stays the only violation.
- D7: `scan-section-shape-alignment.test.ts` T01b — update to assert `hero.required_fields` is `['heading', 'eyebrow', 'subheadline']` and rename the test title. Required by done-criterion 4; outside the design's named files (see header note).
- D8: `section-shape-contract.md` sync — regenerate the `hero`, `faq`, `body-prose`, `client-gallery` rows of the vocabulary table; update the Required-Field Enforcement audit-verdicts table (hero row → `fixed`, `required_fields` shipped `heading, eyebrow, subheadline`, fixture evidence the renamed/new fixtures); note that `eyebrow`/`ctaText`/`ctaHref` are satisfied through composition `props`, not writer markdown.
- D9: No edits to `verify-composition-coverage.js`, `section-contract.js`, `verification-gates.json`, or `content-extraction.md`. The verifier loads the contract at module init; Step 3c already enforces `required_fields` generically and points at the contract for projection detail; the gate description does not enumerate required fields so nothing goes stale.

## Read-first

- `.claude/skills/_shared/schemas/section-shape-contract.ts` (hero entry ~lines 123-131; full vocabulary)
- `.claude/skills/_shared/schemas/section-shape-contract.md` (mirror table + Required-Field Enforcement + audit verdicts)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`loadSectionShapeContract` AST parse — string-literal arrays only; `validateRequiredSectionFields`; `H1_LABEL_FIELDS`)
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` (fixture contract + materialization paths)
- `.claude/skills/dev-build-astro/test/section-required-fields/` and `test/section-content-purity/` (existing fixture shapes)
- `.claude/skills/dev-build-astro/kit/contracts.md` (§A storage by page type, §B parser registry — audit baseline; new table lands here)
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` (Step 4 → Step 5 insertion point, Validation Checklist)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` Step 3c (writer-lane enforcement, unchanged)
- `.claude/skills/write-content/kit/templates.md` (per-page-type hero patterns — basis for the D3 table)
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts` T01b (~line 102)

## Interfaces

- Vocabulary entry: `{ role, shape_kind, fields: string[], required_fields: string[], writer_pattern, extractor_projection, component_props: string[], allows_absent_when }` — parsed by babel from the TS source; keep all values string-literal arrays, no expressions.
- `validateRequiredSectionFields` checks top-level `entry[field]`; `normalizeRequiredFieldValue` treats missing/`""`/whitespace/`[]` as empty; emits `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` per missing field.
- Fixture `fixture.json`: `{ kind: "custom"|"template", slug, templateType?, expectStatus: "pass"|"fail", expectIncludes?: string[], composition, data }`. Custom materializes to `composition-maps/custom/<slug>.json` + `src/data/pages/<slug|home>.json`; template to `templates/<templateType>.json` + `src/data/<templateType>s/<slug>.json`.
- Manifest `pages[]`: `{ slug, path, page_type, route, status }` — `page_type` is the finalize gate's table key; `status: complete` pages only.
- Hero entry lookup: `data.sections.hero` (CUSTOM wrapper) or `data.hero` (flat template); `hero--<slug>` N:1 derived keys also count.

## Ordered checklist

1. Edit `section-shape-contract.ts` per D1 + D2.
2. Sync `section-shape-contract.md` per D8.
3. Apply `test/section-required-fields/` changes per D5 → `bun run test:section-required-fields` exits 0.
4. Apply `test/section-content-purity/` changes per D6 → `bun run test:section-content-purity` exits 0.
5. Update T01b per D7 → `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts` exits 0.
6. Add the per-page-type hero table to `kit/contracts.md` per D3.
7. Add the finalize gate step + checklist line to `content-extraction-finalize.md` per D4.
8. Run the full verification block below.

## Acceptance criteria

1. Hero `required_fields` is `['heading', 'eyebrow', 'subheadline']`; hero `fields`/`component_props` enumerate all declared slots including `ctaText`/`ctaHref`; `faq`, `body-prose`, `client-gallery` gaps closed per D2.
2. `kit/contracts.md` carries the per-page-type hero field table; `content-extraction-finalize.md` gates on it with the D4 resolution order and HALT codes.
3. `fail-custom-hero-eyebrow-empty` and `fail-custom-hero-subheadline-empty` exit non-zero with the named `SECTION_FIELD_EMPTY` codes; `pass-custom-hero-complete` and `pass-template-hero-complete` exit 0; the `composition-coverage` gate consumes the updated contract with no script changes.
4. `bun run test:section-required-fields`, `bun run test:section-content-purity`, `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck` all exit 0.

## Verification

```text
bun run test:section-required-fields
bun run test:section-content-purity
bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts
bun run hooks:selftest
bun run hooks:parity
bun run contracts:verify
bun run hooks:typecheck
```

Expected: fixture runners print `[PASS]`; the hooks test file, parity, contracts-verify and typecheck all exit 0.

## Open limitation

Hero-field enforcement covers JSON data files only. TS-family data files (`src/data/<family>/<slug>.ts`) bypass both lanes — the build verifier's TS-heuristic lane cannot present entry strings deterministically (same boundary the purity checks already document), and the finalize gate resolves `.json` only. Closing it needs a deterministic TS entry reader, out of this leaf's scope. Separately, `eyebrow`/`ctaText`/`ctaHref` are never produced from writer markdown — they must arrive via composition `props`, so every hero section now requires `props.eyebrow` at minimum; that is the intended enforcement, and writer templates are unchanged (not in this leaf's owned files).

## Dependencies

None — `blocked-by` is empty and the leaf is self-contained.

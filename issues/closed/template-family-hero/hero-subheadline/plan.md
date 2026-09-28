# Plan: hero-subheadline

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: `bun run test:extract-template-family` halts at `fail-shape-mismatch/services` with `SECTION_FIELD_EMPTY: plumbing/hero:hero:eyebrow`, and a direct `pass-three-families/services` run halts with `SECTION_FIELD_EMPTY: electrical/hero:hero:eyebrow`. No paragraph splitter exists in `extract-template-family.ts`; the hero case at lines 316-319 sets only `heading` and `body`. No brief/design conflict: pass-three compositions need the same eyebrow prop as fail-shape-mismatch to satisfy `required_fields: ['heading','eyebrow','subheadline']`; this is implied by Done 5.

## Decisions

- D1: Hero lead split in `case 'hero'` only. No existing splitter, so one local expression: `(lead?.body ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 0)`. `subheadline` is element 0 or `""` when absent; `body` is elements 1.. joined with `"\n\n"` or `""` when none. Each paragraph is trimmed, empty chunks dropped, inline markdown kept verbatim. One paragraph yields `body: ""`; no lead yields `subheadline: ""` and the existing required-field loop halts on `subheadline`.
- D2: Hero `blocks` are overwritten inside `case 'hero'` after the generic builder. Remaining paragraphs each become `{ content, shape: "body-prose" }` in order with no heading (hero `fields` do not list `blocks[].heading`). Zero remaining yields no paragraph blocks. Abnormal H3 units in a hero section keep their generic mapping (`heading` when non-empty, `content`, `shape`) appended after paragraph blocks. The generic `units.map` builder is unchanged, so non-hero blocks are byte-identical.
- D3: Composition prop merge order unchanged. The props loop after projection still overwrites every hero field including `eyebrow` and `subheadline`. No writer-only rule, no stale-prop boundary, no second check. The held disagreement stays excluded; the operator can reopen it.
- D4: Every hero that must pass gets `"props": { "eyebrow": "Acme Home Services" }`. Four compositions: `fail-shape-mismatch/compositions/service.json` hero, `pass-three-families/compositions/service.json` hero, `pass-three-families/compositions/location.json` hero, `pass-three-families/compositions/industry.json` hero. Expected JSON hero entries gain `"eyebrow": "Acme Home Services"`. No `subheadline` prop is added anywhere; the negative fixture must halt on a missing writer paragraph.
- D5: `pass-three-families` covers both split shapes. `writer/service-pages/plumbing.md` hero becomes two paragraphs: `Fast, licensed plumbing for Harrison homes and businesses.` then a blank line then `Same-week appointments across Harrison and nearby towns.` Its expected hero becomes `subheadline` para 1, `body` para 2, `blocks` one para-2 block, plus eyebrow. The other three heroes (electrical, harrison, restaurants) stay single-paragraph; their expected heroes become `subheadline` the paragraph, `body: ""`, `blocks: []`, plus eyebrow. Non-hero sections in all four expected files stay byte-identical.
- D6: New negative fixture `fail-hero-no-subheadline/` for Done 3. `fixture.json` runs family `services` with `expectStatus: fail` and `expectIncludes: ["SECTION_FIELD_EMPTY: plumbing/hero:hero:subheadline"]`. `compositions/service.json` is one hero section with the D4 eyebrow prop and no `subheadline` prop. `writer/service-pages/plumbing.md` carries H1 `Plumbing Services in Harrison`, an empty hero section (no text between the hero marker and the next marker), and standard service frontmatter. Heading and eyebrow pass, empty lead yields `subheadline: ""`, the required-field loop halts on `subheadline`.
- D7: Wire the runner into verify. Append `bun run test:extract-template-family` to `framework:verify:core` in `package.json` immediately after `bun run test:section-traceability` and before `bun run integrations:verify`. The existing `test:extract-template-family` script entry is unchanged.
- D8: Everything else frozen. `section-shape-contract.ts` untouched. No edits to other `applyRoleProjection` cases, `detectShapeKind`, `splitUnits`, the generic blocks builder, or hero CTA projection (trailing CTA lines stay unprojected; `ctaText`/`ctaHref` remain prop-only for hero). `fail-field-empty` untouched; it still halts on `hero:heading` first.

## Read-first

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (hero case 316-319; generic blocks 436-443; prop merge 450-453; required-field loop 461-467)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` (hero entry 123-131; `required_fields` order is the halt order)
- `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` (case-dir contract, golden comparison, determinism rerun)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-shape-mismatch/` (composition without eyebrow, single-paragraph hero, FAQ mismatch intent)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/pass-three-families/` (writer heroes, three compositions, four expected files, meta-lookup.json)
- `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-field-empty/` (must stay halting on heading)
- `package.json` (`test:extract-template-family` script; `framework:verify:core` insertion anchor at `test:section-traceability`)

## Interfaces

- `applyRoleProjection(entry, role, sectionMarkdown, units, sectionHeading, heroHeading)`: hero reads `units.find(u => !u.h3)?.body` as the lead and `heroHeading` from the page H1; it writes `heading`, `subheadline`, `body`, `blocks`.
- Paragraph list: `string[]` from the D1 expression; element 0 is the subheadline, elements 1.. joined with `\n\n` are the body, elements 1.. mapped are the paragraph blocks.
- Hero blocks: `{ content: string, shape: "body-prose" }[]` plus preserved H3 blocks; `blocks: []` is valid because hero `required_fields` do not include `blocks`.
- Fixture case dir: `fixture.json` (`families[]`, `expectStatus`, `expectIncludes`), `writer/`, `compositions/`, optional `meta-lookup.json`, `expected/` goldens compared byte-for-byte after two deterministic runs.
- Halt strings: `SECTION_FIELD_EMPTY:<slug>/<mapping>:<role>:<field>` in `required_fields` order; `SECTION_SHAPE_MISMATCH` with `<slug>/<mapping> declared=<roles> detected=<kind>`.

## Ordered checklist

1. Edit `extract-template-family.ts` hero case per D1, D2, D3 (Done 1, 2, 3, 6) — single-paragraph heroes now emit `subheadline` plus empty body, multi-paragraph heroes split, empty heroes emit empty subheadline.
2. Add the D4 eyebrow prop to `fail-shape-mismatch/compositions/service.json` (Done 4) — hero passes and the run reaches the FAQ mismatch.
3. Apply D4 eyebrow props plus the D5 writer change to `pass-three-families` compositions and `writer/service-pages/plumbing.md`, then regenerate the four expected heroes per D5 with non-hero sections untouched (Done 1, 2, 5, 6).
4. Create `fail-hero-no-subheadline/fixture.json`, `compositions/service.json`, `writer/service-pages/plumbing.md` per D6 (Done 3).
5. Edit `package.json` `framework:verify:core` per D7 (Done 7).
6. Run `bun run test:extract-template-family`, `bun run hooks:typecheck`, `bun run framework:verify` per Verification (Done 7, 8).

No agent or human doc is affected.

## Acceptance criteria

1. Two-paragraph hero: `subheadline` equals paragraph 1; `body` equals paragraph 2 joined in order with markdown intact; `blocks` holds one block per remaining paragraph in order; paragraph 1 appears in neither `body` nor `blocks`. Evidence is the updated `pass-three-families` plumbing golden.
2. One-paragraph hero: `subheadline` equals the paragraph, `body` is `""`, extraction exits 0. Evidence is the electrical, harrison, and restaurants goldens with `blocks: []`.
3. Empty hero with H1, eyebrow prop, and no `subheadline` prop exits non-zero with `SECTION_FIELD_EMPTY: plumbing/hero:hero:subheadline`. Evidence is the new `fail-hero-no-subheadline` case.
4. `fail-shape-mismatch/services` exits non-zero with `SECTION_SHAPE_MISMATCH`, `plumbing/faq`, `declared=faq`, `detected=paragraphs`, and no `hero:` field code in output.
5. `pass-three-families` all three families exit 0 and the four expected files match byte-for-byte including the split hero entries.
6. Non-hero output unchanged: `fail-field-empty` still halts on `plumbing/hero:hero:heading`; all non-hero sections in `pass-three-families` goldens are byte-identical to base.
7. `bun run test:extract-template-family` exits 0 and `framework:verify:core` contains `bun run test:extract-template-family`.
8. `bun run hooks:typecheck` and `bun run framework:verify` exit 0.

## Verification

```text
bun run test:extract-template-family
bun run hooks:typecheck
bun run framework:verify
```

Expected: the fixture runner prints `[PASS]` for `fail-field-empty`, `fail-hero-no-subheadline`, `fail-shape-mismatch`, `pass-three-families`, then `[PASS] extract-template-family fixtures verified`; typecheck and framework verify exit 0. No credentials are named by the design (`Needs: None`), so no env presence check applies.

## Open limitation

A composition `subheadline` prop still masks a missing writer paragraph because props overwrite projection uniformly; the held boundary (negative plus stale-prop fixture) is excluded here and needs a follow-up leaf if the operator wants it. Separately, a trailing hero CTA line is not projected despite the contract sentence, so hero `ctaText`/`ctaHref` stay prop-only.

## Dependencies

None.

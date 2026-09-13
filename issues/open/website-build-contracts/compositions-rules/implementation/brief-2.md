# Sub-brief 2: fixture harnesses and wiring

## 1. Goal

Executable fixtures for the new composition rules, per plan D8 (`../plan.md`). Depends on brief-1's doc text (HALT codes and gate names must match `subroutines/finalize/composition-validator.md`).

## 2. Acceptance criteria

- AC4: Each new rule has failing and passing fixtures; existing composition tests pass.
- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` passes with bound-form fixtures.
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` passes; `bun run test:composition-rules` works and is in `framework:verify:core`.

## 3. Read-first

`../plan.md` (D8), `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` (copy this harness pattern), `kit/fixtures/canonical-section-coherence/*.json`, the updated `subroutines/finalize/composition-validator.md` and `kit/contracts.md`, `package.json`, and this skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

1. `scripts/verify-canonical-section-coherence-fixtures.js`:
   - Fixtures gain optional `unitSpecBlocks`: `{ "service-area-framing": { "<variant>": { "eyebrow": "...", "headline": "...", "subhead": "...", "cta": {...} } } }` simulating `canonical_section_props.service-area-grid.<variant>.props`.
   - In `validateCanonicalCoherence`, replace the literal-props framing check for `comp-section-service-area-grid`: require `section.propsSource` with `kind: "canonical"`, `source: "unit-spec-v1"`, `projection: "service-area-framing"`, non-empty kebab-case `variant` → missing/malformed `CANONICAL_FRAMING_MISSING`; any of `eyebrow|headline|subhead|cta` in `section.props` → `CANONICAL_FRAMING_LITERAL`; binding present but `unitSpecBlocks` lacks the variant or a non-empty required field → `CANONICAL_FRAMING_MISSING`. Keep the existing links-empty check ordering (links before framing) so `links-empty-negative` still halts on its code — give that fixture a valid `propsSource` + `unitSpecBlocks` so only its intended halt fires.
   - Assert the validator doc contains `CANONICAL_FRAMING_LITERAL`, `CTA_TERMINAL_MISSING`, `GEO_SURFACE_MULTIPLE`, `ORPHAN_SECTION`, `BACKGROUND_PARITY` (doc-text assertions, same style as existing).
2. `kit/fixtures/canonical-section-coherence/`:
   - `positive-local-business.json`: replace literal `props` with `propsSource` (`variant: "homepage"`) and add `unitSpecBlocks` for it.
   - `framing-missing-negative.json`: keep as the no-binding negative.
   - New `framing-literal-negative.json`: valid `propsSource` plus literal `props.eyebrow` → `CANONICAL_FRAMING_LITERAL`.
   - New `framing-unresolved-negative.json`: valid `propsSource` whose variant is absent from `unitSpecBlocks` → `CANONICAL_FRAMING_MISSING`.
   - Any other fixture with a `comp-section-service-area-grid` section gets a valid `propsSource` + `unitSpecBlocks` so only its intended halt fires.
3. New `scripts/verify-composition-rules-fixtures.js` + `kit/fixtures/composition-rules/`:
   - Fixture shape: `{ "name", "expectedHalt", "compositions": { "<rel-path>": <composition json> }, "writtenSections": { "<slug>": ["<section-id>"] } }`. `writtenSections` keys are template `pages[]` slugs or custom page slugs; it simulates the manifest+marker lookup.
   - Harness checks in gate order, first halt wins: (a) CTA-terminal — highest-`order` section must be non-conditional with declared role `cta` (`shape` or `content_atoms[].role`); (b) geo surface — count sections with role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}`, >1 → `GEO_SURFACE_MULTIPLE`; (c) orphan — every id in `writtenSections[slug]` must appear as a `content_mapping` in the template covering that slug or `content_source` in the custom composition; (d) background parity — adjacent sections sharing `background` → `BACKGROUND_PARITY`. Also assert each HALT code string exists in the validator doc.
   - Fixtures: `positive` (cta-terminal, one geo, all written sections mapped including a conditional one, alternating backgrounds), `cta-terminal-negative`, `conditional-cta-negative`, `geo-surface-multiple-negative`, `orphan-section-negative`, `background-parity-negative`.
4. `package.json`: add `"test:composition-rules": "node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js"` and append `&& bun run test:composition-rules` to `framework:verify:core` after `test:canonical-section-coherence`.

## 5. Do-not

- Do not edit the docs — brief-1 owns them; if a doc lacks a HALT code you need, return a mismatch naming it.
- Do not change existing fixtures' `expectedHalt` values.
- Do not add dependencies; plain node, same style as the existing harness.
- Do not weaken checks to make fixtures pass.
- A conflicting requirement returns as a mismatch with evidence, not a scope change; exception is a revised brief from B. These exclusions stand because doc text is the prior unit's surface, existing halts pin behavior, and the harness must stay dependency-free like its sibling.

## 6. Ordered steps

1. Update coherence harness + fixtures; run it — expect green only after fixture updates (red first: run before editing to see literal-props fixture fail under the new check).
2. Write composition-rules harness + fixtures; run — each negative must halt on its code, positive passes.
3. package.json wiring; run `bun run test:composition-rules`.
Advisory: ~10 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=b23ddb3f47b001d2c06ac81f0d07d27f6e97c992`. Step-level: the two `node` fixture commands above.

## 8. Done-when

Both fixture scripts pass, `test:composition-rules` runs and is wired into `framework:verify:core`, and the changed-test command passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

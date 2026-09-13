# Sub-brief 1: contract and subroutine docs

## 1. Goal

Update the design-create-compositions contract surface so framing props are a bound projection, three new composition rules exist, and background parity is an error. Plan D1–D7 (`../plan.md`) are binding.

## 2. Acceptance criteria

- AC1: `kit/contracts.md` and `build/template-composition.md` express framing props as a `propsSource` unit-spec projection; Gate 9 validates the binding, resolves it against `canonical_section_props`, and rejects literals.
- AC2: `build/template-composition.md` states ends-on-CTA and one-geo-surface; Gate 10 enforces both on custom and template compositions.
- AC3: Gate 11 fails any written section with no referencing composition section; Gate 6 background parity is ERROR.

## 3. Read-first

`../plan.md` (D1–D7, Interfaces), `.claude/skills/design-create-compositions/kit/contracts.md`, `subroutines/finalize/composition-validator.md`, `subroutines/build/template-composition.md`, `subroutines/build/page-composition.md`, `.claude/docs/canonical-data-sources.md`, `.claude/skills/write-content/kit/templates.md` (~L300–360), `.claude/skills/write-content/kit/contracts.md` manifest schema (~L330–360), `.claude/skills/_shared/constants/section-markers.json`, `.claude/skills/_shared/schemas/section-shape-contract.ts`, `.claude/skills/design-create-compositions/SKILL.md`, `kit/quickref.md`, and this skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

All paths under `.claude/skills/design-create-compositions/` unless noted.

1. `kit/contracts.md`:
   - Add optional `propsSource` to both per-section field lists: `{ "kind": "canonical", "source": "unit-spec-v1", "projection": "service-area-framing", "variant": "<unit-spec page-type key>" }`. It is a prop authority, not a content authority — excluded from the `content_source`/`content_mapping`/`dataSource` mutual-exclusion rule. `variant` names the key under `unit_spec.canonical_section_props.service-area-grid` (`homepage`, `service-detail`, `industry-detail`, `geo-page`); template compositions use the family's page-type key, CUSTOM the page's own.
   - `props` description: drop the hydration sentence; on `comp-section-service-area-grid`, literal `eyebrow`, `headline`, `subhead`, `cta` keys are forbidden (no literal escape); other `props` keys remain legal.
   - Template example order-3 section: replace literal `props` with the `propsSource` binding.
   - Validation Rules: extend rule 13 (propsSource is not a content authority) and append rules for: propsSource shape + literal rejection on service-area-grid; CTA-terminal; one geo surface (role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}`); orphan written sections; background parity as error.
2. `.claude/docs/canonical-data-sources.md`: add a "Unit-spec prop projections" row/section registering `service-area-framing` — source `unit-spec-v1`, variant = unit-spec page-type key, output = component framing props (`eyebrow`, `headline`, `subhead`, optional `cta`) resolved from `canonical_section_props`.
3. `subroutines/build/template-composition.md`: remove `unit_specs_path` input row; rewrite Step 4.5 to emit the `propsSource` binding (no literal copy); state the two rules — every composition ends on its CTA (non-conditional, declared role `cta`) and one geo surface per page; update the Validation checklist.
4. `subroutines/build/page-composition.md`: remove `unit_specs_path` input row; replace Step 6c with emitting `propsSource` on CUSTOM `comp-section-service-area-grid` sections; reference the CTA-terminal and one-geo-surface rules.
5. `subroutines/finalize/composition-validator.md`:
   - Inputs: add required `content_path` (writer deliverables root with `manifest.yaml`) and optional `unit_specs_path` (writer-copy unit specs for `propsSource` resolution); update frontmatter `inputs:` and the Input table.
   - Gate 6 item 1 → `HALT: BACKGROUND_PARITY: [page, section_ids]` on adjacent sections sharing the same `background` class; items 2–3 stay WARN.
   - Gate 9 item 4 rewrite: `comp-section-service-area-grid` requires well-formed `propsSource`; missing/malformed → `HALT: CANONICAL_FRAMING_MISSING: [section_id, detail]`; literal framing key in `props` → `HALT: CANONICAL_FRAMING_LITERAL: [section_id, field]`; binding present but `canonical_section_props.service-area-grid.<variant>.props` absent or missing non-empty `eyebrow/headline/subhead` → `CANONICAL_FRAMING_MISSING` naming the spec path; `unit_specs_path` absent while a service-area-grid section exists → `CANONICAL_FRAMING_MISSING` with `unit_specs_path absent` detail. `propsSource` on other components validates shape only; unknown projection → `HALT: UNKNOWN_CANONICAL_PROJECTION`.
   - Append Gate 10 (Composition Structure): highest-`order` content-area section must be a non-conditional CTA (declared role `cta` via `shape` or a `content_atoms[]` entry) else `HALT: CTA_TERMINAL_MISSING: [page]`; at most one geo surface per page else `HALT: GEO_SURFACE_MULTIPLE: [page, section_ids]`. Applies to custom and template compositions.
   - Append Gate 11 (Orphan Section Coverage): for every non-SECONDARY page resolve its written file (template pages via `pages[]` slug → manifest `unit_id`; custom via `page` route → manifest `route`), collect `<!-- section: id -->` markers, require each id referenced by `content_mapping` on the family's template (conditional counts) or `content_source` on the custom composition; else `HALT: ORPHAN_SECTION: [page, section_id]`.
   - Update the `_composition-notes.md` report template and the Validation checklist for the new gates.
6. `SKILL.md`: `unit_specs_path` description → consumed by the finalize validator for `propsSource` resolution; validator subroutine row key inputs gain `content_path`, `unit_specs_path`.
7. `.claude/skills/write-content/kit/templates.md` (~L332): the "composition-map creation hydrates these values into section `props`" sentence → sections bind via `propsSource` and the finalize validator resolves the binding.
8. `kit/quickref.md`: one line under Section Ordering Principles — every composition ends on its CTA; one geo surface per page.

## 5. Do-not

- Do not edit `.claude/skills/_shared/schemas/section-shape-contract.{ts,md}` — excluded leaf surface; its stale literal-framing claim is a recorded limitation.
- Do not touch `dev-build-astro` — consumer-side resolution is another leaf.
- Do not renumber existing gates; append Gate 10 and Gate 11.
- Do not weaken existing Gate 9 items 1–3 or other gates.
- Do not edit fixture JSON or scripts — that is brief-2.
- A conflicting requirement returns as a mismatch with evidence, not a scope change; exception is a revised brief from B. These exclusions stand because the sibling leaf owns its file, consumer resolution is out of scope, gate references elsewhere pin existing numbers, and fixtures are the next unit's surface.

## 6. Ordered steps

1. contracts.md (AC1–AC3 contract text).
2. canonical-data-sources.md (D7 registry).
3. template-composition.md (AC1, AC2).
4. page-composition.md (AC1).
5. composition-validator.md (AC1–AC3 gates).
6. SKILL.md + templates.md + quickref.md (D6, D7).
Advisory: ~8 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=b23ddb3f47b001d2c06ac81f0d07d27f6e97c992`.

## 8. Done-when

Docs express all four ACs; the changed-test command passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

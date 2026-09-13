# Plan: compositions-rules

Debate off (`debate: 'no'`); synthesized directly from brief + locked design (M1: framing props via dataSource projection, no literal escape).

## Decisions

- **D1 — `propsSource` sibling binding for framing props.** `dataSource` is single-valued and locked to `source: "navigation-spec-v1"`, and a service-area-grid section already spends it on the geo inventory. Add an optional `propsSource` field to both schemas, same binding shape: `{ "kind": "canonical", "source": "unit-spec-v1", "projection": "service-area-framing", "variant": "<unit-spec page-type key>" }`. `variant` names the key under `unit_spec.canonical_section_props.service-area-grid` (`homepage`, `service-detail`, `industry-detail`, `geo-page`); template compositions use the family's page-type key, CUSTOM compositions the page's own. `propsSource` is a prop authority, not a content authority — it does not enter the `content_source`/`content_mapping`/`dataSource` mutual-exclusion rule. On `comp-section-service-area-grid`, literal `props.eyebrow/headline/subhead/cta` are forbidden (no literal escape); other `props` keys remain legal for mockup extraction.
- **D2 — Gate 9 validates the binding and resolves it.** Rewrite Gate 9 item 4: a `comp-section-service-area-grid` section must carry a well-formed `propsSource` (kind/source/projection exact, variant non-empty kebab-case). Missing or malformed binding → `HALT: CANONICAL_FRAMING_MISSING: [section_id, detail]`; any literal framing key in `props` → `HALT: CANONICAL_FRAMING_LITERAL: [section_id, field]`; binding present but `canonical_section_props.service-area-grid.<variant>.props` absent or missing non-empty `eyebrow/headline/subhead` in the unit spec → `HALT: CANONICAL_FRAMING_MISSING` naming the spec path. Validator gains optional input `unit_specs_path`; absent while a service-area-grid section exists → `CANONICAL_FRAMING_MISSING` with `unit_specs_path absent` detail. `propsSource` on any other component validates shape only; unknown projection → `HALT: UNKNOWN_CANONICAL_PROJECTION`.
- **D3 — Gate 10: Composition Structure (new, appended).** Two page-level rules on every composition file, custom and template: (a) the highest-`order` content-area section must be a non-conditional CTA — declared role `cta` via `shape` or a `content_atoms[]` entry with `role: "cta"` — else `HALT: CTA_TERMINAL_MISSING: [page]`; (b) at most one geo surface per page, where a geo surface is a section with declared role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}` — else `HALT: GEO_SURFACE_MULTIPLE: [page, section_ids]`. `build/template-composition.md` states both rules ("every composition ends on its CTA", "one geo surface per page"); `build/page-composition.md` references them for CUSTOM pages.
- **D4 — Gate 11: Orphan Section Coverage (new, appended).** Validator gains required input `content_path` (writer deliverables root with `manifest.yaml`). For every non-SECONDARY page: resolve its written file (template pages via `pages[]` slug → manifest `unit_id`; custom via `page` route → manifest `route`), collect `<!-- section: id -->` markers, and require each id to be referenced by a composition section — `content_mapping` on the family's template (conditional sections count as receiving) or `content_source` on the custom composition. Unreferenced id or unresolvable page file → `HALT: ORPHAN_SECTION: [page, section_id]`.
- **D5 — Gate 6 background parity becomes ERROR.** Gate 6 item 1 (same-component background alternation parity) escalates from WARN to `HALT: BACKGROUND_PARITY: [page, section_ids]`; items 2–3 stay WARN. The validator stays read-only — the brief's "make parity an error" governs; A89's re-flow phrasing is foreclosed by the validator's no-mutation contract.
- **D6 — Hydration removed, input rerouted.** Delete page-composition Step 6c and template-composition Step 4.5 literal-copy steps (both replaced by "emit the `propsSource` binding"); drop the now-unused `unit_specs_path` input row from both build subroutines. `unit_specs_path` stays a skill-level optional input, re-described as consumed by the finalize validator for `propsSource` resolution. Update `SKILL.md` input description and the validator row's key inputs (`content_path`, `unit_specs_path`).
- **D7 — Registry and stale-claim fixes.** Add a "Unit-spec prop projections" row for `service-area-framing` in `.claude/docs/canonical-data-sources.md` (source `unit-spec-v1`, variant = unit-spec page-type key, output = component framing props). Correct the hydration claim in `write-content/kit/templates.md` (~L332) to describe binding + validator resolution. `section-shape-contract.md:53` ("writer-owned framing props remain legal") is now false but excluded (slot-and-hero-fields leaf) — recorded for review, not edited.
- **D8 — Fixtures.** Update `verify-canonical-section-coherence-fixtures.js`: fixtures gain a `unitSpecBlocks` map simulating `canonical_section_props` lookup; `positive-local-business` switches literal `props` to `propsSource`; `framing-missing-negative` stays (no binding); add `framing-literal-negative` (literal props present) and `framing-unresolved-negative` (binding present, spec block absent); harness asserts the new HALT codes exist in the validator doc. New `scripts/verify-composition-rules-fixtures.js` + `kit/fixtures/composition-rules/` covering Gate 10/11/6-parity: `positive` (cta-terminal, one geo, all written sections mapped incl. conditional, alternating backgrounds), `cta-terminal-negative`, `conditional-cta-negative`, `geo-surface-multiple-negative`, `orphan-section-negative`, `background-parity-negative`. Fixture shape: `{ name, expectedHalt, compositions: {path: json}, writtenSections: {slug: [ids]} }`; harness runs checks in gate order, first halt wins. `package.json` adds `test:composition-rules` and appends it to `framework:verify:core` after `test:canonical-section-coherence`.

## Read-first

- `.claude/skills/design-create-compositions/kit/contracts.md` — both schemas, validation rules 13–15
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gates 1–9, report template
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — Step 4.5, inputs
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — Step 6c, inputs
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` + `kit/fixtures/canonical-section-coherence/*.json` — harness pattern to extend
- `.claude/docs/canonical-data-sources.md` — projection registry format
- `.claude/skills/write-content/kit/templates.md` (~L300–360) + `subroutines/prep/extract-unit-specs.md` Step 2.6c — `canonical_section_props` block shape and page-type keys
- `.claude/skills/write-content/kit/contracts.md` manifest schema (~L330–360) + `.claude/skills/_shared/constants/section-markers.json` — unit→file resolution and section-id markers for Gate 11
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — role vocabulary (`cta`, `service-area-grid`)
- `.claude/skills/design-create-compositions/SKILL.md` + `kit/quickref.md` — input manifest and ordering principles
- `package.json` — script wiring

## Interfaces

- `propsSource`: `{ kind: "canonical", source: "unit-spec-v1", projection: "service-area-framing", variant: string }` — new optional section field, both schemas.
- `unit_spec.canonical_section_props.<section_id>.<page-type>.props` — existing writer-prep block; validator resolves `variant` against it.
- Writer `manifest.yaml` `units[]` (`unit_id`, `route`, `path`) + `<!-- section: id -->` markers — Gate 11 inputs.
- `_component-map.json`, IA `pageType` — existing validator inputs, unchanged.

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `kit/contracts.md` | `propsSource` documented in both field lists; `props` description drops hydration; rules added for binding shape, literal rejection, CTA-terminal, one-geo-surface, orphan sections, parity-as-error; template example shows binding not literals |
| 2 | `.claude/docs/canonical-data-sources.md` | `service-area-framing` unit-spec projection registered |
| 3 | `subroutines/build/template-composition.md` | Step 4.5 emits `propsSource`; ends-on-CTA + one-geo-surface rules stated; `unit_specs_path` input row removed; checklist updated |
| 4 | `subroutines/build/page-composition.md` | Step 6c removed, binding emission stated for CUSTOM service-area-grid; `unit_specs_path` input row removed |
| 5 | `subroutines/finalize/composition-validator.md` | inputs gain `content_path` (required) + `unit_specs_path` (optional); Gate 6.1 → HALT `BACKGROUND_PARITY`; Gate 9.4 rewritten per D2; Gate 10 + Gate 11 appended; report template + checklist updated |
| 6 | `SKILL.md` | `unit_specs_path` description → validator-side resolution; validator subroutine row key inputs updated |
| 7 | `write-content/kit/templates.md` | hydration sentence → binding + validator resolution |
| 8 | `scripts/verify-canonical-section-coherence-fixtures.js` + `kit/fixtures/canonical-section-coherence/` | bound-form positives; `framing-literal-negative`, `framing-unresolved-negative` added; all assert expected halts |
| 9 | `scripts/verify-composition-rules-fixtures.js` + `kit/fixtures/composition-rules/` | six fixtures fail/pass per D8 |
| 10 | `package.json` | `test:composition-rules` added and wired into `framework:verify:core` |

## Verification

- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (i.e. `bun run test:composition-rules`)
- `bun run hooks:parity && bun run contracts:verify` (configured `checks.test`)
- `bun run sections:scan && bun run skills:scan` — SKILL.md frontmatter and shape-adjacent docs touched

## Acceptance criteria

- AC1: `kit/contracts.md` and `build/template-composition.md` express framing props as a `propsSource` unit-spec projection; Gate 9 validates the binding, resolves it against `canonical_section_props`, and rejects literals.
- AC2: `build/template-composition.md` states ends-on-CTA and one-geo-surface; Gate 10 enforces both on custom and template compositions.
- AC3: Gate 11 fails any written section with no referencing composition section; Gate 6 background parity is ERROR.
- AC4: Each new rule has failing and passing fixtures; existing composition tests pass.

## Open limitations (preserved, not scope)

- `dev-build-astro` does not resolve `propsSource` at build time; consumer-side resolution and build-verifier enforcement belong to the astro-prep-and-extraction leaf's extraction work. Until it lands, bound framing validates at composition but has no downstream consumer.
- `section-shape-contract.md:53` still claims literal writer-owned framing props are legal — stale after D1, but the file is excluded (slot-and-hero-fields leaf). Flagged for review.

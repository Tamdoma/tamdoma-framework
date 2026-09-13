# Implementation brief: compositions-rules

## 1. Goal

Bind template framing props from data, add CTA-terminal / one-geo-surface / orphan-section rules, and make Gate 6 background parity an error. Plan decisions D1–D8 in `../plan.md` are binding.

## 2. Acceptance criteria

- AC1: `kit/contracts.md` and `build/template-composition.md` express framing props as a `propsSource` unit-spec projection; Gate 9 validates the binding, resolves it against `canonical_section_props`, and rejects literals.
- AC2: `build/template-composition.md` states ends-on-CTA and one-geo-surface; Gate 10 enforces both on custom and template compositions.
- AC3: Gate 11 fails any written section with no referencing composition section; Gate 6 background parity is ERROR.
- AC4: Each new rule has failing and passing fixtures; existing composition tests pass.

## 3. Read-first

`../plan.md` (D1–D8, interfaces, checklist), `.claude/skills/design-create-compositions/kit/contracts.md`, `subroutines/finalize/composition-validator.md`, `subroutines/build/{template-composition,page-composition}.md`, `scripts/verify-canonical-section-coherence-fixtures.js`, `kit/fixtures/canonical-section-coherence/`, `.claude/docs/canonical-data-sources.md`, `.claude/skills/write-content/kit/templates.md` (~L330), `.claude/skills/write-content/kit/contracts.md` manifest schema, `.claude/skills/_shared/constants/section-markers.json`, `.claude/skills/_shared/schemas/section-shape-contract.ts`, `SKILL.md`, `package.json`, and this skill folder's `ponytail.md`.

## 4. Change list

Two sequential units, each with its own sub-brief:

- **brief-1 (docs):** contracts.md, canonical-data-sources.md, template-composition.md, page-composition.md, composition-validator.md, SKILL.md, write-content/kit/templates.md.
- **brief-2 (fixtures):** verify-canonical-section-coherence-fixtures.js + its fixtures, new verify-composition-rules-fixtures.js + kit/fixtures/composition-rules/, package.json.

## 5. Do-not

- Do not edit `.claude/skills/_shared/schemas/section-shape-contract.{ts,md}` — excluded (slot-and-hero-fields leaf); its stale "literal framing legal" claim is a recorded limitation, not work.
- Do not touch `dev-build-astro` — consumer-side `propsSource` resolution belongs to the astro-prep-and-extraction leaf.
- Do not renumber existing gates; new gates append as Gate 10 and Gate 11.
- Do not weaken or remove existing Gate 9 items 1–3 or any existing fixture's expected halt.
- A conflicting requirement returns as a mismatch with evidence, not a scope change; exception is a revised brief from B.

## 6. Ordered steps

1. brief-1 → docs per D1–D7 (AC1–AC3 doc surface).
2. brief-2 → harnesses + fixtures + package.json per D8 (AC4), red then green per fixture.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=b23ddb3f47b001d2c06ac81f0d07d27f6e97c992`. Step-level fixture evidence: `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` and `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js`.

## 8. Done-when

All four ACs hold, both fixture scripts pass, `test:composition-rules` is wired into `framework:verify:core`, and the full blocking suite passes once as B.

Changed files and reasons: kit/contracts.md (propsSource field, rules 16–20), .claude/docs/canonical-data-sources.md (service-area-framing registry), build/template-composition.md + build/page-composition.md (binding emission, structure rules, unit_specs_path rows removed), finalize/composition-validator.md (content_path/unit_specs_path inputs, Gate 6.1 HALT, Gate 9.4 rewrite, Gates 10–11), SKILL.md + write-content/kit/templates.md + kit/quickref.md (stale hydration claims), verify-canonical-section-coherence-fixtures.js + fixtures (bound-form, framing-literal/unresolved negatives), verify-composition-rules-fixtures.js + kit/fixtures/composition-rules/ (six fixtures), package.json (test:composition-rules wired into framework:verify:core). Details in report-1.md and report-2.md.
Tests run: `node verify-canonical-section-coherence-fixtures.js` PASS (red before fixture update, green after); `node verify-composition-rules-fixtures.js` PASS, each negative halts on its code; `bun run test:composition-rules` PASS; `AKROGON_BASE=b23ddb3f… bun run hooks:parity` 36/36 PASS; `bun run contracts:verify` ok (pre-existing warnings only); `bun run sections:scan` COMPLIANT; `bun run skills:scan` compliant=78 failures=0.
Known limitations: dev-build-astro does not resolve propsSource at build time (astro-prep-and-extraction leaf owns consumer resolution); section-shape-contract.md:53 still claims literal framing props are legal (excluded leaf surface, flagged for review); atom-level `when_present` on a cta role not separately fixtured.
Unverified criteria: none.

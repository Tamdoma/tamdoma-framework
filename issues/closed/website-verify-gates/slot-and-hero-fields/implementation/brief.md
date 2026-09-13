# Implementation brief: slot-and-hero-fields

## 1. Goal

Require every declared component slot and per-page-type hero fields, with fixtures — plan decisions D1–D9 in `issues/open/website-verify-gates/slot-and-hero-fields/plan.md`. Two units: brief-1 (contract + fixtures + pinned test), brief-2 (contracts.md table + finalize gate).

## 2. Acceptance criteria

1. `section-shape-contract.ts` hero `required_fields` is `['heading', 'eyebrow', 'subheadline']`; hero `fields`/`component_props` enumerate all declared slots (`eyebrow`, `heading`, `subheadline`, `body`, `ctaText`, `ctaHref`, `blocks`); `faq`, `body-prose`, `client-gallery` gaps closed per plan D2.
2. `kit/contracts.md` carries the per-page-type required hero field table; `content-extraction-finalize.md` gates on it with the plan D4 resolution order and HALT codes.
3. `fail-custom-hero-eyebrow-empty` and `fail-custom-hero-subheadline-empty` exit non-zero with the named `SECTION_FIELD_EMPTY` codes; `pass-custom-hero-complete` and `pass-template-hero-complete` exit 0; `composition-coverage` consumes the updated contract with no script changes.
4. `bun run test:section-required-fields`, `bun run test:section-content-purity`, `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:typecheck` all exit 0.

## 3. Read-first list

- `issues/open/website-verify-gates/slot-and-hero-fields/plan.md` (binding decisions D1–D9)
- `.claude/skills/_shared/schemas/section-shape-contract.ts` and `.md` (contract + mirror doc)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (AST loader — string-literal arrays only)
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` (fixture contract)
- `.claude/skills/dev-build-astro/test/section-required-fields/`, `test/section-content-purity/` (existing fixture shapes — copy them)
- `.claude/skills/dev-build-astro/kit/contracts.md`, `subroutines/finalize/content-extraction-finalize.md`
- `.claude/hooks/tests/scan-section-shape-alignment.test.ts` T01b
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- brief-1: `section-shape-contract.ts` (hero entry + faq/body-prose/client-gallery fields), `section-shape-contract.md` (table + audit verdicts), `test/section-required-fields/` (rename 1, add 3, edit 1), `test/section-content-purity/` (rename 1, edit 3), `scan-section-shape-alignment.test.ts` T01b.
- brief-2: `kit/contracts.md` (new per-page-type hero table), `content-extraction-finalize.md` (new gate step + checklist line).
- Vocabulary entries keep string-literal arrays — the JS loader parses the TS via babel, no expressions.
- `validateRequiredSectionFields` emits `SECTION_FIELD_EMPTY:<page>/<sectionId>:<role>:<field>` per missing/empty top-level field.
- Fixture shape: `{ kind, slug, templateType?, expectStatus, expectIncludes?, composition, data }`; custom → `src/data/pages/<slug|home>.json`, template → `src/data/<templateType>s/<slug>.json`.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-composition-coverage.js`, `section-contract.js`, `verification-gates.json`, or `content-extraction.md` — the gate consumes the contract dynamically (plan D9); exception: revised brief from B.
- Do not add `ctaText`/`ctaHref` to hero `required_fields` — CTA is per-page-type (D3), not role-level; exception: revised brief.
- Do not edit writer templates or `write-content` files — outside owned files; exception: revised brief.
- Do not weaken `expectIncludes` or delete fixtures to make them pass — repair the data instead; exception: none.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

1. brief-1: fixtures red → contract + doc + test edits → green (see brief-1 §6).
2. brief-2: contracts.md table + finalize gate (see brief-2 §6).
3. B: full verification block from plan.md.

Advisory size: brief-1 ~8 files under ~35 turns; brief-2 ~2 files under ~10 turns.

## 7. Commands

`test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e378be1c99b0c4c73b241c90e08aaef5c7e50d55`.

Criterion-level targeted checks (not the full suite): `bun run test:section-required-fields`, `bun run test:section-content-purity`, `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts`.

## 8. Done-when, evidence and report

All four acceptance criteria verified with pasted command output; fixture red/green evidence recorded; limitations explicit.

Changed files and reasons: `.claude/skills/_shared/schemas/section-shape-contract.ts` (hero entry per D1; faq/body-prose/client-gallery fields per D2), `section-shape-contract.md` (rows + audit verdicts per D8), `test/section-required-fields/` (rename pass-custom-hero-heading→pass-custom-hero-complete, new fail-custom-hero-eyebrow-empty/fail-custom-hero-subheadline-empty/pass-template-hero-complete, edit fail-template-conditional-present-empty), `test/section-content-purity/` (rename pass-custom-hero-no-label→pass-custom-hero-category-label, add subheadline to 4 hero fixtures), `.claude/hooks/tests/scan-section-shape-alignment.test.ts` (T01b per D7), `.claude/skills/dev-build-astro/kit/contracts.md` (§G per-page-type hero table per D3), `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` (Step 4.1 gate + checklist per D4).
Tests run: `bun run test:section-required-fields` red-then-green (new fail fixtures failed on old contract, PASS after contract edit); `bun run test:section-content-purity` PASS; `bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` 7/0; `bun run hooks:selftest` 1507/0; `bun run hooks:parity` 36/0; `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings); `bun run hooks:typecheck` exit 0.
Known limitations: TS-family data files bypass JSON-only hero-field enforcement (plan open limitation); eyebrow/ctaText/ctaHref arrive only via composition props.
Unverified criteria: none.

# Review A: slot-and-hero-fields

Base: e378be1c99b0c4c73b241c90e08aaef5c7e50d55
Reviewed head: 7d06b4a32 (slot-and-hero-fields: require hero eyebrow/subheadline, per-page-type hero gate)
Debate: no — no positions/rebuttal artifacts expected or present.

## Findings

None.

## Verification evidence

- `bun run test:section-required-fields` → `[PASS] section-required-fields fixtures verified`
- `bun run test:section-content-purity` → `[PASS] section-content-purity fixtures verified`
- `bun test ./.claude/hooks/tests/scan-section-shape-alignment.test.ts` → 7 pass, 0 fail (T01b asserts `['heading','eyebrow','subheadline']`)
- `bun run hooks:selftest` → 1507 pass, 0 fail
- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only)
- `bun run hooks:typecheck` → exit 0

## Criteria check

1. Hero `required_fields` = `['heading','eyebrow','subheadline']`; `fields`/`component_props` enumerate `eyebrow, heading, subheadline, body, ctaText, ctaHref, blocks` — matches D1. faq gains `heading` in `fields` + `component_props`; body-prose gains `heading`,`body` in `fields`; client-gallery gains `items[].title`,`items[].description` — matches D2.
2. `kit/contracts.md` §G carries the per-page-type table (lettering consistent with §A–§F); `content-extraction-finalize.md` Step 4.1 implements the D4 resolution order (pages → `<page_type>s` → `<page_type>`, `.json` only, `homepage`→`home` alias), `HERO_REQUIRED_ABSENT` / `SECTION_FIELD_EMPTY` / `HERO_DATA_UNREADABLE` halts, plus the checklist line.
3. `fail-custom-hero-eyebrow-empty` expects `SECTION_FIELD_EMPTY:homepage/hero:hero:eyebrow`; `fail-custom-hero-subheadline-empty` expects `...:subheadline`; `pass-custom-hero-complete` and `pass-template-hero-complete` pass. No edits to `verify-composition-coverage.js`, `section-contract.js`, `verification-gates.json`, or `content-extraction.md` (D9 honored).
4. All commands in the verification block exit 0 (evidence above).

Fixture review: `pass-custom-hero-no-label` → `pass-custom-hero-category-label` correctly switches the label field to `serviceCategory` (third `H1_LABEL_FIELDS` entry, confirmed live at section-contract.js:175) and adds `eyebrow`+`subheadline` so the hero satisfies the new required set. `fail-template-conditional-present-empty` gains populated `eyebrow`/`subheadline`, keeping the whitespace heading the sole violation. Purity fixtures gain `subheadline` so duplication stays the only violation.

No AREA.md files in the diff — the area-path existence check is vacuous.

## Verdict

ready

## Merge evidence

Rebased onto `origin/main` 33223fd34 (script-execution-gate) — clean, no conflicts. New head: 734a4ae5b.

Post-rebase checks (AKROGON_BASE=33223fd343b1b84dd0aaa1eee07ab6f09d121a3b):
- `bun run hooks:parity` → 36 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only)
- `test_changed` (`AKROGON_BASE` guard + parity + contracts) → pass
- `bun run hooks:selftest` → 1507 pass, 0 fail

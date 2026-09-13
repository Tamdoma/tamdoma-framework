# Report 2: fixture harnesses and wiring

Changed files and reasons:
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` — replaced the literal-props framing check with `validateFraming`: requires a well-formed `propsSource` (kind `canonical`, source `unit-spec-v1`, projection `service-area-framing`, non-empty kebab-case `variant`) else `CANONICAL_FRAMING_MISSING`; any literal `eyebrow|headline|subhead|cta` in `props` → `CANONICAL_FRAMING_LITERAL`; binding present but `unitSpecBlocks["service-area-framing"][variant]` absent or missing a non-empty `eyebrow|headline|subhead` → `CANONICAL_FRAMING_MISSING` naming the spec path. Links-empty check kept before framing so `links-empty-negative` still halts on its code. Added doc-text assertions for `CANONICAL_FRAMING_LITERAL`, `CTA_TERMINAL_MISSING`, `GEO_SURFACE_MULTIPLE`, `ORPHAN_SECTION`, `BACKGROUND_PARITY`; registered the two new fixtures.
- `kit/fixtures/canonical-section-coherence/positive-local-business.json` — literal `props` replaced with `propsSource` (`variant: "homepage"`) plus matching `unitSpecBlocks`.
- `kit/fixtures/canonical-section-coherence/links-empty-negative.json` — literal `props` replaced with valid `propsSource` + `unitSpecBlocks` so only `CANONICAL_LINKS_EMPTY` fires.
- `kit/fixtures/canonical-section-coherence/variant-unknown-negative.json` — literal `props` replaced with valid `propsSource` + `unitSpecBlocks` so only `CANONICAL_VARIANT_UNKNOWN` fires.
- `kit/fixtures/canonical-section-coherence/framing-literal-negative.json` — new: valid `propsSource` plus literal `props.eyebrow` → `CANONICAL_FRAMING_LITERAL`.
- `kit/fixtures/canonical-section-coherence/framing-unresolved-negative.json` — new: valid `propsSource` whose `homepage` variant is absent from `unitSpecBlocks` → `CANONICAL_FRAMING_MISSING`.
- `scripts/verify-composition-rules-fixtures.js` — new harness, same style as the sibling. Checks run in gate order, first halt wins: (a) CTA-terminal — highest-`order` section must be non-conditional with role `cta` via `shape` or `content_atoms[].role`; (b) geo surface — sections with role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}`, >1 → `GEO_SURFACE_MULTIPLE`; (c) orphan — every `writtenSections[slug]` id must appear as `content_mapping` (template `pages[]` slug) or `content_source` (custom page slug); (d) background parity — adjacent sections sharing `background` → `BACKGROUND_PARITY`. Asserts all four HALT codes exist in the validator doc.
- `kit/fixtures/composition-rules/` — new: `positive` (template + custom composition, cta-terminal, one geo surface, conditional written section mapped, alternating backgrounds), `cta-terminal-negative`, `conditional-cta-negative`, `geo-surface-multiple-negative`, `orphan-section-negative`, `background-parity-negative`.
- `package.json` — added `test:composition-rules` and appended `bun run test:composition-rules` to `framework:verify:core` after `test:canonical-section-coherence`.

Tests run:
- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` — FAIL before fixture updates (`positive-local-business` halted `CANONICAL_FRAMING_MISSING`, confirming the new check); PASS after.
- `node .claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` — PASS; each negative halts on its expected code.
- `bun run test:composition-rules` — PASS.
- `AKROGON_BASE=b23ddb3f47b001d2c06ac81f0d07d27f6e97c992` + `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` — PASS (36/36 parity tests; contracts: ok, pre-existing warnings only in test-audit-backlink-portfolio).

Known limitations:
- `ponytail.md` listed in the brief's read-first does not exist in the skill folder or repo; skipped (same finding as report-1).
- Custom-page `writtenSections` keys are derived from `page` by stripping slashes (root → `home`); the brief did not pin a slug convention.
- `conditional-cta-negative` exercises section-level `conditional: true`; atom-level `condition: "when_present"` on a `cta` role is not separately fixtured.
- `framing-missing-negative` unchanged per the brief (no-binding negative).

Unverified criteria: none — AC4 holds: every new rule has failing and passing fixtures, both fixture scripts pass, `test:composition-rules` runs and is wired into `framework:verify:core`, and the changed-test command passes.

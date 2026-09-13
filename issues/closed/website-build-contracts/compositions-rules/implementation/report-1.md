# Report 1: contract and subroutine docs

Changed files and reasons:
- `.claude/skills/design-create-compositions/kit/contracts.md` — added optional `propsSource` to both per-section field lists (composition-v1 full description; template list notes the family page-type variant); `props` description dropped the hydration sentence and now forbids literal `eyebrow`/`headline`/`subhead`/`cta` on `comp-section-service-area-grid`; template example order-3 section now shows the `propsSource` binding (component changed to `comp-section-service-area-grid` so the `service-area-framing` example is coherent); rule 13 extended to name `propsSource` a prop authority; appended rules 16–20 (propsSource shape + literal rejection, CTA-terminal, one geo surface, orphan written sections, background parity as error).
- `.claude/docs/canonical-data-sources.md` — added "Unit-spec Prop Projections" section registering `service-area-framing` (source `unit-spec-v1`, variant = unit-spec page-type key, output = `eyebrow`/`headline`/`subhead`/optional `cta` resolved from `canonical_section_props`).
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md` — removed `unit_specs_path` input row; Step 4.5 rewritten to emit the `propsSource` binding with no literal copy; added Step 4.6 stating ends-on-CTA and one-geo-surface rules; checklist gained binding/CTA/geo items.
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` — removed `unit_specs_path` input row; Step 6c rewritten to emit `propsSource` on CUSTOM `comp-section-service-area-grid` sections and reference the CTA-terminal and one-geo-surface rules; checklist updated.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — frontmatter and Input table gained required `content_path` and optional `unit_specs_path`; Gate 6 item 1 escalated to `HALT: BACKGROUND_PARITY: [page, section_ids]` (items 2–3 stay WARN); Gate 9 item 4 rewritten per D2 (`CANONICAL_FRAMING_MISSING`, `CANONICAL_FRAMING_LITERAL`, `unit_specs_path absent` detail, shape-only validation on other components, `UNKNOWN_CANONICAL_PROJECTION`); appended Gate 10 (Composition Structure: `CTA_TERMINAL_MISSING`, `GEO_SURFACE_MULTIPLE`) and Gate 11 (Orphan Section Coverage: `ORPHAN_SECTION`); report template gained Composition Structure and Orphan Section Coverage sections; checklist gained the new gate items.
- `.claude/skills/design-create-compositions/SKILL.md` — `unit_specs_path` descriptions (frontmatter + Input Specification) now say the finalize validator consumes it for `propsSource` resolution; validator subroutine row key inputs gained `content_path` and `unit_specs_path`.
- `.claude/skills/write-content/kit/templates.md` — hydration sentence replaced with `propsSource` binding + finalize-validator resolution.
- `.claude/skills/design-create-compositions/kit/quickref.md` — added one line under Section Ordering Principles: every composition ends on its CTA; one geo surface per page.

Tests run:
- `AKROGON_BASE=b23ddb3f47b001d2c06ac81f0d07d27f6e97c992 bun run hooks:parity && bun run contracts:verify` — PASS (36/36 parity tests; contracts: ok, pre-existing warnings only in test-audit-backlink-portfolio).
- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` — PASS (sanity check that Gate 9 doc edits did not break existing fixture assertions).
- `bun run sections:scan && bun run skills:scan` — COMPLIANT, 0 failures (sanity check on touched skill docs).

Known limitations:
- `ponytail.md` listed in the brief's read-first does not exist in the skill folder or repo; skipped.
- `section-shape-contract.md:53` still claims literal writer-owned framing props are legal — stale after D1, excluded per the brief (slot-and-hero-fields leaf).
- `dev-build-astro` does not resolve `propsSource` at build time; consumer-side resolution is a sibling leaf.
- Fixture JSON and scripts unchanged — brief-2 surface.
- Minor judgment call: the contracts.md template example's order-3 component was changed from `comp-county-city-directory` to `comp-section-service-area-grid` so the `service-area-framing` binding example is coherent; the brief only mandated replacing literal `props` with the `propsSource` binding.

Unverified criteria: none — AC1–AC3 are doc-surface criteria and all docs express them; the changed-test command passes.

# Freeze Map, Parity Notes, and Dispositions — polish-design-skills

Implementation artifact for `issues/open/polish-framework-quality/02-skills/08p-polish-design-skills/`. Worktree: `issues/worktrees/polish-design-skills`.

## Frozen-Token Map (per token, named out-of-leaf consumers)

| Token | Frozen surface in this leaf | Out-of-leaf consumer |
|---|---|---|
| `component-map-v1` | `design-create-components/kit/contracts.md` | `dev-build-astro/scripts/verify-astro-architecture.js` |
| `composition-v1`, `template-composition-v1` | `design-create-compositions/SKILL.md`, `kit/contracts.md` | `dev-build-astro/subroutines/phases/component-build.md` |
| `navigation-spec-v1` | `design-create-compositions/SKILL.md` | dev-build-astro blueprint nav flows |
| `handoff-v1` | design skill SKILL.md frontmatter/input specs | workflow handoff validation hooks |
| Halt codes `CANONICAL_VARIANT_UNKNOWN`, `SECTION_SHAPE_UNDECLARED`, `COMPONENT_SHAPE_UNDECLARED` | `design-create-compositions/subroutines/finalize/composition-validator.md` | `dev-build-astro/subroutines/phases/content-extraction.md`; `verify-canonical-section-coherence-fixtures.js` |
| `comp-section-client-gallery`, `comp-section-service-area-grid` | `design-create-components/libraries/canonical-sections/` | `verify-canonical-section-coherence-fixtures.js`; `.claude/shared/section-catalogs/` |
| `county-grouped-cities` | compositions validator + canonical sections | `verify-canonical-section-coherence-fixtures.js:118`; `.claude/docs/canonical-data-sources.md` |
| Gate numbers 1–9 | `composition-validator.md` | `dev-build-astro/subroutines/phases/media-asset-integration.md` (Gate 3 path-safety, cited by number) |
| `markdownFields` / `requiresImage` / `image` vs `images[]` | `design-create-components/kit/contracts.md` | `dev-build-astro/subroutines/phases/component-build.md`, `image-prop-wiring.md` |
| `consumes_shape` values | `kit/contracts.md` contract table | `_shared/schemas/section-shape-contract.ts` (leaf 05 owns); `.claude/hooks/scripts/scan-section-shape-alignment.ts` |
| Taxonomy category slugs (10) | `design-create-components/libraries/component-taxonomy.md` | component-map validation surfaces |
| Tailwind CDN pin `https://cdn.tailwindcss.com/3.4.17?plugins=typography` | `design-create-mockup/kit/pattern-mockup-template.html` | `dev-build-astro/libraries/tailwind-integration.md` (lockstep) |
| Verifier contract markers + table headers | `design-create-components/kit/contracts.md` | parsed positionally by `verify-local-business-coverage.ts` and `verify-ecommerce-coverage.ts` |
| `execution_log_entry` YAML | four design SKILL.md dispatch blocks | spawned-agent log emission; `_shared/common-boilerplate.md` |
| `canonical-data-sources.md` row format | asserted by `verify-canonical-section-coherence-fixtures.js:30,118` | `.claude/docs/canonical-data-sources.md` — **owned by leaf 14**; a red coherence run whose diff touches only that file is a leaf-14 externality |

## Baseline (captured before edits, all green)

- `bun run test:local-business-coverage` → `Local-business coverage verification passed: 2 positive components, 0 inert components.`
- `bun run test:markdown-field-coverage` → `Markdown field coverage verification passed: positive fixture passed and negative fixtures halted.`
- `bun run test:canonical-section-coherence` → `[PASS] canonical section coherence fixtures verified`
- Direct `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` → `E-commerce coverage verification passed: 12 positive components, 0 negative components.`
- `bun run skills:scan` → `compliant=67 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`

All five outputs byte-identical after every edit and at closeout; `framework:verify` green at closeout (`32/32 hooks`, all suites 0 failed).

## Parity Notes (changed files)

| File | Change | Instrument |
|---|---|---|
| `design-create-components/scripts/lib/coverage-verifier-helpers.ts` (new) | Byte-identical helper quartet (`readJson`, `splitMarkdownRow`, `uniqueInOrder`, `assertArrayEquals`) extracted; byte-diff of both copies confirmed identical before deletion | both coverage runners green; `hooks:typecheck` clean |
| `scripts/verify-local-business-coverage.ts` | Quartet deleted, lib import added; all string literals untouched | `test:local-business-coverage` green, output byte-identical |
| `scripts/verify-ecommerce-coverage.ts` | Quartet deleted, lib import added; all string literals untouched | direct bun run green, output byte-identical |
| `scripts/verify-markdown-field-coverage.ts` | Part I: merged duplicated split `path` import (no lib import — helper set disjoint) | `test:markdown-field-coverage` green |
| `design-create-mockup/kit/contracts.md` | Stale `SKILL.md:426-438` citation → live subroutine paths (`build/variant-builder.md`, `finalize/variant-assembler.md`) | `rg 'SKILL\.md:[0-9]'` clean; both mockup checklist markers untouched |
| `design-create-mockup/libraries/design-dna.md` | Dropped `**Version:** 2.1 / **Last Updated:** January 2026` header (grep confirmed no parser reads it) | `rg 'Version:\|Last Updated:'` clean in six roots |
| `design-create-mockup/subroutines/prep/variant-planner.md` | Stale `(1785 lines)` design-dna size claim → `(~1800 lines)` (file was already 1800 before the header drop) | prose-only; skills:scan green |
| `design-create-compositions/SKILL.md` | `Step 2.5` → `Step 2` (live check is Step 2 item 5, not Step 4.5 as planning guessed); three validation-gate lines disambiguated to "composition section" | coherence runner green; `navigation-spec-v1` untouched on same line |
| `design-create-design-system/SKILL.md`, `design-create-mockup/SKILL.md`, `design-create-components/SKILL.md` | `description` frontmatter rewritten from keyword-fragment soup to sentences (trigger vocabulary preserved); frontmatter otherwise byte-identical | skills:scan green (67 compliant) |
| `.claude/docs/reference-index.md` | New lib module added to the `design-create-components/` row's related column | required by anchor-capture rule for new indexed files |

## Deferred Findings (recorded, not implemented)

1. **Ecommerce gate wiring** — `verify-ecommerce-coverage.ts` remains unwired in `package.json`/`framework:verify`. Operator fork; default document-and-defer stands.
2. **Ajv replacement of `design-pick-from-pool/scripts/schema-validator.mjs`** — deferred Decision-9 proposal (runtime-behavioral: parser ownership, error-message surfaces).
3. **Module-system unification** (`.ts` bun / `.js` CJS / `.mjs` ESM) — noted-not-done; nothing in this leaf needs Decision-10 restructuring.
4. **Leaf-14 coupling** — the coherence verifier asserts `canonical-data-sources.md` row format; propagate into leaf 14's plan.

## Plan-vs-Live Divergences Found During Execution

- Planning's "duplicate `## Subroutine Execution Contract` heading" defect no longer exists: the live files carry exactly one `## Dispatch and Local Planning` plus one `## Subroutine Execution Contract`, the same two-section pointer shape as the fleet (e.g. `write-content/SKILL.md`), normalized by leaf 05's boilerplate pointerization. No edit; deduping would diverge from fleet shape.
- Planning's "the Step 2.5 check lives in Step 4.5" was itself imprecise: the `navigation.md` existence check lives in Step 2 item 5. Fixed to Step 2.
- Planning's "section means three things" collision is far tamer live (~10 mentions, mostly frozen names/JSON keys); three ambiguous validation-gate lines disambiguated, nothing else needed.

## Per-File Dispositions (112 non-fixture files)

Legend: **edited** = changed with parity note above; **conforms** = reviewed, no Part I/II defect; **frozen-contract** = contract/schema/data material, correct by freeze; **emission-adjacent** = deferred/no edit: emission-adjacent, byte-parity burden exceeds polish value.

### design-bootstrap-image-slots (20)

| File | Disposition |
|---|---|
| `SKILL.md` | conforms (description already sentence-form; dispatch block matches fleet shape) |
| `data/background-pattern-weights.json` | frozen-contract (deterministic generator input) |
| `data/page-kind-slot-rules.json` | frozen-contract |
| `data/parameter-axis-vocabulary.json` | frozen-contract |
| `data/prompt-components.json` | frozen-contract |
| `kit/helper-prompt-template.md` | emission-adjacent (emitted helper prompt) |
| `kit/quickref.md` | conforms |
| `libraries/build-image-model.mjs` | conforms (no named Part I defect; no-conversion: ESM `.mjs` style preserved per Decision 10) |
| `libraries/hash.mjs` | conforms (no-conversion justification as above) |
| `schemas/image-manifest.schema.json` | frozen-contract |
| `scripts/emit-helper-prompt.mjs` | conforms (no-conversion justification as above) |
| `scripts/emit-image-manifest.mjs` | conforms |
| `scripts/generate-background.mjs` | conforms |
| `scripts/generate-logo.mjs` | conforms |
| `scripts/generate-og-card-template.mjs` | conforms |
| `scripts/load-model.mjs` | conforms |
| `scripts/run-bootstrap.mjs` | conforms |
| `scripts/seed-page-folders.mjs` | conforms |
| `subroutines/targeted/regenerate-manifest-only.md` | conforms |
| `subroutines/targeted/regenerate-svg-only.md` | conforms |

### design-create-components (24)

| File | Disposition |
|---|---|
| `SKILL.md` | edited (description) |
| `kit/contracts.md` | frozen-contract body (verifier-parsed marker/table, dev-build-astro-cited sentences); surrounding prose reviewed, no defect |
| `kit/quickref.md` | conforms |
| `libraries/aesthetic-doctrine.md` | conforms |
| `libraries/canonical-sections/client-gallery.md` | frozen-contract (canonical component names) |
| `libraries/canonical-sections/service-area-grid.md` | frozen-contract |
| `libraries/component-taxonomy.md` | frozen-contract (taxonomy slugs) |
| `libraries/naming-convention.md` | conforms |
| `libraries/tailwind-rule.md` | frozen-contract (CDN-pin coupling with dev-build-astro) |
| `scripts/lib/coverage-verifier-helpers.ts` | edited (new — extraction target) |
| `scripts/verify-ecommerce-coverage.ts` | edited (lib import) |
| `scripts/verify-local-business-coverage.ts` | edited (lib import) |
| `scripts/verify-markdown-field-coverage.ts` | edited (import merge; no lib import — helper set disjoint) |
| `subroutines/analysis/gap-analysis.md` | conforms |
| `subroutines/analysis/section-extraction.md` | conforms |
| `subroutines/analysis/shape-merge.md` | conforms |
| `subroutines/batch/shape-extraction-batch.md` | conforms (its `Step 2.5` is an internally valid 2.1–2.6 sequence) |
| `subroutines/build/component-construction.md` | conforms |
| `subroutines/phases/whole-skill-default.md` | conforms |
| `subroutines/prep/compute-batch-assignments.md` | conforms |
| `subroutines/prep/content-shape-extraction.md` | conforms |
| `subroutines/targeted/apply-change.md` | conforms (shared-skeleton wrapper) |
| `subroutines/validation/markdown-field-coverage.md` | frozen-contract (halt-code prose) |
| `subroutines/validation/visual-validation.md` | conforms |

### design-create-compositions (10)

| File | Disposition |
|---|---|
| `SKILL.md` | edited (Step 2 fix; composition-section disambiguation) |
| `kit/contracts.md` | frozen-contract body; prose reviewed, no defect |
| `kit/quickref.md` | conforms |
| `scripts/verify-canonical-section-coherence-fixtures.js` | conforms (clean; node/CommonJS + shebang preserved untouched) |
| `subroutines/batch/composition-batch.md` | conforms |
| `subroutines/build/page-composition.md` | conforms |
| `subroutines/build/template-composition.md` | conforms |
| `subroutines/finalize/composition-validator.md` | frozen-contract (halt codes, Gate numbers 1–9, verifier-asserted strings) |
| `subroutines/prep/page-planner.md` | conforms |
| `subroutines/targeted/apply-change.md` | conforms |

### design-create-design-system (11)

| File | Disposition |
|---|---|
| `SKILL.md` | edited (description) |
| `kit/design-system-template.md` | emission-adjacent |
| `kit/pattern-brief-template.yaml` | emission-adjacent |
| `kit/pattern-tokens-template.yaml` | emission-adjacent |
| `kit/quickref.md` | conforms |
| `libraries/tailwind-colors.md` | conforms |
| `libraries/wcag-contrast.md` | conforms |
| `subroutines/finalize/brand-tokens.md` | conforms |
| `subroutines/targeted/apply-change.md` | conforms |
| `subroutines/tokens/color-system.md` | conforms |
| `subroutines/tokens/typography-scale.md` | conforms |

### design-create-mockup (25)

| File | Disposition |
|---|---|
| `SKILL.md` | edited (description) |
| `kit/contracts.md` | edited (stale-reference fix; verifier-adjacent checklists otherwise untouched) |
| `kit/orchestration.md` | conforms |
| `kit/pattern-mockup-template.html` | emission-adjacent (carries the frozen Tailwind CDN pin) |
| `kit/quickref.md` | conforms |
| `libraries/aesthetic-doctrine.md` | conforms |
| `libraries/animation-strategy.md` | frozen-contract prose (CDN Resilience Contract quoted by checklists); reviewed, no defect |
| `libraries/design-dna.md` | edited (version-header drop) |
| `libraries/gsap-patterns.md` | conforms |
| `libraries/motion-patterns.md` | conforms |
| `libraries/variant-html-template.md` | emission-adjacent (template prose becomes emitted bytes) |
| `subroutines/batch/variant-batch.md` | conforms |
| `subroutines/build/page-builder.md` | conforms |
| `subroutines/build/variant-builder.md` | conforms |
| `subroutines/finalize/page-assembler.md` | conforms |
| `subroutines/finalize/variant-assembler.md` | conforms |
| `subroutines/phases/whole-skill-homepage-variants.md` | conforms |
| `subroutines/phases/whole-skill-page-mockups.md` | conforms |
| `subroutines/prep/page-planner.md` | conforms |
| `subroutines/prep/variant-planner.md` | edited (stale line-count fix) |
| `subroutines/research/industry-trends.md` | conforms |
| `subroutines/targeted/apply-change.md` | conforms |
| `subroutines/validation/above-the-fold.md` | conforms |
| `subroutines/validation/mobile-first.md` | conforms |
| `subroutines/validation/visual-validation.md` | conforms |

### design-pick-from-pool (22)

| File | Disposition |
|---|---|
| `SKILL.md` | conforms (description already sentence-form) |
| `data/page-kind-layout-rules.json` | frozen-contract |
| `kit/pool-curation-quickref.md` | conforms |
| `kit/quickref.md` | conforms |
| `schemas/chosen-ds.schema.json` | frozen-contract |
| `schemas/component-manifest.schema.json` | frozen-contract |
| `schemas/layout-plan.schema.json` | frozen-contract |
| `schemas/pool-manifest-read.schema.json` | frozen-contract |
| `schemas/section-catalog.schema.json` | frozen-contract |
| `scripts/canonical-json.mjs` | conforms (no named Part I defect; no-conversion: `.mjs` ESM preserved per Decision 10) |
| `scripts/dry-run-pool-check.mjs` | conforms |
| `scripts/errors.mjs` | conforms |
| `scripts/generate-layout-plan.mjs` | conforms |
| `scripts/hash-helpers.mjs` | conforms |
| `scripts/pick-ds.mjs` | conforms |
| `scripts/read-pool.mjs` | conforms |
| `scripts/read-section-catalog.mjs` | conforms |
| `scripts/regenerate-layout-only.mjs` | conforms |
| `scripts/schema-validator.mjs` | conforms (logic untouched; Ajv replacement deferred as Decision-9 proposal) |
| `scripts/stable-sort.mjs` | conforms |
| `subroutines/discovery/dry-run-pool-check/SKILL.md` | conforms |
| `subroutines/targeted/regenerate-layout-only/SKILL.md` | conforms |

### Emission templates — considered and rejected (recorded once)

All kit emission templates (`pattern-mockup-template.html`, `design-system-template.md`, `pattern-brief-template.yaml`, `pattern-tokens-template.yaml`, `variant-html-template.md`, `helper-prompt-template.md`) are untouched: even comment or whitespace insertion becomes emitted deliverable bytes, so the Decision-12 byte-identical proof burden buys nothing for cosmetic gain.

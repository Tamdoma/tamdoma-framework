# Position

The implementation should treat the synthesized planning brief as the execution contract, because the lifecycle is already `I-draft` while `implementation/plan.md` still contains the original pending scaffold. The first implementation synthesis task is therefore to replace that scaffold with an execution-grade plan derived from `planning/plan.md`, not to reinterpret the planning decision from scratch.

Codex recommends a narrow, staged implementation that edits the existing contract and gate surfaces instead of adding a parallel enforcement layer. The current verifier already loads `required_fields` from `.claude/skills/_shared/schemas/section-shape-contract.ts`, normalizes top-level arrays as empty/non-empty values, and emits `SECTION_FIELD_EMPTY` through `validateRequiredSectionFields`; `related-links`, `cta`, `stats`, and `child-listing` should plug into that existing mechanism with top-level field names only. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

The canonical lane needs its own verifier work because `checkCanonicalDataset` returns truthy and its callers `continue` before required-field validation runs on both CUSTOM and TEMPLATE sections. The smallest correct fix is to extend that existing `checkCanonicalDataset` path so a consumed dataset must exist and parse to a non-empty array, then preserve the existing consumed-projection/orphan-dataset accounting. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

The source path should be added as a production canonical route projection named `related-page-routes`, following the existing route-projection doctrine: route inventories carry `{ id, slug, label, href, isFeatured? }`, unknown variants halt as `CANONICAL_VARIANT_UNKNOWN`, and empty resolved slices halt as `CANONICAL_DATASET_EMPTY`. `.claude/docs/canonical-data-sources.md`

The projection implementation should be specified in the dev-build procedure as demand-driven Step 2.6 generation, with mandatory per-consuming-page variants, exact normalized-href self-exclusion, and the planning plan's dropdown group -> mega-menu category -> footer column lookup order. This belongs in the existing single-writer canonical dataset pre-pass, not in writer content, because canonical `dataSource` entries are generated shared datasets and are not page-local writer-content keys. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`

The writer path should remain writer-shaped but route-free. `extract-unit-specs.md` already allows `internal_links[]` while halting structured IA-owned entity duplication as `CANONICAL_SOURCE_VIOLATION`, so related rail route lists should not be added to unit specs or writer prep. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`

Props blocking should be implemented inside the composition coverage verifier as a dataSource ownership rule, not as a blanket ban on `props`. `props` is explicitly used for approved literal decisions and for writer-owned framing on dataSource sections such as service-area-grid, so the implementation should block only dataSource-owned defining props, starting with `links` on canonical `related-links`, while preserving framing props such as `eyebrow`, `headline`, and `subhead`. `.claude/skills/design-create-compositions/kit/contracts.md`; `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`

# Recommended Direction

Use five implementation lanes, each with fixtures before or beside code/docs changes:

1. Shape contract lane: update `.claude/skills/_shared/schemas/section-shape-contract.ts` and `.claude/skills/_shared/schemas/section-shape-contract.md` so `related-links` requires top-level `links`; add `ctaText`/`ctaHref`, `stats`, and `items` only with fixture-proof that shape-conformant empty content can hit the intended `SECTION_FIELD_EMPTY` path. `.claude/skills/_shared/schemas/section-shape-contract.ts`
2. Writer-lane verifier lane: extend `section-required-fields` fixtures for related-links and each promoted audit role, relying on existing `validateRequiredSectionFields` rather than a role-specific checker. `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`
3. Canonical-lane verifier lane: extend `checkCanonicalDataset` with a non-empty-array dataset assertion and add a canonical-data-source fixture where the dataset file exists but is `[]`. Keep the message in the existing `dataSource projection ...` family unless the implementation synthesis explicitly chooses a more precise existing family string. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
4. Projection procedure lane: update `content-extraction.md` Step 2.6 and `canonical-data-sources.md` to register `related-page-routes`, its mandatory variant derivation, its navigation-container lookup order, self-exclusion, family-of-one `CANONICAL_DATASET_EMPTY`, and demand-driven generation. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/docs/canonical-data-sources.md`
5. Composition authority lane: add the dataSource-owned-defining-prop block to the verifier, document the rule in composition contracts, and fixture `props.links` on a canonical related-links section as a violation while preserving service-area-grid framing props. `.claude/skills/design-create-compositions/kit/contracts.md`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

The execution order should be contract and fixtures first, verifier/procedure changes second, docs last. That gives every promoted role an immediate pass/HALT proof and lets implementation overturn any cross-role promotion whose empty-HALT fixture cannot be constructed.

# Risks

The implementation brief is stale relative to lifecycle state: it still says planning approval is pending. Implementation synthesis must rewrite it before execution, or the implementer will have two conflicting authorities on disk.

The cross-role promotions are the highest blast-radius part. `related-links` is proven by the live contract and planning evidence; `cta`, `stats`, and `child-listing` must remain fixture-gated so the issue does not accidentally convert an audit hypothesis into a framework-wide breaking change. `.claude/skills/_shared/schemas/section-shape-contract.ts`

Dataset emptiness checking must parse only the consumed JSON dataset file and require a non-empty top-level array. A broader deep-shape validator would exceed this issue and collide with the planning non-goal around per-item field validation. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

The props-blocking rule can regress service-area-grid if it is expressed as `dataSource + props = violation`. The live composition contract explicitly permits writer-owned framing props on dataSource-bound service-area-grid sections, so the check must be role/field ownership based. `.claude/skills/design-create-compositions/kit/contracts.md`

The `related-page-routes` generation rule must be stated precisely in docs/procedure because current docs support route projections and variants but do not yet define full-route-slug variant identity or the dropdown/mega/footer priority order. `.claude/docs/canonical-data-sources.md`

# Simpler Alternative

A narrower implementation would fix only `related-links`: promote `links`, add the canonical dataset emptiness check, register `related-page-routes`, block `props.links` for canonical related-links, and defer `cta`/`stats`/`child-listing` to a follow-up audit issue.

That is safer for blast radius, but it does not satisfy the synthesized planning decision unless the operator severs the cross-role promotions before implementation approval. Codex therefore does not recommend it as the default plan.

# Checklist

- Rewrite `implementation/plan.md` during implementation synthesis so it no longer says planning approval is pending and so its execution trigger matches the current `I-draft` phase.
- Update `section-shape-contract.ts` and `section-shape-contract.md` with top-level required fields only: `related-links.links`, plus fixture-proven `cta.ctaText`/`cta.ctaHref`, `stats.stats`, and `child-listing.items`.
- Add section-required-field fixtures for populated pass, present-empty HALT, and conditional-absent pass for related-links; add pass/HALT pairs for every non-related-links promotion that survives proof.
- Add `related-links` to the Step 3.8 structured-role escalation list in `content-extraction.md`.
- Extend canonical `checkCanonicalDataset` so consumed dataset files must parse to a non-empty array.
- Add canonical-data-source fixture coverage for exists-but-empty dataset failure and preserve existing missing/orphan dataset behavior.
- Register `related-page-routes` in `canonical-data-sources.md` and Step 2.6 with mandatory per-page variants, self-exclusion, navigation-order preservation, `isFeatured` pass-through, family-of-one `CANONICAL_DATASET_EMPTY`, and non-resident `CANONICAL_VARIANT_UNKNOWN`.
- Keep `internal_links[]` untouched and keep writer unit specs free of related rail route lists.
- Add a verifier rule blocking dataSource-owned defining props in `props`, starting with canonical related-links `props.links`; fixture the violation and preserve service-area-grid framing props.
- Update `validation.md` and reference-index rows for the touched verifier/projection surfaces at merge time.
- Run the focused verification set from the planning brief: `bun run hooks:typecheck`, `node .claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`, `node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`, and the section-shape alignment test.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in three material ways that should be carried into synthesis.

First, the props-blocking rule should not wait for `dataSource` to be present on the section. My independent position framed the rule as a dataSource-section check, but Claude correctly points out that the writer lane also applies composition `props` before required-field validation, and Step 3c currently says approved composition props may satisfy required fields. A writer-lane `related-links` section with `props.links` would therefore pass the new `links` requirement while still bypassing the canonical route source. The implementation plan should use a role/field ownership rule: if the declared role is `related-links`, `props.links` is illegal whether the section is writer-bound or dataSource-bound; service-area-grid framing props remain legal because they are not the dataSource-owned defining prop. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/skills/design-create-compositions/kit/contracts.md`; `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

Second, Claude's proposed verifier placement is the better concrete shape. The existing `checkCanonicalDataset` function is the one shared canonical insertion point before both the custom and template branches `continue`, so dataset non-empty checking and `related-page-routes` explicit-variant checking should land there. The role-owned props check belongs immediately before that canonical continue in both loops so canonical sections cannot skip it, and writer-bound sections still get checked before normal content-source validation. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`

Third, Claude found a real verification wiring gap: `test:canonical-data-sources` exists in `package.json`, but `framework:verify` includes `test:section-required-fields` and omits the canonical data-source fixture runner. Because this issue adds canonical fixture coverage as a blocking proof surface, implementation synthesis should include the one-line aggregate wiring unless the operator explicitly keeps canonical fixtures out of `framework:verify`. `package.json`

I also accept Claude's sharper fixture guidance for the audit promotions. Empty-HALT fixtures should assert empty top-level arrays, not arrays of empty objects, because the required-field normalizer flattens arrays and stringifies objects as non-empty. That makes the `stats` promotion the likeliest audit verdict to overturn if a shape-conformant empty table cannot reach `SECTION_FIELD_EMPTY` before `SECTION_SHAPE_MISMATCH`; that is exactly the falsification gate working, not a reason to weaken the `related-links` fix. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/skills/_shared/schemas/section-shape-contract.ts`

Two points should stay bounded during synthesis.

The verifier should not grow a general data-shape validator while adding dataset emptiness. It should parse the consumed shared JSON dataset and require a non-empty top-level array, preserving the existing missing/orphan dataset behavior and the planning non-goal around per-item field validation. `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`; `.claude/docs/canonical-data-sources.md`

The variant-slug collision note is worth documenting, but it should remain a precise projection invariant rather than a broader routing abstraction. If implementation adds a collision HALT, it should be scoped to `related-page-routes` variant-stem derivation during Step 2.6 and covered by the projection fixtures; it should not introduce a new generic slug-disambiguation scheme. `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`; `.claude/docs/canonical-data-sources.md`

## Addendum Log

- 2026-07-01: Scaffold created during consult-issue seed import.
- 2026-07-01: Codex independent implementation position written from the implementation scaffold, synthesized planning brief, and grounded live verifier/contract surfaces, without reading the peer implementation file.
- 2026-07-01: Codex implementation rebuttal written against Claude's independent implementation position; accepted the role-owned props-blocking correction, canonical fixture aggregate wiring gap, and tighter fixture falsification guidance.

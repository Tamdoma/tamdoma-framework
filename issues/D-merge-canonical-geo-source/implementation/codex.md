# Position

Codex's independent implementation position is that the resolved planning contract is implementable, but the current implementation brief must be treated as stale input until synthesis rewrites it from `planning/plan.md`. The active execution plan still says "Pending planning synthesis" and even names `I-ready-canonical-geo-source` as the execution trigger, while the issue is correctly in `I-draft-canonical-geo-source`; that mismatch is the first implementation risk to remove before execution.

The implementation should still stay narrow. The framework already has the right ownership lanes: `design-create-compositions` owns composition contracts and `_vocabulary-manifest.json`; `dev-build-astro` owns data extraction and `verify-composition-coverage.js`; `write-content` owns unit-spec generation; Phase Contracts are verified by `contracts-verify.ts`; framework docs and the reference index keep agent-facing vocabulary aligned (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/validation.md`, `.claude/workflow/scripts/contracts-verify.ts`). The implementation should reuse those lanes instead of adding a parallel schema, registry, or new verification system.

The main technical stance: land one production canonical projection, `county-grouped-cities`, and prove extensibility with fixtures rather than implementing speculative production projections. That matches the seed failure, the planning decision, and the framework's "single outcome" skill posture: each skill should produce its own class of deliverable and rely on the next lane's contract rather than absorbing adjacent work (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

# Recommended Direction

Start by refreshing `implementation/plan.md` during synthesis so it mirrors the synthesized planning brief exactly: eight workstreams, one production projection, fixture-only second shape, Props-driven projection compatibility, writer-side structured-field refusal, and advisory-then-blocking Phase Contracts promotion. Do not execute directly from the current seeded implementation brief.

Then implement in this order:

1. Add the documentation contract first: `.claude/docs/canonical-data-sources.md`, plus `reference-index.md`, `framework-overview.md`, and `llm-context.md` entries. This gives every downstream skill the same term and same rule before the skill files start referencing it (`.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`).
2. Update `design-create-compositions` contracts with optional section-level `dataSource` and explicit mutual exclusion against `content_source` / `content_mapping`. Keep this additive; do not bump `composition-v1`.
3. Add Canonical Source Coherence as the next composition-validator gate, but specify the actual validation order carefully: validate `dataSource` coherence before accepting or writing a successful `_vocabulary-manifest.json` entry for that section. The gate should prove mutual exclusion, allowed projection, nav-spec node presence, non-empty source data, and Props compatibility. The manifest remains the single downstream vocabulary artifact.
4. Extend `_vocabulary-manifest.json` to carry canonical-source sections in the existing `sections` map, using clear fields such as `canonicalDataKey` plus `dataSource`. Do not add a second manifest or a separate projection registry.
5. Update `dev-build-astro/content-extraction.md` so derived canonical datasets run in the same sequential pre-pass lane as `navigation.json`, after nav-spec extraction/parity and before page-parallel extraction. Output only declared production projections under `src/data/shared/<projection>.json`; for this issue, that means `src/data/shared/county-grouped-cities.json`.
6. Extend `verify-composition-coverage.js` as the real blocking gate for build coverage. It should verify every `dataSource` section has its generated dataset, every declared generated canonical projection has at least one consuming section, and `navigation.json` remains excluded from the orphan projection rule. This aligns with deterministic verification expectations (`.claude/docs/validation.md`).
7. Add writer-side refusal in `write-content/prep/extract-unit-specs.md` before unit spec files are written. It should compare structured unit-spec fields against IA/navigation-derived entity sets and halt with `CANONICAL_SOURCE_VIOLATION` only for structured duplicate enumerations, never for editorial prose fields.
8. Add fixtures that prove: the production `county-grouped-cities` path, one fixture-only second shape, empty-source halt, Props mismatch halt, dataSource-with-missing-dataset failure, generated-declared-projection-without-consumer failure, and writer structured-enumeration refusal.
9. Treat Phase Contracts as an atomic bookend: add the four advisory rows first, run `contracts:verify`, implement the runtime owner, then promote those rows to blocking only after the three runtime pieces and the coverage script pass. The `skill-gate-script` / `skill-gate-script` pairing and evidence path are already valid according to the `CROSS_CHECK_MATRIX` (`.claude/workflow/scripts/contracts-verify.ts`).

# Risks

1. **Stale implementation brief.** The current brief is not execution-grade because it still contains "pending planning synthesis" placeholders and a mismatched execution trigger. Synthesis must rewrite it before implementation.
2. **Gate 8 could become prose-only.** `composition-validator.md` is a skill instruction surface, while `verify-composition-coverage.js` is an executable gate. The implementation must make every critical Gate 8 promise observable through fixtures or the build coverage script, otherwise the framework gets policy text without enforcement.
3. **Props compatibility may be under-specified.** The planning decision correctly rejects hand-authored `acceptedProjections`, but the implementation still needs a deterministic Props-check recipe. If the component library cannot expose Props in a machine-readable way for a fixture, the plan should require a fixture that proves the documented inspection path fails closed.
4. **Writer refusal false positives.** Refusing fields by words like "city" or "service" would break legitimate editorial instructions. The refusal must target structured enumeration shapes that duplicate canonical entity sets.
5. **Phase Contracts promotion timing.** Promoting rows before `dataSource` validation, derived-dataset generation, and writer refusal all exist would claim enforcement earlier than the runtime can honor. Advisory first, blocking last is the safer execution shape.

# Simpler Alternative

The smallest acceptable implementation is not "docs only" and not "coverage only." It is:

- one documented canonical source rule,
- one additive `dataSource` lane,
- one production projection (`county-grouped-cities`),
- one build-time derived dataset path,
- one coverage-script extension,
- one structured writer-refusal rule,
- fixtures proving a second projection shape without shipping that second projection as production behavior.

Anything smaller leaves at least one original failure path open: the writer can still be asked for canonical entities, the composition can still declare an impossible source, or the build can still emit an empty/unconsumed derived dataset without a hard failure.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized `planning/plan.md` before execution.
- [ ] Preserve issue scope: no header rendering changes, no new canonical section components, no schema-version bump, no new dependency.
- [ ] Add `.claude/docs/canonical-data-sources.md` with rule, current source, projection vocabulary, worked example, and migration note.
- [ ] Update `.claude/docs/reference-index.md`.
- [ ] Update `.claude/docs/framework-overview.md`.
- [ ] Update `.claude/docs/llm-context.md`.
- [ ] Add `dataSource` to `design-create-compositions/kit/contracts.md`.
- [ ] Update `design-create-compositions/SKILL.md` example to show `dataSource`.
- [ ] Add canonical-source validation to `composition-validator.md` without weakening Gates 1-7.
- [ ] Extend `_vocabulary-manifest.json` output for `dataSource` sections in the existing manifest.
- [ ] Keep `navigation-spec-v1` unchanged.
- [ ] Add derived canonical datasets to the `dev-build-astro` sequential pre-pass.
- [ ] Produce `src/data/shared/county-grouped-cities.json` only when declared by composition `dataSource`.
- [ ] Halt with `CANONICAL_DATASET_EMPTY` when a declared projection resolves empty.
- [ ] Extend `content-separation-patterns.md` with the projection data-file pattern.
- [ ] Extend `verify-composition-coverage.js` for dataSource-to-dataset coverage.
- [ ] Extend `verify-composition-coverage.js` for declared generated projection-to-consumer coverage.
- [ ] Exclude `navigation.json` and other base shared artifacts from canonical projection orphan checks.
- [ ] Update `verification-gates.json` description for the new canonical-source coverage rule.
- [ ] Add structured-field refusal to `write-content/subroutines/prep/extract-unit-specs.md`.
- [ ] Add the writer-side rule to `write-content/kit/contracts.md`.
- [ ] Add fixtures for production county-grouped projection, fixture-only second shape, empty source, Props mismatch, missing generated dataset, orphan declared projection, and writer enumeration refusal.
- [ ] Add advisory Phase Contracts rows to the four named blueprints as the first implementation workstream.
- [ ] Run `contracts:verify` after advisory rows.
- [ ] Promote the four rows to blocking only after runtime validation, derived datasets, writer refusal, and coverage-script fixtures pass.
- [ ] Run `contracts:verify` after blocking promotion.
- [ ] Run `framework:verify` or the repo's equivalent final verification.

## Rebuttal Addendum

Claude's implementation position is directionally right and materially improves my first pass in four places.

First, I accept the Phase Contracts bookend ordering. The implementation plan should make advisory rows the first step and blocking promotion the last step, with `contracts:verify` run at both points. The live verifier confirms `skill-gate-script` can only block at `skill-gate-script`, and its evidence predicate accepts skill-local `scripts/` evidence, so `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` is the correct promotion evidence when the runtime owner exists (`.claude/workflow/scripts/contracts-verify.ts`). This is sharper than my broader "atomic bookend" language.

Second, I accept Claude's Gate 4 correction. The implementation cannot merely add a new Gate 8; Gate 4 currently requires `content_source` / `content_mapping`, so it must be extended to allow exactly one data lane: writer-backed section mapping or canonical `dataSource`. Without that change, valid `dataSource` sections would fail structural validation before coherence validation even runs.

Third, I accept the phase-order correction for writer refusal. `write-content` prep runs before `composition-maps` in the local-business blueprint, and `extract-unit-specs.md` already requires `ia_path`; therefore the writer-side refusal must derive canonical entity sets from the IA deliverable, not from `_navigation-spec.json` (`.claude/docs/framework-overview.md`, `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`). That correction should be carried into synthesis because it prevents a hidden phase-order dependency.

Fourth, I accept the need to grep manifest consumers before deciding whether `_vocabulary-manifest.json` can stay at `version: 2`. The planning decision says to extend the existing manifest, not create a parallel registry; Claude's compatibility check is the right implementation hygiene before choosing "additive in place" versus a version bump (`.claude/docs/validation.md`).

Two parts of Claude's position need narrowing before synthesis.

First, Gate 8 should not be described as running after Gate 7 if Gate 7 writes the final manifest before canonical-source coherence is proven. The safe implementation shape is: extend Gate 4 for structural acceptance, run canonical-source coherence before successful output acceptance, then emit `_vocabulary-manifest.json` only from validated sections. It is fine if the document keeps the heading order as "Gate 7 manifest emission" and "Gate 8 coherence" for readability, but the implementation contract must forbid writing a successful manifest entry for an invalid `dataSource` section. The manifest is the single downstream vocabulary artifact; letting invalid canonical rows leak into it reintroduces the silent downstream failure class this issue is closing.

Second, Claude's "second-shape fixture" must remain explicitly fixture-only. If Step 8 requires a dispatcher that "accepts" `flat-link-list`, synthesis should say this is a test-only projection harness or contract fixture, not a production projector available to compositions. The planning brief resolved one production projection for this issue: `county-grouped-cities`. Shipping any second production projection without a concrete consuming section would contradict the scoped milestone and the framework's single-outcome posture for skill work (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).

One more caution: extracting a reusable Props parser into `_shared/` may be the right answer, but it should not be pre-committed in the implementation plan. The plan should require the smallest host-fit implementation that proves Props-driven compatibility. If a local existing parser or script surface can be reused, use it. If no reusable primitive exists, then create the narrow shared helper. That keeps the implementation aligned with the existing Props-as-source-of-truth contract while avoiding a new abstraction unless the codebase actually needs one (`.claude/skills/dev-build-astro/kit/contracts.md`).

So my rebuttal position is: adopt Claude's nine-step sequencing as the synthesis baseline, but amend it with three guardrails: successful manifest emission only after canonical-source coherence is proven; second-shape projection coverage remains fixture-only unless a real consuming section is named; and any shared Props parser is conditional on live-code fit, not assumed up front.

## Addendum Log

- Placeholder file created during issue ingestion from the seed report `issues/P-draft-canonical-geo-source.md`.
- 2026-05-22: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live target surfaces. Did not read `implementation/claude.md`.
- 2026-05-22: Codex implementation rebuttal written against Claude's independent implementation position only. Did not read or answer Claude's rebuttal addendum.

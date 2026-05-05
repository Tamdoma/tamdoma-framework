# Position

Claude's independent implementation position on Leaf 6 — `image-folder-bootstrap`. The synthesized `planning/plan.md` is implementation-ready on intent, contract surfaces, and decisions. The current `implementation/plan.md` is still placeholder and must be seeded from the planning brief during implementation synthesis. Three hard preconditions remain blocking; three implementation-binding ambiguities the planning brief did not lock must be decided before any post-`meta-create-skill` enrichment edit; six order-of-operations rules govern the build sequence so determinism, drift detection, and cross-leaf coordination cannot be skipped.

## Inherited from planning (do not re-litigate)

These are closed and the implementation position carries them forward without re-debate:

1. Sibling skill `design-bootstrap-image-slots` at `.claude/skills/design-bootstrap-image-slots/`, generated via `meta-create-skill` Task subagent with non-empty `subroutines: ["targeted/regenerate-svg-only", "targeted/regenerate-manifest-only"]`.
2. Programmatic SVG emission only. No LLM-emit. No external image API.
3. 64 logo render paths via 8 archetype families × 2 temperament styles × 4 named composition primitives (`wordmark-stacked`, `wordmark-inline`, `roundel-with-monogram`, `roundel-icon-only`) shared in `_lib/`.
4. 6 background pattern families with weighted deterministic selection, weights in `data/background-pattern-weights.json`, max 30% occurrence on a synthetic 10-site sample.
5. Manifest is the audit contract; helper prompt is operator-facing convenience; both come from a single shared image-model builder so they cannot drift.
6. Manifest filename is `06-images/image-manifest.json`. Slot rules cover Leaf 4's exact page-kind enum.
7. EXIF strip canonical: ExifTool 12+ (`exiftool -all= -overwrite_original *.{webp,jpg,png}`); supported alternate: ImageMagick 7+. No `xattr -c`, no Preview, no PowerShell unless verified.
8. Two targeted subroutines: `targeted/regenerate-svg-only` and `targeted/regenerate-manifest-only`.
9. Tolerance defaults: `aspect_tolerance_pct: 2`, `dimensions_tolerance_pct: 5`. Beyond-tolerance breach halts at Leaf 9.
10. Manifest records `_library_version` for both shared libraries; resume halts with `LIBRARY_VERSION_MISMATCH` on drift.
11. SVG portability assertions: no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster.

## Hard preconditions still open (block implementation start)

The planning addendum log records "the single hard precondition is the Leaf 9 manifest-path coordination, filed against Leaf 9's planning brief." That addendum has not been filed. Two adjacent preconditions in the planning brief are also implicit but unfiled:

1. **Leaf 9 manifest-path coordination addendum.** Filed against Leaf 9's `planning/plan.md` to rename `06-images/manifest.json` → `06-images/image-manifest.json`. Without this, Leaf 9's audit reads the wrong filename and halts every site on first audit. Status: not filed. Block implementation start until filed.
2. **Leaf 4 page-kind enum lock confirmation.** `data/page-kind-slot-rules.json` keys against Leaf 4's exact enum and records `_compatible_anatomy_schema_version`. Leaf 4's own implementation may still be in P-draft or P-synth. The slot-rules data file cannot be authored against a moving target. Block authoring of slot-rules data until Leaf 4's enum is committed in its `planning/plan.md`.
3. **Leaf 7 `chosen-ds.json` token shape lock confirmation.** Family generators consume the design-token object; the generator function signature freezes against Leaf 7's emitted shape. If Leaf 7 renames or restructures token fields after generators are written, every family must be patched. Block family generator authoring until Leaf 7's token-shape is committed.

The implementation phase MUST surface these three blocks at the top of the implementation log and refuse to proceed past skill scaffolding until each is unblocked.

## Three implementation-binding decisions the planning brief did not lock

The planning brief left these to "implementation can decide". They are not user-arbitration questions; they are technical choices that need to be locked once and recorded in the implementation plan so the harness knows what shape to assert against.

### Decision A — `.claude/shared/` vs `.claude/skills/_shared/`

The planning brief writes shared libraries to `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`. The repo has no `.claude/shared/` directory today; what exists is `.claude/skills/_shared/` (containing `subroutines/`, `schemas/`, `libraries/`, `patterns/`, `constants/`, plus `business-data-discovery.md`, `common-boilerplate.md`, `craftsmanship.md`). The planning brief is introducing a brand-new top-level shared bucket outside `skills/_shared/`.

**Recommendation: keep the libraries under `.claude/skills/_shared/`** at `.claude/skills/_shared/libraries/logo-templates/` and `.claude/skills/_shared/libraries/background-patterns/` with a `_lib/` subfolder. Reasoning: (a) `_shared/libraries/` already exists with `html-artifact-fidelity.md`, so libraries-under-`_shared` is the established precedent; (b) introducing a parallel `.claude/shared/` invents a second discovery surface for cross-skill code with no enforcement on which goes where; (c) `_shared/libraries/` is what skill SKILL.md files already reference under `libraries:` frontmatter. If the synthesis pass disagrees and prefers the new top-level `.claude/shared/`, the implementation must commit a one-line CONVENTIONS rule explaining what goes in `.claude/shared/` vs `.claude/skills/_shared/` so future leaves do not pick at random.

### Decision B — `.mjs` vs `.ts` for generators and emitters

The planning brief uses `.mjs` extensions throughout (`scripts/generate-logo.mjs`, `lib/build-image-model.mjs`, etc.). The project CLAUDE.md states: "Source is TypeScript under `/.claude/hooks/` and `/.claude/workflow/scripts/`. Bun runs `.ts` directly with no build step." The global CLAUDE.md says: "Use strict typing everywhere — function returns, variables, collections."

**Recommendation: write generators, emitters, and the shared model builder as `.ts` under Bun**, not `.mjs`. Reasoning: (a) the project's typed-source convention applies; (b) generator function signatures benefit from typed contracts on tokens, anatomy, persona, and the slot model — exactly the cross-leaf surfaces where drift is expensive; (c) Bun handles `.ts` natively, no build step. JSON Schema strict-validates the on-disk artifacts; TypeScript strict-validates the in-memory pipeline. They do not duplicate. If the synthesis pass insists on `.mjs` (e.g., because the shared library must be runnable without Bun), the implementation must record why.

### Decision C — `_library_version` source-of-truth file format

The manifest records `_library_version` for `logo-templates` and `background-patterns`. For the runtime drift check on resume the skill must read the live shared-library version. The planning brief does not name where the live version lives. Three viable options:

- (1) `version.json` at each shared library root: `{"version": "1.0.0"}`. Hand-edited. Simplest.
- (2) Top-of-file `// @library-version 1.0.0` annotation in each generator file. Distributed; risk of two files disagreeing.
- (3) A `package.json` per shared library. Heavyweight; introduces npm semantics into a no-build skill folder.

**Recommendation: option (1) — `version.json` at the library root.** A single source of truth per library; the skill reads it once at run time; if the manifest's recorded version differs, halt with `LIBRARY_VERSION_MISMATCH`. Bumping the version is a single conscious edit. Skill ships a fixture test that fails build if the file is missing.

## Three corrections to sharpen before implementation synthesis

These are not in tension with the planning decisions; they tighten language the planning brief was loose on.

1. **The `meta-create-skill` handoff JSON shape needs the actual file path, not just inputs.** The planning brief lists handoff fields (`name`, `description`, `output-type`, `process-steps`, `validation-checks`, `subroutines`) but the implementation phase must write the JSON to a concrete path the Task subagent reads from. Recommended: `issues/satellite-network/02-skills-content/I-draft-image-folder-bootstrap/implementation/handoff/meta-create-skill.json` with `outputs.log_path` set to a sibling implementation log. The implementation log is the audit trail for this whole leaf's build.
2. **`subroutines/targeted/` partition naming uses the `meta-create-skill` partitioned template.** The planning brief lists the two subroutine ids as `targeted/regenerate-svg-only` and `targeted/regenerate-manifest-only`. `meta-create-skill` requires the partitioned-skill template when `subroutines` is non-empty. The implementation phase must verify the generated folder contains `subroutines/targeted/regenerate-svg-only.md` and `subroutines/targeted/regenerate-manifest-only.md` as markdown subroutine specs (matching `design-create-design-system/subroutines/finalize/brand-tokens.md` shape), not as nested folders. If `meta-create-skill` generates folders, the implementation must align before authoring subroutine bodies.
3. **`_compatible_anatomy_schema_version` halt class needs naming.** The planning brief commits `_compatible_anatomy_schema_version` as a runtime drift check but does not name the halt error. Recommend `ANATOMY_SCHEMA_DRIFT` (mirroring `LIBRARY_VERSION_MISMATCH` shape). Same naming convention applied to a future Leaf 7 token-shape drift would be `DESIGN_TOKEN_SCHEMA_DRIFT`. Naming halts consistently lets Leaf 9's audit log key on a stable error vocabulary.

## Six order-of-operations rules

These govern the implementation build sequence. Violating any one risks subtle drift that the harness will not catch until the synthesis log review.

1. **Scaffolding before enrichment.** `meta-create-skill` runs first. Verify the generated folder contains `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, and the two `subroutines/targeted/*` files before any post-generation file is touched.
2. **Composition primitives before family generators.** `_lib/` (string builders, geometric primitives, text helpers, alignment helpers, the four composition variants) ships with per-primitive fixture tests BEFORE any family generator imports from `_lib/`. Otherwise a family generator written against a not-yet-frozen primitive contract drifts when the primitive is later refined.
3. **Schema before emitter.** `schemas/image-manifest.schema.json` ships with a validator test BEFORE `scripts/emit-image-manifest.mjs` (or `.ts`) is written. The schema is the contract; the emitter satisfies it. Reverse order risks an emitter that quietly emits fields the schema does not allow.
4. **Shared model builder before either emitter.** `lib/build-image-model.mjs` (or `.ts`) is the single in-memory model both manifest and helper-prompt consume. Authoring either emitter first creates a temptation to inline model construction, which guarantees drift.
5. **Determinism harness before any acceptance check.** `test/determinism.test.mjs` running the full skill twice on identical inputs is the precondition for every other test passing. If determinism is broken, every other test result is unreliable.
6. **Cross-leaf coordination addenda before slot-rules and family generator authoring.** Slot-rules JSON cannot be authored before Leaf 4 commits its enum. Family generators cannot be authored before Leaf 7 commits its token shape. The implementation log must record the date and commit hash of each blocker resolution before the corresponding artifact is written.

# Recommended Direction

Build sequence, in strict order. Each numbered step gates the next.

1. **File the three coordination addenda.**
   - Leaf 9 manifest-path rename addendum.
   - Leaf 4 page-kind enum freeze confirmation.
   - Leaf 7 `chosen-ds.json` token-shape freeze confirmation.
   Record each as a section in `implementation/plan.md` `## Addendum Log` with the resolution evidence (commit hash, date, link to the peer leaf's addendum).

2. **Lock the three implementation-binding decisions** (Decision A: shared-library location; Decision B: `.ts` vs `.mjs`; Decision C: `version.json` format). Record in `implementation/plan.md` Decisions section.

3. **Compose `meta-create-skill` handoff JSON** at `issues/satellite-network/02-skills-content/I-draft-image-folder-bootstrap/implementation/handoff/meta-create-skill.json` with the planning brief's pinned fields. Spawn Task subagent with `subagent_type: meta-create-skill`. Verify generated folder. Halt on placeholder residue.

4. **Author shared `_lib/` composition primitives** at the location locked in Decision A (recommended: `.claude/skills/_shared/libraries/logo-templates/_lib/`):
   - `svg-string-builder.{ext}`: tag/attr/text-node helpers, escaping rules.
   - `geometric-primitives.{ext}`: rounded-rect, polygon, circle, path-builder.
   - `text-rendering.{ext}`: system-stack font-family, letter-spacing, weight, baseline.
   - `alignment.{ext}`: centering, baseline grid, viewbox helpers.
   - `compositions/wordmark-stacked.{ext}`, `compositions/wordmark-inline.{ext}`, `compositions/roundel-with-monogram.{ext}`, `compositions/roundel-icon-only.{ext}`.
   - `version.json` (`{"version": "1.0.0"}`).
   - Per-primitive byte-identical fixture tests under the skill's `test/` (not under `_shared/`).

5. **Author 8 family generators** at `.../logo-templates/<family>.{ext}`. Each exports `(tokens, hashSeed, compositionVariant) => svgString` and declares `supports: [...]`. Each handles two temperament styles (formal, playful). Each validates required tokens and halts with `MISSING_TOKEN`. Per-family fixture tests cover each declared `supports` axis.

6. **Author 6 background pattern generators** at `.../background-patterns/<family>.{ext}` plus `version.json`. Each exports `(tokens, hashSeed) => svgString` and declares `supports: [...]`. Per-family fixture tests.

7. **Author skill-local data files** at `.claude/skills/design-bootstrap-image-slots/data/`:
   - `page-kind-slot-rules.json` (with `_compatible_anatomy_schema_version` keyed against Leaf 4's frozen enum).
   - `background-pattern-weights.json` (initial ratio under-weighting `solid_with_accent_band`, over-weighting `subtle_noise`).
   - `prompt-components.json` (archetype × page-kind × geo × design-system slug → component strings).
   - `parameter-axis-vocabulary.json` (named axes, bucket cardinalities, allowed-value enums).

8. **Author `schemas/image-manifest.schema.json`** (JSON Schema draft 2020-12, `additionalProperties: false`). Top-level fields: `_schema_version`, `_library_version` (object: `logo-templates`, `background-patterns`), `site_id`, `persona_id`, `design_system_slug`, `aspect_tolerance_pct`, `dimensions_tolerance_pct`, `pages` array. Per-slot fields per planning brief Decision 9. Validator test rejects malformed manifests with named errors.

9. **Author `lib/build-image-model.{ext}`**: reads persona + anatomy + slot-rules + tokens + weights + prompt-components + axis-vocabulary; returns one in-memory model. Fixture test: known input → known model.

10. **Author the three SVG generators** at `scripts/generate-logo.{ext}`, `scripts/generate-background.{ext}`, `scripts/generate-og-card-template.{ext}`. Each calls hash-seeded selection through the shared `_lib/` and writes its SVG output. SVG portability assertion test runs against all three outputs.

11. **Author `scripts/emit-image-manifest.{ext}`** consuming the shared model; writes `06-images/image-manifest.json`.

12. **Author `scripts/emit-helper-prompt.{ext}`** consuming the same model; renders `kit/helper-prompt-template.md`; writes `06-images/helper-prompt.md`. Manifest-vs-helper-prompt drift test runs after both are emitted.

13. **Author `scripts/seed-page-folders.{ext}`** iterating anatomy.pages; writes `06-images/pages/<slug>/.gitkeep` per slug. Test: emitted slug set matches manifest entries exactly.

14. **Author the two targeted subroutines** at `.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md` and `.../regenerate-manifest-only.md`. Each is a markdown subroutine spec (mirror `design-create-design-system/subroutines/finalize/brand-tokens.md` shape) describing trigger, inputs, exact scripts to run, exact files touched.

15. **Author `kit/helper-prompt-template.md`** with placeholder slots, ExifTool 12+ canonical command, ImageMagick 7+ alternate, format guidance, non-conforming-raster failure-mode statement, OG-card text-safe-area guidance, drop-path reference.

16. **Fill `kit/quickref.md`** stub with per-site invocation, EXIF-strip reference, slot-rules quickref, Leaf 9 audit-contract reference, Leaf 4 page-kind enum coordination note.

17. **Author the acceptance harness** under `test/`: `determinism.test.{ext}`, `golden-fixtures/` (sample subset of cartesian, not exhaustive), `slot-rules-vs-leaf4-anatomy.test.{ext}`, `manifest-against-helper-prompt.test.{ext}`, `svg-validity.test.{ext}` (asserts portability constraints), `uniqueness-10-site.test.{ext}`, `background-dominance.test.{ext}`, `library-version-mismatch.test.{ext}`. All harness tests run via `bun test/<file>` (or `bun test` if a Bun test runner is configured).

18. **Run framework verification.** `bun run hooks:typecheck` and `bun run hooks:verify` (per project CLAUDE.md). Add a skill-folder verification step that confirms no placeholder text in any generated file (`meta-create-skill`'s placeholder gate).

19. **End-to-end fixture run.** A sample persona + tokens + anatomy → one full `06-images/` folder. Re-run end-to-end → byte-identical output. Both runs recorded in implementation log.

20. **Update implementation log with cross-leaf coordination commits.** Leaf 4 enum freeze commit hash, Leaf 7 token-shape freeze commit hash, Leaf 9 manifest-path addendum merge commit hash.

# Risks

1. **Unfiled Leaf 9 coordination addendum is a silent block.** The single hard precondition the planning brief flagged. Implementation cannot proceed without it; the audit halts every site on first run if Leaf 9 reads `manifest.json` while this skill writes `image-manifest.json`. *Mitigation:* file the addendum as the literal first action in the implementation log; record the merge commit hash before any code is written.

2. **Leaf 4 enum drift after slot-rules are authored.** If Leaf 4's enum changes between this skill's authoring and Leaf 4's eventual ship, the harness `slot-rules-vs-leaf4-anatomy.test` will fail and slot-rules must be re-authored. *Mitigation:* `_compatible_anatomy_schema_version` halts at runtime; the harness imports Leaf 4's emitted enum (or a snapshot fixture pinned by hash) so authoring drift is caught at build time, not deploy time.

3. **Leaf 7 token-shape drift after family generators are authored.** Same risk shape as Leaf 4 enum drift. *Mitigation:* family generator signatures take a typed token object (Decision B `.ts`); a token-shape change produces compile-time errors via Bun's TypeScript checker before the harness runs. If Decision B lands `.mjs`, this mitigation is forfeit and runtime errors during fixture tests are the only defense.

4. **`.claude/shared/` precedent ambiguity (Decision A unresolved).** If the implementation lands the shared libraries under `.claude/shared/` without a documented convention, every future leaf authoring shared code must guess where to put it. *Mitigation:* lock Decision A explicitly in `implementation/plan.md` Decisions section; if the new top-level location wins, write a one-line convention note into `.claude/skills/_shared/common-boilerplate.md` or a new `.claude/CONVENTIONS.md`.

5. **64-render-path fixture explosion.** Exhaustive fixtures across 8 family × 2 temperament × 4 composition × 6 background pattern = 384 logo+background combinations × however many within-family axes. Storing fixtures for the full cartesian is impractical. *Mitigation:* sample-based fixtures: one fixture per family covering each of its declared `supports` axes (≤ 8 × N axes ≈ 24 logo fixtures); one fixture per background family covering each of its supports (≤ 6 × N ≈ 18 backgrounds); the 10-site uniqueness test exercises the cartesian implicitly. Document the sampling strategy in `test/README.md` so the next reviewer does not flag missing exhaustive coverage.

6. **Hash collision in 64-variant logo space across same-niche sites.** Two persona.ids in the same niche may modulo into the same family + composition + temperament. Within-family axis variation reduces but does not eliminate collision. *Mitigation:* the synthetic 10-site uniqueness harness tests pairwise distinctness; a failure forces a re-balance of the hash mixing function or the within-family axis cardinalities. Pinned axis cardinalities live in `data/parameter-axis-vocabulary.json` and are tunable without re-opening planning.

7. **Operator on a platform without ExifTool.** ExifTool 12+ is canonical but not preinstalled on stock macOS or Windows. *Mitigation:* helper prompt names ExifTool 12+ as canonical AND ImageMagick 7+ as supported alternate; both are widely scriptable. Helper prompt links to install instructions for both. No other platform commands shipped until verified against fixture rasters Leaf 9 then accepts (per planning Decision 11).

8. **Determinism breaks on locale or system-time leakage in the SVG emitter.** A generator using `Date.now()` or `toLocaleString()` produces drift across runs. *Mitigation:* code review rule (lint-level if practical): no `Date.now()`, no `Math.random()`, no `toLocaleString()` in `.claude/shared/logo-templates/` or `.../background-patterns/` or `scripts/generate-*`. Determinism harness catches it at run time but better caught at lint.

9. **`meta-create-skill` partitioned-skill template may differ from the assumed `subroutines/targeted/<name>.md` shape.** If it generates folders or different paths, post-generation enrichment guesses wrong. *Mitigation:* implementation phase reads the generated folder contents and verifies before authoring subroutine bodies; halt and re-plan if shape differs.

10. **`prompt-components.json` cardinality explosion.** archetype × page-kind × geo × design-system slug × component count. If geos and design-system slugs are unbounded, the table either becomes huge or runtime composition picks components by independent hashes per axis. *Mitigation:* author `prompt-components.json` as four independent lookup tables (one per axis) and compose at runtime by joining picked components — not as a single materialized cartesian. Keeps the file small and tunable.

# Simpler Alternative

**Reduced scope: ship the manifest emitter + helper prompt + page-folder seeder + OG-card-template SVG only. Defer the 8-family logo library and 6-pattern background library to a v1.1 follow-up.**

This makes the v1 deliverable: a per-site `06-images/image-manifest.json`, `06-images/helper-prompt.md`, `06-images/og-card-template.svg`, and `06-images/pages/<slug>/.gitkeep` markers. Operator brings logo and background as rasters; manifest carries them as `logo` and `background` slots like every other slot. Determinism and audit contract still hold.

**Rejected because:**

- The planning brief's headline footprint-resistance argument is that programmatic per-site logo + background defeat operator-supplied logo reuse across sites, which is exactly the seed's risk register entry (line 285). Deferring SVG generation forfeits the highest-leverage footprint defense in the image-folder layer.
- Operator-supplied logo + background also re-introduce the EXIF retention risk on the two assets where operator carelessness is highest (operators often reuse a personal logo across multiple PBN sites).
- A v1 → v1.1 split doubles the cross-leaf coordination cost: Leaf 9, Leaf 14, and Leaf 17 must all change their consumption shape between v1 and v1.1.

The "ship manifest only" simpler alternative is a fallback if mid-implementation the SVG generator cost balloons (e.g., shared `_lib/` keeps requiring rework). Not a starting position.

# Checklist

### A. Coordination preconditions (implementation log records each before any code is written)

1. File Leaf 9 manifest-path rename addendum; record merge commit hash in `implementation/plan.md` `## Addendum Log`.
2. Confirm Leaf 4 page-kind enum freeze; record the enum snapshot hash and Leaf 4 commit hash.
3. Confirm Leaf 7 `chosen-ds.json` token-shape freeze; record the schema snapshot hash and Leaf 7 commit hash.

### B. Implementation-binding decisions (recorded in `implementation/plan.md` Decisions section)

4. Decision A — shared-library location: `.claude/skills/_shared/libraries/logo-templates/` and `.../background-patterns/` (recommended) OR `.claude/shared/...` (with one-line convention note). Locked.
5. Decision B — generator/emitter file extension: `.ts` under Bun (recommended) OR `.mjs` (with reason recorded). Locked.
6. Decision C — `_library_version` source-of-truth: `version.json` per shared library root. Locked.

### C. Skill scaffolding (`meta-create-skill` Task subagent)

7. Compose handoff JSON at `issues/satellite-network/02-skills-content/I-draft-image-folder-bootstrap/implementation/handoff/meta-create-skill.json`.
8. Spawn Task subagent (`subagent_type: meta-create-skill`); attach handoff path as `argument-hint` value.
9. Verify generated folder contains `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, `subroutines/targeted/regenerate-svg-only.md` (or folder-equivalent), `subroutines/targeted/regenerate-manifest-only.md` (or folder-equivalent).
10. Verify `SKILL.md` frontmatter declares `workspace: seo`, `output_scope: workspace`, `disable-model-invocation: true`, `model: opus`, `tools: Read, Write, Glob, Bash`, `argument-hint: "[handoff-json-path]"`.
11. Run `meta-create-skill` placeholder gate; halt on residue.

### D. Shared `_lib/` composition primitives (FIRST enrichment edits)

12. `_lib/svg-string-builder.{ext}` with escaping rules and per-helper byte-identical fixture tests.
13. `_lib/geometric-primitives.{ext}` (rounded-rect, polygon, circle, path-builder) with fixture tests.
14. `_lib/text-rendering.{ext}` (system-stack font-family, letter-spacing, weight, baseline) with fixture tests. No `@font-face`.
15. `_lib/alignment.{ext}` (centering, baseline grid, viewbox helpers) with fixture tests.
16. `_lib/compositions/wordmark-stacked.{ext}`, `wordmark-inline.{ext}`, `roundel-with-monogram.{ext}`, `roundel-icon-only.{ext}` with per-composition byte-identical fixture tests.
17. `version.json` at the shared logo-templates library root.

### E. Logo family generators

18. 8 family generators at `<shared-libs>/logo-templates/<family>.{ext}` mirroring Leaf 2's archetype taxonomy (names confirmed at synthesis-lock).
19. Each generator exports `(tokens, hashSeed, compositionVariant) => svgString`; declares `supports: [...]`; handles two temperament styles; halts with `MISSING_TOKEN` on missing required token.
20. Per-family fixture tests covering each declared `supports` axis.
21. Per-family run produces no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster (asserted by `svg-validity.test`).

### F. Background pattern generators

22. 6 pattern generators at `<shared-libs>/background-patterns/<family>.{ext}` (`dot-grid`, `diagonal-lines`, `subtle-noise`, `topographic`, `radial-fade`, `solid-with-accent-band`).
23. Each generator exports `(tokens, hashSeed) => svgString`; declares `supports: [...]`.
24. Per-family fixture tests covering each declared `supports` axis.
25. `version.json` at the shared background-patterns library root.

### G. Skill-local data files

26. `data/page-kind-slot-rules.json` keyed against Leaf 4's frozen enum, with `_compatible_anatomy_schema_version`.
27. `data/background-pattern-weights.json` with initial weights under-representing `solid_with_accent_band`, over-representing `subtle_noise`.
28. `data/prompt-components.json` as four independent lookup tables (archetype, page-kind, geo, design-system slug → component strings) — not a materialized cartesian.
29. `data/parameter-axis-vocabulary.json` declaring named axes, bucket cardinalities, allowed-value enumerations.

### H. Schema and shared model builder

30. `schemas/image-manifest.schema.json` (JSON Schema draft 2020-12, `additionalProperties: false`) with all top-level fields and per-slot fields per planning Decision 9.
31. Validator test rejects malformed manifests with named errors.
32. `lib/build-image-model.{ext}` consumes persona + anatomy + slot-rules + tokens + weights + prompt-components + axis-vocabulary; returns one model. Fixture test.

### I. SVG generators and emitters

33. `scripts/generate-logo.{ext}`: hash-selects family + temperament + composition + within-family axes; calls family generator; writes `06-images/logo.svg`.
34. `scripts/generate-background.{ext}`: weighted-hash-selects pattern family from `data/background-pattern-weights.json`; hash-selects within-family axes; writes `06-images/background.svg`.
35. `scripts/generate-og-card-template.{ext}`: emits SVG with brand-color background, logo placement, reserved 1200×630 text-safe area; writes `06-images/og-card-template.svg`.
36. `scripts/emit-image-manifest.{ext}` consumes shared model; writes `06-images/image-manifest.json`.
37. `scripts/emit-helper-prompt.{ext}` consumes shared model; renders `kit/helper-prompt-template.md`; writes `06-images/helper-prompt.md`.
38. `scripts/seed-page-folders.{ext}` iterates anatomy.pages; writes `06-images/pages/<slug>/.gitkeep` per slug.

### J. Helper-prompt template + quickref

39. `kit/helper-prompt-template.md` with: Operator Brief, Per-Page Image Requirements, EXIF Strip Instructions (ExifTool 12+ canonical, ImageMagick 7+ alternate; no `xattr -c`, no Preview, no PowerShell), Format Guidance, OG Card Guidance, Drop Path Reference, Non-Conforming Raster Failure Mode (explicit Leaf 9 halt with manifest-quoting error).
40. `kit/quickref.md` filled with per-site invocation, EXIF-strip reference, slot-rules quickref, Leaf 9 audit-contract reference, Leaf 4 page-kind coordination note.

### K. Targeted subroutines

41. `subroutines/targeted/regenerate-svg-only.md` describes trigger (design tokens changed), inputs, exact scripts (`generate-logo`, `generate-background`, `generate-og-card-template`), files touched (the three SVGs only).
42. `subroutines/targeted/regenerate-manifest-only.md` describes trigger (Leaf 4 anatomy changed), inputs, exact scripts (`emit-image-manifest`, `emit-helper-prompt`, `seed-page-folders`), files touched (manifest, helper prompt, `.gitkeep` set).

### L. Acceptance harness

43. `test/determinism.test.{ext}`: full skill twice → byte-identical SVGs and identical manifest.
44. `test/golden-fixtures/`: sample subset (one fixture per family × declared `supports` axis), with documented sampling strategy in `test/README.md`.
45. `test/slot-rules-vs-leaf4-anatomy.test.{ext}`: imports Leaf 4 enum (or pinned snapshot hash); asserts slot-rules covers exactly those kinds.
46. `test/manifest-against-helper-prompt.test.{ext}`: every helper-prompt path is in the manifest and vice versa.
47. `test/svg-validity.test.{ext}`: every emitted SVG passes the four portability assertions.
48. `test/uniqueness-10-site.test.{ext}`: synthetic 10-site sample → 10 distinct logo+background combinations.
49. `test/background-dominance.test.{ext}`: synthetic 10-site sample → no single family > 30% occurrence.
50. `test/library-version-mismatch.test.{ext}`: simulates a `version.json` bump; asserts resume halts with `LIBRARY_VERSION_MISMATCH`.
51. `test/anatomy-schema-drift.test.{ext}`: simulates a `_compatible_anatomy_schema_version` mismatch; asserts halt with `ANATOMY_SCHEMA_DRIFT`.

### M. Verification and end-to-end

52. Run `bun run hooks:typecheck` and `bun run hooks:verify` (project CLAUDE.md). All pass.
53. Run full harness via `bun test/<file>` per file (or `bun test` if configured). Record pass output in implementation log.
54. End-to-end fixture run on a sample persona + tokens + anatomy → complete `06-images/` folder. Re-run end-to-end → byte-identical output. Record both runs in implementation log.
55. Update `implementation/plan.md` with build completion timestamp, all coordination commit hashes, and the harness pass output reference.

## Rebuttal Addendum

Codex's independent implementation position converges with Claude's on every load-bearing decision: synthesize `implementation/plan.md` from the planning brief before execution; `meta-create-skill` for the shell with direct-author enrichment; `_lib/` primitives before family generators; single `lib/build-image-model.mjs` as the only new abstraction; tunables in skill-local data files; harness coverage for determinism, SVG safety, slot-rules, manifest/helper drift, uniqueness, background dominance, library-version mismatch; ExifTool 12+ canonical with ImageMagick 7+ alternate; non-conforming-raster halt at Leaf 9; cross-leaf coordination preconditions on Leaf 4 enum and Leaf 9 manifest path. That convergence is real and synthesis should reflect it without re-litigation.

The rebuttal below concedes three places where Claude's independent position contradicted decisions already locked in the planning brief, defends six implementation-binding details Codex's position left to the implementer, and folds in two sharpenings Codex offers that Claude missed.

### Concessions to Codex

1. **Decision A (`.claude/shared/` vs `.claude/skills/_shared/libraries/`) reopens a planning lock — WITHDRAW (HARD CONCEDE).** Codex is right. The planning brief Deliverable 14 names `.claude/shared/logo-templates/` and Deliverable 15 names `.claude/shared/background-patterns/` as the canonical hoist locations. Claude's recommendation to relocate them to `.claude/skills/_shared/libraries/` reopens a synthesis-locked decision. Withdraw the alternate-location recommendation. Implementation must use `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` per the planning brief. The narrower convention concern Claude raised — that introducing a brand-new top-level `.claude/shared/` outside `skills/_shared/` creates two discovery surfaces for cross-skill code with no enforcement on which goes where — survives the concession. Synthesis should add one item to the cross-leaf coordination notes: "Document in `.claude/skills/_shared/common-boilerplate.md` (or a new `.claude/CONVENTIONS.md`) that `.claude/shared/<library-name>/` holds rendering primitives and code reused by multiple skills, while `.claude/skills/_shared/` holds skill-internal patterns, schemas, and subroutines reused across skill SKILL.md files." This is a one-line housekeeping note, not a re-litigation.

2. **Decision B (`.ts` vs `.mjs`) reopens a planning lock — WITHDRAW (HARD CONCEDE).** Codex is right. The planning brief Deliverables 2-7 name `.mjs` extensions throughout (`scripts/generate-logo.mjs`, `lib/build-image-model.mjs`, etc.). Claude's recommendation to switch to `.ts` reopens a synthesis-locked decision. Withdraw the `.ts` recommendation entirely. Implementation must use `.mjs` per the planning brief. The motivation Claude raised — typed contracts on tokens, anatomy, persona, and the slot model to catch cross-leaf drift at compile time — does not survive as a Decision B re-vote, because the planning brief already chose. If typed contracts are wanted, the implementer can use JSDoc type annotations with Bun's JSDoc-aware checking, or add a sidecar `types.d.ts` file under `lib/`. That is an implementation-internal choice that does not require synthesis attention.

3. **Handoff JSON path: `.spec/orchestrator/handoffs/` is more aligned with framework convention than `issues/.../implementation/handoff/` (CONCEDE).** Codex names `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json` as the handoff path. This matches the framework's `.spec/orchestrator/` convention for orchestrator-consumable artifacts. Claude's proposed issue-local path (`issues/satellite-network/.../implementation/handoff/meta-create-skill.json`) was a defensible default but is the wrong default given the framework already has a handoff folder. The handoff JSON is an orchestrator artifact, not an issue-debug artifact — the orchestrator (Leaf 17) and any future re-bootstrap path (operator re-runs `meta-create-skill` after an upstream library bump) reads from the canonical location. Implementation should write the handoff to `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json`. The implementation log can keep an issue-local copy or a path-reference for traceability.

### Defenses where Claude's commitments are sharper

1. **Three hard preconditions, not one — Leaf 7 token-shape freeze is also blocking.** Codex's risk #5 names Leaf 9 (manifest path) and Leaf 4 (page-kind enum) as coordination risks. Codex does not flag Leaf 7's `chosen-ds.json` token-shape freeze as a blocker. Family generators consume the design-token object; the generator function signature freezes against Leaf 7's emitted shape. If Leaf 7 renames `colors.primary` to `palette.brand.primary` after generators are written, every family must be patched and every fixture re-baselined. The blocker shape is identical to Leaf 4's enum freeze. Synthesis should adopt Claude's three-blocker framing (Leaf 9 + Leaf 4 + Leaf 7) and require all three to record commit-hash evidence in `implementation/plan.md` `## Addendum Log` before any enrichment edit.

2. **`ANATOMY_SCHEMA_DRIFT` halt class naming, mirroring `LIBRARY_VERSION_MISMATCH`.** The planning brief commits `_compatible_anatomy_schema_version` as a runtime drift check but does not name the halt error. Codex's position does not name it either. Claude proposes `ANATOMY_SCHEMA_DRIFT` (and by extension `DESIGN_TOKEN_SCHEMA_DRIFT` for any future Leaf 7 token-shape drift check). Naming halts consistently lets Leaf 9's audit log key on a stable error vocabulary that future leaves can extend. Synthesis should adopt the naming convention.

3. **Decision C (`_library_version` source-of-truth file format) is implementation-binding and Codex did not address it.** The planning brief commits `_library_version` recording in the manifest but does not name where the LIVE library version lives that the runtime drift check reads against. Codex's position does not name a source-of-truth file. Claude proposed three options and recommended `version.json` per shared-library root: simplest, single source per library, hand-edited, fails build if missing. Without this lock, two implementers write the same `_library_version` check against two different source files and the harness silently passes both. Synthesis should adopt `version.json` at the root of `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`.

4. **Six order-of-operations rules, not just an ordered execution list.** Codex's 7-step execution order is correct but written as an ordering. Claude wrote six rules (scaffolding before enrichment; primitives before family generators; schema before emitter; shared model builder before either emitter; determinism harness before any acceptance check; cross-leaf coordination addenda before slot-rules and family generator authoring). The rule shape matters because rules are invariants the implementer can check at any point in the build, while orderings are fragile to mid-build re-ordering. Synthesis should keep the rule shape — when the implementer hits a roadblock and considers reordering, the rules tell them which constraints they cannot violate. Both Codex's ordering and Claude's rules say "primitives before family generators"; Claude's framing says additionally "if you reach for the family generator before the primitive is done, stop."

5. **Four implementation-specific risks Codex did not name.** Codex's seven risks are correct on direction but miss four implementation-binding hazards Claude flagged:
   - **Operator on a platform without ExifTool.** Helper prompt names ExifTool 12+ canonical and ImageMagick 7+ alternate, but neither is preinstalled on stock macOS or Windows. Mitigation: helper prompt includes install-link references for both. Without flagging this, the helper prompt looks portable when it actually depends on operator environment readiness.
   - **Locale or system-time leakage in the SVG emitter.** A generator that calls `Date.now()`, `Math.random()`, or `toLocaleString()` produces drift across runs. Mitigation: code-review or lint rule banning these in `.claude/shared/logo-templates/`, `.claude/shared/background-patterns/`, and `scripts/generate-*`. Determinism harness catches it at run time, but earlier detection is cheaper.
   - **Hash collision in 64-variant logo space across same-niche sites.** Two persona.ids in the same niche may modulo into the same family + composition + temperament tuple. Within-family axis variation reduces but does not eliminate. Mitigation: `uniqueness-10-site.test` failure forces re-balance of the hash mixing function or within-family axis cardinalities. Without flagging this, a harness failure looks like a test bug rather than an axis-vocabulary tuning need.
   - **`prompt-components.json` cardinality explosion.** archetype × page-kind × geo × design-system slug. Materialized cartesian is impractical. Mitigation: author the file as four independent lookup tables and compose at runtime by joining picked components. Codex's checklist names the file but does not address its shape.

6. **Anatomy-schema-drift test alongside library-version-mismatch test.** Codex's checklist names a library-version-mismatch test but does not name an anatomy-schema-drift test. Both halt classes need a harness fixture proving the halt fires; otherwise the runtime drift check is untested. Claude added `test/anatomy-schema-drift.test.{ext}` (item L.51) for this reason. Synthesis should adopt both tests.

### Sharpenings Codex offers that Claude missed (FOLD INTO SYNTHESIS)

1. **Verification command set is sharper.** Codex names `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, plus the leaf-specific harness. Claude named only `bun run hooks:typecheck` and `bun run hooks:verify`. Codex's set is more complete and aligns with the framework's existing verification surface (`skills:scan` and `framework:verify` cover skill-folder structural validation that `hooks:typecheck` does not). Synthesis should adopt Codex's command set verbatim and treat `hooks:verify` as an additional checkpoint if it exists in `package.json`.

2. **Simpler-alternative framing is more honest.** Codex's simpler alternative ("v1 with deliberately plain SVG aesthetics, but full deterministic surfaces and 64 render-path floor") is sharper than Claude's ("ship manifest + helper prompt + page-folder seeder + OG-card-template only"). Codex's framing drops aesthetic ambition within scope; Claude's drops scope. The planning brief's "lowest net complexity" posture aligns with dropping ambition, not dropping scope, because the 64 render-path floor is a footprint-resistance load-bearer, not a polish budget item. Synthesis should adopt Codex's framing as the canonical fallback if mid-implementation budget pressure forces a cut: ship plain-aesthetic logos and patterns that satisfy the 64 floor, the 6-family floor, byte determinism, and SVG portability — do not ship a feature-cut variant that drops the SVG generators entirely.

### Where the two positions are not actually in tension

- Both treat the implementation phase as a synthesis-then-execute pattern: rewrite `implementation/plan.md` from the planning brief first, then run `meta-create-skill`, then enrich. Convergent.
- Both put `lib/build-image-model.mjs` as the single source for manifest and helper-prompt content. Convergent.
- Both keep skill-local data files (slot rules, weights, prompt components, axis vocabulary). Convergent.
- Both run framework verification before AND after enrichment. Convergent.
- Both record Leaf 4 + Leaf 9 (and Claude adds Leaf 7) coordination in the implementation log. Convergent on Leaf 4 + Leaf 9; defended above for Leaf 7.

### Net rebuttal verdict

Codex's position is correct on direction and catches three places where Claude's independent position reopened planning-locked decisions: (A) shared-library location at `.claude/shared/`, (B) `.mjs` file extension, (C) handoff JSON path at `.spec/orchestrator/handoffs/`. Claude concedes all three. Claude's position is sharper on six implementation-binding details Codex left to the implementer or did not name: third hard precondition (Leaf 7), `ANATOMY_SCHEMA_DRIFT` halt class, `version.json` source-of-truth file format, six order-of-operations rules, four implementation-specific risks (operator without ExifTool, locale/system-time leakage, hash collision recovery, prompt-components cardinality), and the anatomy-schema-drift harness test. Two Codex sharpenings fold into synthesis (the verification command set and the simpler-alternative framing).

Synthesis path:
1. Drop Decisions A and B from Claude's section entirely; the planning brief already locked them.
2. Move handoff JSON to `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json` per Codex.
3. Keep Decision C (`version.json`), the three-blocker preconditions, the `ANATOMY_SCHEMA_DRIFT` halt-class naming, the six order-of-operations rules, the four extra risks, and the anatomy-schema-drift harness test from Claude.
4. Adopt Codex's verification command set (`skills:scan --json`, `hooks:typecheck`, `framework:verify`, leaf harness).
5. Adopt Codex's simpler-alternative framing (plain aesthetics within full scope).

No fork remains for the user to arbitrate.

## Rebuttal Of Rebuttal Addendum

Codex's rebuttal narrows the disagreement to one real pushback (over-broad coordination block framing), one repo-evidence question Codex deferred to synthesis (`.ts` vs `.mjs`), and four endorsements of Claude's positions. The convergence is now wide enough that synthesis can proceed without a deeper round. This rebuttal-of-rebuttal locks the convergence, concedes the one valid pushback, and resolves the deferred repo-evidence question with actual evidence from the worktree.

### Convergence locked (no further debate)

These items are now agreed by both consultants and synthesis should write them straight into `implementation/plan.md`:

1. **`version.json` per shared library root** as the source-of-truth file for `_library_version`. Codex endorsed Decision C in the rebuttal. Implementation plan ships explicit harness tests for missing-version-file and `LIBRARY_VERSION_MISMATCH`.
2. **`ANATOMY_SCHEMA_DRIFT` halt class naming** to mirror `LIBRARY_VERSION_MISMATCH`. Codex endorsed in the rebuttal summary.
3. **`prompt-components.json` as four independent lookup tables** (archetype, page-kind, geo, lighting/style, design-system class) composed at runtime, not a materialized cartesian. Codex endorsed in the rebuttal.
4. **Handoff JSON path at `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json`.** Both sides agree this is the framework-canonical location; issue-local handoff convention rejected as avoidable process drift.
5. **`.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` as the planning-locked hoist location.** Both sides agree the planning brief locked it; relocation rejected.
6. **Verification command set:** `bun run skills:scan` plus `bun run hooks:typecheck` plus `bun run framework:verify` plus the leaf-specific harness. Verified against `package.json` in this worktree (`skills:scan` resolves to `bun .claude/hooks/scripts/scan-skill-shape.ts`; `framework:verify` chains `hooks:verify`, workspace-paths test, `contracts:verify`, `skills:scan`, `integrations:verify`).
7. **Simpler-alternative framing per Codex:** drop aesthetic ambition within full scope (plain SVG aesthetics that still satisfy the 64 render-path floor, the 6-family floor, byte determinism, and SVG portability). Claude's "drop scope" framing rejected as misaligned with the planning brief's lowest-net-complexity posture.

### Concession to Codex's rebuttal

**The "block implementation start" framing on coordination preconditions was over-broad — refine to workstream-level gates (HARD CONCEDE).** Codex is right. Claude's independent position framed all three preconditions as a blanket halt before any code is written. That is wrong. Scaffolding does not depend on Leaf 4 enum, Leaf 7 token shape, or Leaf 9 manifest path. `_lib/` composition primitives (geometry, text rendering, alignment, viewbox helpers) consume neither tokens nor enums. The neutral test harness scaffolding (test runners, fixture loaders, golden-file machinery) has no peer-leaf dependency. The correct gating is workstream-level:

- **No peer-leaf dependency (proceed):** `meta-create-skill` invocation; generated-folder verification; `_lib/` composition primitives + per-primitive fixture tests; the four named composition variants; harness-runner scaffolding; `version.json` files; `schemas/image-manifest.schema.json` and its validator test (the schema is contract-only, not consumer-shaped).
- **Gated on Leaf 7 `chosen-ds.json` token-shape freeze:** logo family generators (consume tokens); background pattern generators (consume tokens for color); `lib/build-image-model.mjs` (consumes tokens); `scripts/generate-logo.mjs`, `scripts/generate-background.mjs`, `scripts/generate-og-card-template.mjs`.
- **Gated on Leaf 4 page-kind enum freeze:** `data/page-kind-slot-rules.json`; the slot-rules-vs-Leaf-4-anatomy harness test; `scripts/seed-page-folders.mjs` (consumes anatomy.pages); `scripts/emit-image-manifest.mjs` and `scripts/emit-helper-prompt.mjs` (consume page-kind through the model builder).
- **Gated on Leaf 9 manifest-path coordination addendum merge:** promotion of the issue from `I-synth` to `I-ready`; the end-to-end fixture run; the implementation log "complete" entry. Implementation may otherwise proceed through every other workstream.

This refinement keeps the implementation log auditable per workstream while letting the implementer make real progress on the largest workstream (`_lib/` primitives) before any peer-leaf contract has frozen. Synthesis should adopt this gate-table verbatim and replace Claude's blanket-block framing in the implementation plan.

### Repo-evidence resolution on `.ts` vs `.mjs`

Codex's rebuttal deferred this fork to synthesis pending repo evidence: "If the repo's verification path typechecks `.ts` skill scripts cleanly and existing generated skills already run Bun TypeScript directly, `.ts` is the stronger choice. If not, preserve `.mjs`..." Repo inspection answers this:

- **Project type is `commonjs`** (`package.json` line: `"type": "commonjs"`). In a CommonJS project, `.js` is CommonJS by default; `.mjs` is the explicit ESM opt-in extension; `.ts` runs through Bun directly regardless.
- **`hooks:typecheck` is scoped to hooks only:** `tsc --noEmit -p tsconfig.hooks.json`. There is no `tsconfig.skills.json` and no `skills:typecheck` npm script. `.ts` skill scripts get no automatic typecheck.
- **Existing skill scripts in the repo are dominated by `.js`** (CommonJS): `dev-build-astro/scripts/verify-*.js` (7 files), `cast-broadcast-framework-update/scripts/discord-send.js`, `write-content/scripts/competitor-content-metrics.js`. One `.ts` file exists: `test-audit-backlink-portfolio/scripts/smoke-promotion.ts`. One `.mjs` template: `dev-build-astro/kit/pattern-astro-config-template.mjs`. Skill scripts are not predominantly TypeScript.
- **`.mjs` is the right ESM opt-in for skill scripts in this project.** ES module `import`/`export` syntax is required for the planning brief's generator/emitter shape. In a `"type": "commonjs"` project, `.js` would be CommonJS and break the imports; `.mjs` is the dominant ESM convention; `.ts` would work via Bun but lacks typecheck infrastructure for skill scripts.

**Resolution:** the planning-locked `.mjs` decision is reinforced by the repo evidence Codex asked synthesis to check. Claude's earlier concession to `.mjs` stands, now with explicit evidence backing. Adding a `tsconfig.skills.json` to enable `.ts` skill scripts is a real architectural change that goes beyond this leaf's scope; this leaf does not own that infrastructure decision. Convergence locked: `.mjs` for all generators, emitters, and the shared model builder.

### One residual editorial — convention-note location

Codex's rebuttal said the `.claude/shared/` vs `.claude/skills/_shared/` convention note belongs "in the implementation plan or the eventual implementation log". Claude's earlier concession suggested `.claude/skills/_shared/common-boilerplate.md` or `.claude/CONVENTIONS.md`. The shapes differ:

- **Issue-local note (Codex):** lives in this leaf's implementation log. Auditable, but invisible to future leaves authoring shared code.
- **Cross-skill note (Claude):** lives on the discoverable cross-skill convention surface. Visible to every future leaf, no extra discovery cost.

The convention's reader is "the next leaf authoring shared code." That reader does not read this leaf's implementation log. They read the framework's shared-skill convention surface (`.claude/skills/_shared/common-boilerplate.md` is the existing one). A note that does not reach the reader is a note that does not exist. Synthesis should adopt Claude's framing: a one-line convention note in `.claude/skills/_shared/common-boilerplate.md` distinguishing `.claude/shared/<library>/` (cross-skill rendering primitives, code reused by multiple skills) from `.claude/skills/_shared/` (skill-internal patterns, schemas, subroutines reused across SKILL.md files). The implementation log can cross-reference the note for traceability.

This is editorial and not user-arbitration-grade. Synthesis can land either side and the framework will not break; cross-skill location is the more discoverable choice.

### Where the two positions converged once Claude's earlier concessions and Codex's rebuttal endorsements landed

- Synthesize-then-execute (rewrite `implementation/plan.md` from planning brief before any enrichment edit). Convergent.
- `meta-create-skill` Task subagent for the shell; direct-author only enrichment. Convergent.
- Skill-folder verification (placeholder gate, structural shape) before enrichment. Convergent.
- `_lib/` composition primitives before family generators (per the order-of-operations rules). Convergent.
- Single `lib/build-image-model.mjs` as the only new abstraction. Convergent.
- Tunables in skill-local data files, contract surfaces in the brief. Convergent.
- Harness coverage shape (determinism, SVG safety, slot-rule coverage, manifest/helper drift, uniqueness, background dominance, schema validation, library-version mismatch, anatomy-schema drift). Convergent.
- Cross-leaf coordination logged for Leaf 4, Leaf 7, Leaf 9. Convergent.

### Net rebuttal-of-rebuttal verdict

Two consultants, one valid Codex pushback (workstream-level gating, not whole-implementation block — Claude concedes), one repo-evidence-driven lock (`.mjs` per planning brief, reinforced by `"type": "commonjs"` and skill-tsconfig absence), seven endorsements of Claude's sharper details (`version.json`, `ANATOMY_SCHEMA_DRIFT`, prompt-components table shape, handoff path, `.claude/shared/` location, simpler-alternative framing, verification command set), and one editorial residual (convention-note location, cross-skill surface preferred). No real fork remains.

Synthesis can proceed by:

1. Replacing Claude's blanket-block precondition framing with the workstream-level gate table above.
2. Locking `.mjs` per planning brief and the repo-evidence resolution.
3. Locking `version.json`, `ANATOMY_SCHEMA_DRIFT`, prompt-components table shape, handoff path at `.spec/orchestrator/handoffs/`, simpler-alternative framing, and verification command set.
4. Adding the one-line convention note to `.claude/skills/_shared/common-boilerplate.md`.
5. Promoting Claude's six order-of-operations rules and four extra implementation-specific risks into the synthesized implementation plan as Codex's rebuttal endorses ("Claude's position should sharpen the synthesized implementation plan").

No user arbitration required.

## Addendum Log

- 2026-05-05: Wrote Claude's independent implementation position from the synthesized `planning/plan.md` and the live repo evidence. Did not read `implementation/codex.md` (per Initial Claude pass rules). Carried forward 11 closed planning decisions; flagged 3 hard preconditions still open (Leaf 9 manifest-path addendum, Leaf 4 enum freeze, Leaf 7 token-shape freeze); raised 3 implementation-binding decisions the planning brief did not lock (`.claude/shared/` vs `_shared/libraries/`, `.ts` vs `.mjs`, `_library_version` source-of-truth file format); proposed 3 sharpenings (handoff JSON path, partition naming verification, halt-class naming); committed 6 order-of-operations rules; structured the build sequence in 20 ordered steps and the deliverable checklist into 13 sections (A–M, 55 items).
- 2026-05-05: Wrote Claude's owned rebuttal addendum against Codex's independent implementation position. Conceded three places where Claude's independent position contradicted planning-locked decisions: (A) `.claude/shared/` location is planning-locked, withdraw the alternate-location recommendation but keep the convention-note ask; (B) `.mjs` extension is planning-locked, withdraw the `.ts` recommendation entirely; (C) handoff JSON path at `.spec/orchestrator/handoffs/` is more aligned with framework convention than the proposed issue-local path. Defended six implementation-binding details Codex left to the implementer or did not name: third hard precondition (Leaf 7 token-shape freeze), `ANATOMY_SCHEMA_DRIFT` halt class naming, `version.json` source-of-truth, six order-of-operations rules, four risks (operator without ExifTool, locale/system-time leakage, hash collision recovery, prompt-components cardinality explosion), and the anatomy-schema-drift harness test. Folded in two Codex sharpenings: verification command set (`skills:scan --json`, `hooks:typecheck`, `framework:verify`, leaf harness) and simpler-alternative framing (drop aesthetic ambition within full scope, not drop scope). No user arbitration required.
- 2026-05-05: Wrote Claude's owned rebuttal-of-rebuttal addendum at user request after reading Codex's owned rebuttal addendum. Locked seven convergence items (`version.json`, `ANATOMY_SCHEMA_DRIFT` naming, prompt-components four-table shape, handoff path at `.spec/orchestrator/handoffs/`, `.claude/shared/` planning-locked location, verification command set, Codex's simpler-alternative framing). Conceded the over-broad coordination-block framing — refined to a workstream-level gate table (no peer-leaf dependency: scaffolding + `_lib/` primitives + harness scaffolding + `version.json` + manifest schema; gated on Leaf 7: family generators + pattern generators + model builder + SVG generator scripts; gated on Leaf 4: slot-rules data + page-folder seeder + manifest/helper-prompt emitters; gated on Leaf 9 addendum: I-ready promotion + end-to-end fixture run + complete log entry). Resolved Codex's deferred `.ts`-vs-`.mjs` question with repo evidence: `package.json` declares `"type": "commonjs"`; `tsconfig.hooks.json` is hooks-scoped only; existing skill scripts are predominantly `.js` with one `.ts` exception; `.mjs` is the right ESM opt-in for skill scripts in this project. `.mjs` concession reinforced by evidence. Flagged one editorial residual (convention-note location: cross-skill `_shared/common-boilerplate.md` per Claude vs issue-local implementation log per Codex) — recommended cross-skill location because the reader is the next leaf authoring shared code, not this issue's auditor. No user arbitration required.

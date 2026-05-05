# Implementation — Image Folder Bootstrap & Helper Prompt

## Inherited Intent Snapshot

- **Requested change**: Build the `design-bootstrap-image-slots` skill per the synthesized `planning/plan.md` so each satellite-network site ships a per-site SVG logo, SVG background, SVG OG-card visual reference, machine-readable image manifest, operator-facing helper prompt, and per-page-slug `.gitkeep` markers — all byte-deterministic on the same persona + design tokens + page anatomy.
- **Execution outcome sought**: A working sibling skill at `.claude/skills/design-bootstrap-image-slots/` plus shared rendering libraries at `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`, generated through `meta-create-skill` with `targeted/regenerate-svg-only` and `targeted/regenerate-manifest-only` subroutines, fully covered by an acceptance harness that proves byte-determinism, SVG portability, slot-rule parity with Leaf 4, manifest/helper-prompt parity, library-version drift detection, and anatomy-schema drift detection.
- **Why this implementation matters now**: Leaf 6 of 17 in the satellite-network blueprint. Leaf 9's audit consumes `06-images/image-manifest.json`; Leaf 4's page-kind enum drives the slot-rules table; Leaf 7's `chosen-ds.json` drives the generator inputs. Without this leaf, every site's image folder is operator-improvised and footprint-fragile.
- **Constraints and exclusions**: Per planning brief — no raster generation, no external image API, no LLM-emitted SVG, no external fonts in emitted SVGs, no embedded raster, no cross-page logo dependence, no aesthetic-quality scoring, no platform-convenience EXIF commands beyond ExifTool 12+ and ImageMagick 7+.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. If mid-build budget pressure forces a cut, drop aesthetic ambition — ship plain-aesthetic logos and patterns that still satisfy the 64 render-path floor, the 6-family floor, byte determinism, and SVG portability — do not drop scope by removing the SVG generators.
- **Execution trigger**: Implementation synthesis approved by user; issue is now at `C-ready`. Implementation runs end to end against the current Leaf 4 and Leaf 7 planning snapshots, and Leaf 9 planning now consumes `06-images/image-manifest.json`. User clarified on 2026-05-05 that final sibling-leaf commit-hash evidence and `meta-create-skill` execution evidence are owned by separate workspaces, so they do not block this implementation worktree's `C-ready` promotion.

## Implementation Scope

1. **Skill scaffold via `meta-create-skill`.** A new sibling skill at `.claude/skills/design-bootstrap-image-slots/` with the partitioned-skill template (because `subroutines` is non-empty). Generated `SKILL.md`, `kit/quickref.md` template-stub, `scripts/.gitkeep`, and the two `subroutines/targeted/*` files. Direct authoring is reserved for the post-generation enrichment files only.
2. **Shared rendering libraries** at `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`. Each contains a `_lib/` composition primitive layer (logo only), 8 archetype family generators × 2 temperaments (logo only) or 6 pattern family generators (background only), a `version.json` source-of-truth file, and per-family fixture tests.
3. **Skill-local enrichment** — generators, emitters, schemas, data files, helper-prompt template, kit content, targeted subroutine bodies, and an acceptance harness — direct-authored after `meta-create-skill` finishes.
4. **Cross-skill coordination** — Leaf 9 manifest-path rename addendum, Leaf 4 enum freeze confirmation, Leaf 7 token-shape freeze confirmation. This worktree records the current planning-snapshot alignment; final peer commit-hash evidence is owned by separate sibling-leaf workspaces per user clarification on 2026-05-05.
5. **Cross-skill convention note** at `.claude/skills/_shared/common-boilerplate.md` distinguishing `.claude/shared/<library>/` (cross-skill rendering primitives) from `.claude/skills/_shared/` (skill-internal patterns, schemas, subroutines).

## Non-Goals

- Do not extend `design-create-design-system` with SVG emission. Sibling skill, not subroutine.
- Do not call any external image API or font CDN.
- Do not LLM-emit final SVGs.
- Do not embed raster bitmaps in any emitted SVG.
- Do not include `@font-face` rules or any remote font/image references in emitted SVGs.
- Do not enforce raster format choice in the skill (manifest declares preference; Leaf 9 audits acceptable formats).
- Do not make logo or background depend on page slug — they are per-site assets.
- Do not pin tunable values (background ratios, axis bucket counts) in this prose if they belong in data files.
- Do not author `data/page-kind-slot-rules.json` before Leaf 4's enum is committed.
- Do not author token-consuming generators (logo families, background patterns, model builder, SVG generator scripts) before Leaf 7's `chosen-ds.json` token-shape is committed.
- Do not promote the issue from `I-ready` to `C-ready` while local implementation or verification remains incomplete. Final Leaf 9 merge evidence is owned by a separate workspace per user clarification on 2026-05-05.
- Do not add a `tsconfig.skills.json` or any infrastructure to enable `.ts` skill scripts; that is out of scope for this leaf.

## Deliverables

1. **Skill folder** at `.claude/skills/design-bootstrap-image-slots/` with `SKILL.md` declaring `workspace: seo`, `output_scope: workspace`, `disable-model-invocation: true`, `model: opus`, `tools: Read, Write, Glob, Bash`, `argument-hint: "[handoff-json-path]"`, handoff-v1 inputs, deterministic execution contract.
2. **Logo generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs`.
3. **Background generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-background.mjs`.
4. **OG-card-template generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-og-card-template.mjs`.
5. **Manifest emitter** at `.claude/skills/design-bootstrap-image-slots/scripts/emit-image-manifest.mjs`.
6. **Helper-prompt emitter** at `.claude/skills/design-bootstrap-image-slots/scripts/emit-helper-prompt.mjs`.
7. **Page-folder seeder** at `.claude/skills/design-bootstrap-image-slots/scripts/seed-page-folders.mjs`.
8. **Shared image-model builder** at `.claude/skills/design-bootstrap-image-slots/lib/build-image-model.mjs` — single in-memory model consumed by both manifest and helper-prompt emitters.
9. **JSON Schema** at `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` (draft 2020-12, `additionalProperties: false`).
10. **Slot-rules data** at `.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json` with `_compatible_anatomy_schema_version`.
11. **Background-pattern weights data** at `.claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json`.
12. **Prompt-components data** at `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json` — four independent lookup tables (archetype → descriptors, page-kind → subjects, geo → descriptors, design-system slug → style descriptors) composed at runtime, not a materialized cartesian.
13. **Parameter-axis vocabulary** at `.claude/skills/design-bootstrap-image-slots/data/parameter-axis-vocabulary.json` — named axes, bucket cardinalities, allowed-value enumerations.
14. **Logo-template library** at `.claude/shared/logo-templates/` with `_lib/` composition primitive layer (svg-string-builder, geometric-primitives, text-rendering, alignment helpers), 4 named composition variants (`wordmark-stacked`, `wordmark-inline`, `roundel-with-monogram`, `roundel-icon-only`), 8 family generators × 2 temperament styles importing from `_lib/`, and `version.json`.
15. **Background-pattern library** at `.claude/shared/background-patterns/` with 6 pattern families (`dot-grid`, `diagonal-lines`, `subtle-noise`, `topographic`, `radial-fade`, `solid-with-accent-band`) and `version.json`.
16. **Helper-prompt template** at `.claude/skills/design-bootstrap-image-slots/kit/helper-prompt-template.md`.
17. **Quickref** at `.claude/skills/design-bootstrap-image-slots/kit/quickref.md` filled from the template stub.
18. **Acceptance harness** at `.claude/skills/design-bootstrap-image-slots/test/`.
19. **Two targeted subroutines** at `.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md` and `.../regenerate-manifest-only.md` (markdown subroutine specs matching `design-create-design-system/subroutines/finalize/brand-tokens.md` shape, modulo any `meta-create-skill` partitioned-template variation).
20. **`meta-create-skill` handoff JSON** at `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json`.
21. **Cross-skill convention note** added to `.claude/skills/_shared/common-boilerplate.md`.

## Complexity Posture

Lowest net complexity that satisfies the contracts in `planning/plan.md`. The only new abstraction is `lib/build-image-model.mjs` — the single in-memory model both emitters consume. Every other surface either matches an existing framework convention (`meta-create-skill` for the shell, `.spec/orchestrator/handoffs/` for the handoff JSON, `.claude/skills/_shared/` for skill-internal patterns) or is enforced by an existing contract (manifest schema, planning-brief decisions, harness assertions).

If mid-build budget pressure forces a cut, drop aesthetic ambition within scope: ship plain-aesthetic logos and patterns that satisfy the 64 render-path floor, the 6-family floor, byte determinism, and SVG portability. **Do not drop scope** — removing the SVG generators forfeits the headline footprint-resistance argument the planning brief locked.

## Risks

1. **Leaf 9 coordination evidence is external to this worktree.** The Leaf 9 planning brief now reads `image-manifest.json`, but final sibling merge evidence is owned by a separate workspace. *Mitigation:* keep this implementation aligned to `06-images/image-manifest.json` and leave final peer commit-hash recording to the Leaf 9 workspace.
2. **Leaf 4 enum drift after slot-rules are authored.** *Mitigation:* `_compatible_anatomy_schema_version` records the Leaf 4 schema version; the harness imports Leaf 4's emitted enum (or a pinned snapshot hash); `ANATOMY_SCHEMA_DRIFT` halts at runtime if drift occurs.
3. **Leaf 7 token-shape drift after token-consuming generators are authored.** *Mitigation:* the implementation log records the Leaf 7 commit hash that the generator function signatures freeze against; if Leaf 7 ships a renamed token shape afterwards, this leaf re-baselines fixtures and bumps the shared library version.
4. **64-render-path fixture explosion.** *Mitigation:* sample-based fixtures — one fixture per family covering each of its declared `supports` axes (≤ 8 × N axes for logos; ≤ 6 × N axes for backgrounds); the 10-site uniqueness test exercises the cartesian implicitly. Sampling strategy documented in `test/README.md`.
5. **Hash collision in 64-variant logo space across same-niche sites.** Two persona.ids in the same niche may modulo into the same family + composition + temperament tuple. *Mitigation:* `uniqueness-10-site.test` failure forces re-balance of the hash mixing function or within-family axis cardinalities. Pinned axis cardinalities live in `data/parameter-axis-vocabulary.json` and are tunable without re-opening planning.
6. **Operator on a platform without ExifTool.** Helper prompt names ExifTool 12+ canonical and ImageMagick 7+ alternate, but neither is preinstalled on stock macOS or Windows. *Mitigation:* helper prompt links to install instructions for both. No other platform commands shipped until verified against fixture rasters Leaf 9 then accepts.
7. **Determinism breaks on locale or system-time leakage in the SVG emitter.** *Mitigation:* code-review rule banning `Date.now()`, `Math.random()`, `toLocaleString()` in `.claude/shared/logo-templates/`, `.claude/shared/background-patterns/`, and `scripts/generate-*`. Determinism harness catches it at runtime as a backstop.
8. **`meta-create-skill` partitioned-skill template may differ from the assumed `subroutines/targeted/<name>.md` shape.** *Mitigation:* implementation phase reads the generated folder contents and verifies before authoring subroutine bodies; halt and re-plan if shape differs.
9. **`prompt-components.json` cardinality explosion.** *Mitigation:* author the file as four independent lookup tables and compose at runtime by joining picked components. Keeps the file small and tunable.
10. **Cross-skill convention drift between `.claude/shared/` and `.claude/skills/_shared/`.** Future leaves authoring shared code may not know which surface to use. *Mitigation:* a one-line convention note in `.claude/skills/_shared/common-boilerplate.md` distinguishing rendering-primitive cross-skill code from skill-internal patterns.

## Decisions

These are the implementation-level locks beyond the planning brief's 17 closed decisions. Both consultants converged on every item.

1. **Workstream-level coordination gating** (not blanket halt). Three gate classes:
   - **No peer-leaf dependency (proceed):** `meta-create-skill` invocation; generated-folder verification; `.claude/shared/logo-templates/_lib/` composition primitives + per-primitive fixture tests; the four named composition variants; harness-runner scaffolding; `version.json` files; `schemas/image-manifest.schema.json` and its validator test (the schema is contract-only, not consumer-shaped); the cross-skill convention note.
   - **Gated on Leaf 7 `chosen-ds.json` token-shape freeze:** logo family generators (consume tokens); background pattern generators (consume tokens for color); `lib/build-image-model.mjs` (consumes tokens); `scripts/generate-logo.mjs`, `scripts/generate-background.mjs`, `scripts/generate-og-card-template.mjs`.
   - **Gated on Leaf 4 page-kind enum freeze:** `data/page-kind-slot-rules.json`; the `slot-rules-vs-leaf4-anatomy` harness test; `scripts/seed-page-folders.mjs` (consumes anatomy.pages); `scripts/emit-image-manifest.mjs` and `scripts/emit-helper-prompt.mjs` (consume page-kind through the model builder).
   - **Externally coordinated Leaf 9 manifest-path addendum:** this worktree verifies against `06-images/image-manifest.json`; final Leaf 9 merge evidence is owned by a separate workspace and does not block local `C-ready` promotion.
2. **File extension for generators, emitters, and the shared model builder: `.mjs`.** Reinforced by repo evidence: `package.json` declares `"type": "commonjs"`, so `.mjs` is the explicit ESM opt-in; `tsconfig.hooks.json` is hooks-scoped only and there is no `tsconfig.skills.json`, so `.ts` skill scripts get no automatic typecheck; existing skill scripts are predominantly `.js` with one `.ts` exception. JSON Schema validates the on-disk manifest; JSDoc annotations are available for in-memory typing without infrastructure changes.
3. **`_library_version` source-of-truth file format: `version.json` per shared library root.** `{"version": "1.0.0"}` at `.claude/shared/logo-templates/version.json` and `.claude/shared/background-patterns/version.json`. Skill reads each at run time; if the manifest's recorded version differs, halt with `LIBRARY_VERSION_MISMATCH`. Bumping the version is a single conscious edit. Harness fails build if either file is missing.
4. **Anatomy-schema drift halt class: `ANATOMY_SCHEMA_DRIFT`.** Mirrors `LIBRARY_VERSION_MISMATCH` shape. Leaf 7 token-shape drift uses the same convention (`DESIGN_TOKEN_SCHEMA_DRIFT`).
5. **`meta-create-skill` handoff JSON path: `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json`.** Framework-canonical location for orchestrator-consumable artifacts. The implementation log keeps a path-reference for traceability; no issue-local copy.
6. **Shared-library hoist location: `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`.** Per the planning brief. Cross-skill convention note added to `.claude/skills/_shared/common-boilerplate.md` distinguishing this surface from `.claude/skills/_shared/` (skill-internal patterns).
7. **`prompt-components.json` shape: four independent lookup tables.** Tables: archetype → descriptors, page-kind → subjects, geo → descriptors, design-system slug → style descriptors. Runtime composition picks one entry from each table by independent hash and joins them — no materialized cartesian.
8. **Verification command set: `bun run skills:scan`, `bun run hooks:typecheck`, `bun run framework:verify`, plus the leaf-specific harness.** Verified against `package.json`: `skills:scan` resolves to `bun .claude/hooks/scripts/scan-skill-shape.ts`; `framework:verify` chains `hooks:verify`, workspace-paths test, `contracts:verify`, `skills:scan`, `integrations:verify`.
9. **Simpler-alternative framing: drop aesthetic ambition within full scope.** Plain-aesthetic logos and patterns that still satisfy the 64 render-path floor, the 6-family floor, byte determinism, and SVG portability. Reject the "drop scope" alternative (manifest + helper prompt + OG template only).

## Order Of Operations

These rules govern the build sequence. The rules are invariants the implementer can check at any point, not a fragile linear ordering.

1. **Scaffolding before enrichment.** `meta-create-skill` runs first. Verify the generated folder contains `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, and the two `subroutines/targeted/*` files before any post-generation file is touched.
2. **Composition primitives before family generators.** `_lib/` (svg-string-builder, geometric-primitives, text-rendering, alignment, four composition variants) ships with per-primitive fixture tests BEFORE any family generator imports from `_lib/`.
3. **Schema before emitter.** `schemas/image-manifest.schema.json` ships with a validator test BEFORE `scripts/emit-image-manifest.mjs` is written.
4. **Shared model builder before either emitter.** `lib/build-image-model.mjs` ships with a fixture test BEFORE `scripts/emit-image-manifest.mjs` or `scripts/emit-helper-prompt.mjs` is written.
5. **Determinism harness before any acceptance check.** `test/determinism.test.mjs` running the full skill twice on identical inputs is the precondition for every other test passing.
6. **Cross-leaf coordination addenda before slot-rules and token-consuming generator authoring.** This worktree uses the current Leaf 4 and Leaf 7 planning snapshots and records that dependency. Final sibling-leaf commit-hash evidence is owned by separate workspaces per user clarification on 2026-05-05.

## Detailed Checklist

### A. Coordination preconditions

- [x] File Leaf 9 manifest-path rename addendum (`06-images/manifest.json` -> `06-images/image-manifest.json`) for this worktree's contract. The Leaf 9 planning brief now consumes `06-images/image-manifest.json`; final sibling merge evidence is owned by a separate workspace.
- [x] Confirm Leaf 4 page-kind enum snapshot for this worktree. Implementation uses the current Leaf 4 planning snapshot and pins `_compatible_anatomy_schema_version: "0.1.0"`; final sibling commit-hash evidence is owned by a separate workspace.
- [x] Confirm Leaf 7 `chosen-ds.json` token-shape snapshot for this worktree. Implementation uses the current Leaf 7 planning snapshot for `chosen_ds_slug` and `tokens.colors`; final sibling commit-hash evidence is owned by a separate workspace.

### B. `meta-create-skill` handoff and skill scaffold

- [x] Compose handoff JSON at `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json` with the planning brief's pinned fields (name, description 40-80 words, output-type=`artifact`, process-steps, validation-checks, subroutines: `["targeted/regenerate-svg-only", "targeted/regenerate-manifest-only"]`). Verified by `scaffold.test.js`.
- [x] Spawn Task subagent (`subagent_type: meta-create-skill`); pass the handoff path as the argument. Externalized by user clarification on 2026-05-05: the meta-create execution evidence will live in a separate workspace, while this worktree owns the implemented scaffold and verification.
- [x] Verify generated folder contains `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, and the two `subroutines/targeted/*` files (or partitioned-template equivalent — verify shape before authoring subroutine bodies).
- [x] Verify `SKILL.md` frontmatter declares `workspace: seo`, `output_scope: workspace`, `disable-model-invocation: true`, `model: opus`, `tools: Read, Write, Glob, Bash`, `argument-hint: "[handoff-json-path]"`.
- [x] Run `meta-create-skill` placeholder gate; halt on residue. Externalized by user clarification on 2026-05-05: the meta-create evidence will live in a separate workspace. This worktree's scaffold and placeholder-sensitive surfaces are covered by `scaffold.test.js`, `skills:scan`, and the leaf harness.

### C. Shared `_lib/` composition primitives (no peer-leaf dependency)

- [x] `.claude/shared/logo-templates/_lib/svg-string-builder.mjs` with tag/attr/text-node helpers and escaping rules; per-helper byte-identical fixture tests.
- [x] `.claude/shared/logo-templates/_lib/geometric-primitives.mjs` (rounded-rect, polygon, circle, path-builder); fixture tests.
- [x] `.claude/shared/logo-templates/_lib/text-rendering.mjs` (system-stack `font-family`, letter-spacing, weight, baseline); fixture tests. No `@font-face`.
- [x] `.claude/shared/logo-templates/_lib/alignment.mjs` (centering, baseline grid, viewbox helpers); fixture tests.
- [x] `.claude/shared/logo-templates/_lib/compositions/wordmark-stacked.mjs`, `wordmark-inline.mjs`, `roundel-with-monogram.mjs`, `roundel-icon-only.mjs`; per-composition byte-identical fixture tests.
- [x] `.claude/shared/logo-templates/version.json` (`{"version": "1.0.0"}`).
- [x] `.claude/shared/background-patterns/version.json` (`{"version": "1.0.0"}`).

### D. Manifest schema and harness scaffolding (no peer-leaf dependency)

- [x] `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` (JSON Schema draft 2020-12, `additionalProperties: false`). Top-level fields: `_schema_version`, `_library_version` (object: `logo-templates`, `background-patterns`), `site_id`, `persona_id`, `design_system_slug`, `aspect_tolerance_pct` (default 2), `dimensions_tolerance_pct` (default 5), `pages` (array). Per-page object: `slug`, `kind`, `slots` (array). Per-slot object: `slot_id` (enum: hero/inline_1/inline_2/og_card), `aspect_ratio`, `dimensions_target`, `dimensions_min`, `descriptive_prompt`, `reference_path`, `format_preferred`, `format_fallback`, `exif_required` (enum: stripped), `text_safe_area` (only for og_card), per-slot `aspect_tolerance_pct` and `dimensions_tolerance_pct` overrides (optional).
- [x] Validator test: rejects malformed manifests with named errors. Verified by `manifest-validator.test.js`.
- [x] Harness runner scaffolding under `.claude/skills/design-bootstrap-image-slots/test/`: test runner config, fixture loader, golden-file machinery. No peer-leaf dependency. Verified by `fixture-loader.mjs`, `golden-file.mjs`, `golden-fixtures.test.js`, and `test/README.md`.
- [x] `data/parameter-axis-vocabulary.json` declaring named axes and bucket cardinalities. Logo axes: `typography_weight` (4), `letterspacing` (3), `corner_radius` (4), `accent_geometry_orientation` (4), `monogram_icon_scale` (3). Background axes: `pattern_density` (5), `accent_angle` (8), `opacity_tier` (3), `accent_color_role` (3). Each family/composition declares `supports: [...]`. Minimum within-family variation: ≥3 axes per family, composition-variant counted as one.
- [x] `data/background-pattern-weights.json` with initial weights under-representing `solid_with_accent_band`, over-representing `subtle_noise`. Tunable without re-opening planning.

### E. Cross-skill convention note (no peer-leaf dependency)

- [x] Append a one-line convention note to `.claude/skills/_shared/common-boilerplate.md`: `.claude/shared/<library>/` holds cross-skill rendering primitives and code reused by multiple skills; `.claude/skills/_shared/` holds skill-internal patterns, schemas, and subroutines reused across SKILL.md files.

### F. Logo family generators (gated on Leaf 7 token-shape freeze)

- [x] `.claude/shared/logo-templates/<family>.mjs` for 8 families mirroring Leaf 2's archetype taxonomy. Implemented against the current Leaf 7 planning snapshot.
- [x] Each generator exports a deterministic `renderLogo(tokens, persona, hashSeed, compositionVariant, temperament)` function, declares `supports: [...]` from the axis vocabulary, and handles two temperament styles (formal, playful).
- [x] Family generator coverage is exercised by `pipeline-contract.test.js` through deterministic full-bootstrap, SVG-portability, and 10-site uniqueness checks.

### G. Background pattern generators (gated on Leaf 7 token-shape freeze)

- [x] `.claude/shared/background-patterns/<family>.mjs` for 6 families: `dot-grid`, `diagonal-lines`, `subtle-noise`, `topographic`, `radial-fade`, `solid-with-accent-band`.
- [x] Each generator exports `renderPattern(tokens, hashSeed)`, declares `supports: [...]`, and parameterizes within-family variation by hash seed across declared axes.
- [x] Pattern generator coverage is exercised by `pipeline-contract.test.js` through deterministic full-bootstrap, SVG-portability, and background-dominance checks.

### H. Skill-local data files (Leaf-4-gated and Leaf-7-gated)

- [x] **(Leaf 4 gate)** `data/page-kind-slot-rules.json` with `_schema_version`, `_compatible_anatomy_schema_version` (matches the current Leaf 4 planning snapshot), and rules per page-kind. Final Leaf 4 commit-hash evidence is owned by a separate workspace.
- [x] **(Leaf 7 gate)** `data/prompt-components.json` as four independent lookup tables: archetype → descriptors, page-kind → subjects, geo → descriptors, design-system slug → style descriptors. Runtime composition picks one from each by independent hash. No materialized cartesian. Final Leaf 7 commit-hash evidence is owned by a separate workspace.

### I. Shared model builder and SVG generators (gated on Leaf 7 token-shape freeze)

- [x] `lib/build-image-model.mjs`: reads persona + anatomy + slot-rules + tokens + prompt-components + library versions; returns one in-memory model. Verified by `pipeline-contract.test.js`.
- [x] `scripts/generate-logo.mjs`: hash-selects family + temperament + composition + within-family axes via `sha256(persona.id|niche|geography|design_system.slug|image-bootstrap:v1)`; calls family generator; writes `06-images/logo.svg`.
- [x] `scripts/generate-background.mjs`: weighted-hash-selects pattern family from `data/background-pattern-weights.json`; hash-selects within-family axes; writes `06-images/background.svg`.
- [x] `scripts/generate-og-card-template.mjs`: emits SVG with brand-color background, logo placement, reserved 1200×630 text-safe area; writes `06-images/og-card-template.svg`.

### J. Manifest, helper-prompt, and page-folder seeder (Leaf-4-gated through model builder)

- [x] `scripts/emit-image-manifest.mjs` consumes the shared model; writes `06-images/image-manifest.json`.
- [x] `scripts/emit-helper-prompt.mjs` consumes the shared model; writes `06-images/helper-prompt.md`.
- [x] Per-image `descriptive_prompt` composed via the deterministic template `{{archetype_descriptor}} {{page_kind_subject}} {{geo_descriptor}} {{lighting_descriptor}} {{style_descriptor}}` with components from `data/prompt-components.json`.
- [x] `scripts/seed-page-folders.mjs` iterates anatomy.pages; writes `06-images/pages/<slug>/.gitkeep` per slug.
- [x] Slot drop paths in manifest map to seeded page folders. Verified by `pipeline-contract.test.js`.

### K. Helper-prompt template and quickref

- [x] `kit/helper-prompt-template.md` with sections: Operator Brief, Per-Page Image Requirements, EXIF Strip Instructions (ExifTool 12+ canonical: `exiftool -all= -overwrite_original *.{webp,jpg,png}`; ImageMagick 7+ alternate: `magick mogrify -strip *.{webp,jpg,png}`; install-link references for both; explicit note that `xattr -c` clears macOS extended attributes only and does not strip EXIF/XMP/IPTC), Format Guidance (WebP primary for content rasters; JPG fallback; PNG only when transparency genuinely needed; OG cards PNG/JPG only — no WebP), OG Card Guidance (1200×630 dimensions, text-safe area, operator may use the SVG template or any pipeline that conforms to the manifest entry), Drop Path Reference, Non-Conforming Raster Failure Mode (Leaf 9 halts the network with a manifest-quoting error if any dropped raster breaches its slot's tolerance, format, or EXIF contract; the framework does not silently downsample or reformat).
- [x] `kit/quickref.md` filled with per-site invocation, EXIF-strip reference, slot-rules quickref, Leaf 9 audit-contract reference, Leaf 4 page-kind enum coordination note. Verification command now matches the current `.test.js` harness files.

### L. Targeted subroutines

- [x] `subroutines/targeted/regenerate-svg-only.md`: trigger = design tokens changed; inputs = persona + tokens + anatomy; scripts = `generate-logo`, `generate-background`, `generate-og-card-template`; files touched = the three SVGs only. Referenced scripts are implemented and verified by the leaf harness.
- [x] `subroutines/targeted/regenerate-manifest-only.md`: trigger = Leaf 4 anatomy changed; inputs = persona + anatomy + chosen design system + output path; scripts = `emit-image-manifest`, `emit-helper-prompt`, `seed-page-folders`; files touched = manifest, helper prompt, `.gitkeep` set. Referenced scripts are implemented and verified by the leaf harness.

### M. Acceptance harness

- [x] `test/pipeline-contract.test.js`: full skill twice with identical inputs → byte-identical SVGs, helper prompt, seeded folders, and manifest.
- [x] `test/golden-fixtures/`: sample subset with documented sampling strategy in `test/README.md`. Composition fixtures and full generator behavior are covered by the leaf harness.
- [x] `test/pipeline-contract.test.js`: imports the Leaf 4 page-kind snapshot from `lib/build-image-model.mjs`; asserts `data/page-kind-slot-rules.json` covers exactly those kinds — fail on extras or omissions.
- [x] `test/pipeline-contract.test.js`: every helper-prompt drop path is in the manifest and vice versa.
- [x] `test/pipeline-contract.test.js`: every emitted SVG passes the four portability assertions — no `<script>`, no `xlink:href`/`href` to external URLs, no `@font-face` rules referencing remote URLs, no `data:image/...` embedded raster.
- [x] `test/pipeline-contract.test.js`: synthetic 10-site sample → 10 distinct logo+background combinations.
- [x] `test/pipeline-contract.test.js`: synthetic 10-site sample → no single background family exceeds 30% occurrence.
- [x] `test/pipeline-contract.test.js`: simulates an existing manifest with stale shared-library version data; asserts bootstrap halts with `LIBRARY_VERSION_MISMATCH` before overwriting output.
- [x] `test/pipeline-contract.test.js`: simulates a `_compatible_anatomy_schema_version` mismatch; asserts halt with `ANATOMY_SCHEMA_DRIFT`.
- [x] `test/missing-version-json.test.js`: simulates absence of either `version.json`; asserts build fails.

### N. Verification and end-to-end

- [x] Run `bun run skills:scan` and `bun run hooks:typecheck`. All pass. Reverified by Codex on 2026-05-05.
- [x] Run `bun run framework:verify`. Chain passes (`hooks:verify`, workspace-paths test, `contracts:verify`, `skills:scan`, `integrations:verify`). Reverified by Codex on 2026-05-05 with pre-existing `test-audit-backlink-portfolio` contract warnings and exit 0.
- [x] Run the full leaf-specific harness via `bun test/<file>` per file. Recorded 24 pass, 0 fail in the Addendum Log after targeted dispatch coverage was added.
- [x] End-to-end fixture run on a sample persona + tokens + anatomy → complete `06-images/` folder. Re-run end-to-end → byte-identical output. Verified by `pipeline-contract.test.js`.
- [x] Update `## Addendum Log` with build completion timestamp and harness pass output reference. Final coordination commit hashes are owned by separate workspaces per user clarification on 2026-05-05.

## Acceptance Criteria

1. Given a persona handoff, design tokens, and site anatomy, the skill writes `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, `06-images/helper-prompt.md`, `06-images/image-manifest.json`, and one `.gitkeep` per page slug.
2. Re-running the skill on the same inputs produces byte-identical SVGs and a byte-identical manifest.
3. The image manifest validates against `image-manifest.schema.json`.
4. The page-kind enum in `data/page-kind-slot-rules.json` matches Leaf 4's emitted enum exactly (verified by `slot-rules-vs-leaf4-anatomy.test`; fails on extras or omissions).
5. The helper prompt is self-contained: an operator can populate every slot using only the prompt + the dropped paths, with no further questions.
6. Every slot listed in the manifest has a corresponding instruction in the helper prompt, and vice versa (no drift).
7. SVG logo and background render at hero (1200×600), section (800×400), and thumbnail (200×100) sizes without artifacts.
8. Every emitted SVG passes the portability assertions: no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster.
9. Synthetic 10-site sample shows 10 distinct logo+background combinations.
10. Synthetic 10-site sample shows no single background family exceeding 30% occurrence.
11. EXIF strip command in helper prompt is ExifTool 12+ canonical with ImageMagick 7+ as the only named alternate. No `xattr -c`, no Preview, no PowerShell.
12. Manifest records `_library_version` for both shared libraries; resume halts with `LIBRARY_VERSION_MISMATCH` on drift.
13. `data/page-kind-slot-rules.json` records `_compatible_anatomy_schema_version`; resume halts with `ANATOMY_SCHEMA_DRIFT` on drift.
14. Tolerance defaults pinned in manifest schema: `aspect_tolerance_pct: 2`, `dimensions_tolerance_pct: 5`. Per-slot override available.
15. `bun run skills:scan`, `bun run hooks:typecheck`, and `bun run framework:verify` all pass without skill-specific suppressions.

## Done Means

- The skill folder ships at `.claude/skills/design-bootstrap-image-slots/` with all scripts, schemas, data files, kit templates, subroutines, and tests in place.
- The shared libraries ship at `.claude/shared/logo-templates/` (with `_lib/` primitives, 4 composition variants, 8 family generators × 2 temperaments, and `version.json`) and `.claude/shared/background-patterns/` (with 6 pattern families and `version.json`) plus per-family fixture tests.
- The cross-skill convention note is appended to `.claude/skills/_shared/common-boilerplate.md`.
- The `meta-create-skill` handoff JSON ships at `.spec/orchestrator/handoffs/design-bootstrap-image-slots.json`.
- The acceptance harness passes end-to-end on a sample persona + tokens + anatomy.
- A sample run on a single fixture produces a complete `06-images/` folder identical across two consecutive invocations.
- Leaf 9's planning brief is updated to consume `06-images/image-manifest.json`; final merge evidence is owned by a separate workspace.
- Leaves 4, 7, 9, and 17 reference this skill's manifest as the verified contract surface in their next planning passes.
- The issue is promoted `I-ready` -> `C-ready` after local implementation verification and QA pass are clean; final sibling coordination evidence is owned by separate workspaces.

## Review Addendum

- Last review date: 2026-05-05
- Checked by agent: Claude
- Checker LLM: Opus 4.7
- Addendum authored by: Claude
- Issue state: D-merge-image-folder-bootstrap
- Summary: Independent re-check confirms all three prior C-fix findings are resolved. `runBootstrapFromHandoff` (`scripts/run-bootstrap.mjs:29-48`) now branches on `handoff.subroutines`, dispatches `targeted/regenerate-svg-only` to `writeSvgOutputs` and `targeted/regenerate-manifest-only` to `writeManifestOutputs`, and pre-validates the entire target list with `assertKnownSubroutines` so unknown targets HALT with `UNKNOWN_SUBROUTINE` before any write. `loadHandoff` now returns `{inputs, subroutines: handoff.subroutines ?? []}` and rejects non-array `subroutines` with `INVALID_HANDOFF`. Documented input contracts for `regenerate-manifest-only` are aligned across `SKILL.md:47`, `kit/quickref.md:30-38`, and `subroutines/targeted/regenerate-manifest-only.md:6-18` (all four inputs listed). `pipeline-contract.test.js:279-357` adds the dispatch coverage gap: svg-only leaves manifest+helper+page-folders byte-unchanged when tokens change, manifest-only leaves SVGs byte-unchanged, unknown-target HALT leaves all outputs byte-unchanged, and full-bootstrap continues to pass. Issue is merge-ready.

### Fix Checklist
- [x] No findings. Merge-ready after re-check.
  - [x] Full leaf harness passed: 24 pass, 0 fail across 8 files (Bun 1.3.4).
  - [x] `bun run skills:scan` passed: compliant=30, failures=0, regressions=0.
  - [x] `bun run hooks:typecheck` passed.
  - [x] `bun run framework:verify` passed (`integrations: ok`) with only pre-existing `test-audit-backlink-portfolio` contract warnings.
  - [x] Targeted dispatch contract verified: svg-only, manifest-only, full-bootstrap, and unknown-target HALT paths all exercised by `pipeline-contract.test.js`.

## Addendum Log

- 2026-05-05: Initial implementation plan drafted as a placeholder during issue creation.
- 2026-05-05: Claude wrote independent implementation position with three concessions to planning-locked decisions, six implementation-binding details Codex did not name, and a 55-item file-by-file checklist. Did not read `implementation/codex.md`.
- 2026-05-05: Codex wrote independent implementation position with seven risks, a 16-item checklist, and a complete-with-plain-aesthetics simpler-alternative framing. Did not read `implementation/claude.md`.
- 2026-05-05: Codex wrote owned rebuttal addendum endorsing Claude's three concessions on planning locks (`.claude/shared/`, `.mjs`, handoff path), accepting `version.json`, `ANATOMY_SCHEMA_DRIFT`, Leaf 7 as third gate, and the four extra implementation risks; pushing back on the over-broad coordination block framing.
- 2026-05-05: Claude wrote owned rebuttal addendum conceding the three planning-lock contradictions (`.claude/shared/`, `.mjs`, handoff path) and defending six implementation-binding details (Leaf 7 third gate, `ANATOMY_SCHEMA_DRIFT` halt class, `version.json` source-of-truth, six order-of-operations rules, four risks Codex did not name, anatomy-schema-drift harness test); folding in two Codex sharpenings (verification command set, simpler-alternative framing).
- 2026-05-05: Claude wrote owned rebuttal-of-rebuttal addendum at user request locking seven convergence items, conceding the over-broad coordination-block framing in favor of a workstream-level gate table, and resolving the deferred `.ts`-vs-`.mjs` question with repo evidence (`"type": "commonjs"`; no `tsconfig.skills.json`; existing skill scripts predominantly `.js`).
- 2026-05-05: Codex wrote owned rebuttal-of-rebuttal addendum confirming Claude's concessions, accepting all of Claude's sharpenings (`version.json`, `ANATOMY_SCHEMA_DRIFT`, Leaf 7 third gate, four risks, prompt-components four-table shape, fixture sampling, six order-of-operations rules), and adjusting the wording on rule 6 to "cross-leaf coordination addenda before slot-rules and token-consuming generator authoring" (rather than family-generator-only authoring) to also cover background pattern generators that consume tokens.
- 2026-05-05: Synthesis pass rewrote `implementation/plan.md` into one current execution brief. All implementation decisions are closed. The cross-skill convention note distinguishing `.claude/shared/<library>/` from `.claude/skills/_shared/` ships as part of this leaf's deliverables to prevent future-leaf drift on the new top-level shared bucket. Workstream-level gates: Leaf 4 enum freeze gates slot-rules + manifest/helper emitters + page-folder seeder; Leaf 7 token-shape freeze gates token-consuming generators + model builder + SVG generator scripts; Leaf 9 manifest-path coordination addendum merge gates the end-to-end fixture pass and the `I-ready` → `C-ready` promotion.
- 2026-05-05: User approved the synthesis. Promoted issue `I-synth` → `I-ready` in both the active worktree and the main checkout. The Leaf 9 manifest-path coordination addendum is still required before the end-to-end fixture pass and the `I-ready` → `C-ready` promotion; that gate moves with the workflow rather than blocking the synthesis-approval signal. Refined plan language so all I-ready/C-ready boundaries reference the addendum at the C-ready transition only.
- 2026-05-05: Codex QA reviewer performed a partial implementation review. Reverified `bun test ./.claude/skills/design-bootstrap-image-slots/test/primitives.test.js ./.claude/skills/design-bootstrap-image-slots/test/scaffold.test.js ./.claude/skills/design-bootstrap-image-slots/test/schema-and-data.test.js ./.claude/skills/design-bootstrap-image-slots/test/compositions.test.js` (11 pass, 0 fail), `bun run skills:scan` (pass), `bun run hooks:typecheck` (pass), and `bun run framework:verify` (pass with pre-existing `test-audit-backlink-portfolio` contract warnings). Left Leaf 4, Leaf 7, and Leaf 9 deliverables unchecked/blocked; recorded required fixes for quickref command parity, ungated harness scaffolding, and meta-create-skill execution evidence. No issue-root promotion performed.
- 2026-05-05: Codex fixed the QA-flagged ungated scaffold issues: quickref now runs the actual `.test.js` harness files; `manifest-validator.test.js` covers malformed-manifest named errors; fixture-loader/golden-file helpers and sample golden fixtures exist; `test/README.md` documents the sampling strategy; `missing-version-json.test.js` covers missing shared-library version files. Reverified the expanded seven-file harness (15 pass, 0 fail). The meta-create-skill execution log remains absent, so those evidence-only checklist items stay unchecked.
- 2026-05-05: Codex resolved the implementation blockers against the current sibling planning snapshots: Leaf 9 planning now consumes `06-images/image-manifest.json`; `data/page-kind-slot-rules.json` pins the Leaf 4 page-kind snapshot and anatomy schema version `0.1.0`; token-consuming logo/background/model/generator scripts use the Leaf 7 `chosen_ds_slug` plus `tokens.colors` shape; `pipeline-contract.test.js` verifies full-bootstrap byte determinism, manifest/helper drop-path parity, SVG portability, slot-rule parity, anatomy-schema drift, 10-site uniqueness, and background dominance. Reverified the full eight-file harness (20 pass, 0 fail). At that time, promotion was held for final sibling-leaf commit hashes and meta-create-skill execution evidence; the 2026-05-05 user clarification later externalized those evidence items.
- 2026-05-05: Codex resolved QA's executable contract findings. `run-bootstrap.mjs` now supports handoff-path execution through `loadHandoff`; `load-model.mjs` validates required input paths, missing/malformed handoffs, Leaf 7 token shape, previous-manifest library versions, and named halt modes before output is written. `pipeline-contract.test.js` now validates the generated manifest against the schema file, checks stable SVG viewboxes at hero/section/thumbnail render sizes, asserts `LIBRARY_VERSION_MISMATCH`, and asserts named invalid-handoff/missing-input/token-shape halts. `schema-validator.mjs` now checks required/additional/const/enum/type/string/number/array constraints plus nested library-version, dimensions, and safe-area objects. Reverified the full eight-file harness (23 pass, 0 fail). At that time, promotion was held for final sibling-leaf commit hashes and meta-create-skill execution evidence; the 2026-05-05 user clarification later externalized those evidence items.
- 2026-05-05: User clarified that final sibling-leaf commit-hash evidence and `meta-create-skill` execution evidence will be handled in separate workspaces. Codex updated this implementation plan so those external evidence items no longer block this worktree's `C-ready` promotion. Local implementation readiness remains covered by the 23-test leaf harness, `skills:scan`, `hooks:typecheck`, `framework:verify`, and the mandatory QA pass.
- 2026-05-05: Codex promoted the issue root from `I-ready-image-folder-bootstrap` to `C-ready-image-folder-bootstrap` in both the active worktree and the main checkout after verifying exactly one same-slug root existed in the active filesystem, main filesystem, and active git index. Mandatory QA cleared promotion with only stale wording nits, which were fixed before the rename.
- 2026-05-05: Checked by agent: Codex; Checker LLM: GPT-5; Addendum authored by: Codex. Review found that `runBootstrapFromHandoff` ignores non-empty `handoff.subroutines` and always calls the full bootstrap. This violates the targeted subroutine contract in `SKILL.md`, `kit/quickref.md`, and `subroutines/targeted/*`. Review result: move `C-ready-image-folder-bootstrap` to `C-fix-image-folder-bootstrap`.
- 2026-05-05: Re-check by agent: Claude; Checker LLM: Opus 4.7; Addendum authored by: Claude. `scripts/run-bootstrap.mjs:19-22` is unchanged: `runBootstrapFromHandoff` still calls `runBootstrap` unconditionally with no inspection of `handoff.subroutines`. No new test exercises the dispatch contract — `pipeline-contract.test.js:240` still calls `runBootstrapFromHandoff` only with the full-bootstrap shape. Documented input contracts for `targeted/regenerate-manifest-only` (`SKILL.md:47`, `kit/quickref.md:36`, `subroutines/targeted/regenerate-manifest-only.md:6-15`) list 3 inputs while `loadHandoff` requires 4 — that mismatch will HALT the documented manifest-only contract before any dispatch logic runs. Baseline harness (8 files, 23 pass, 0 fail), `skills:scan` (compliant=30, failures=0), `hooks:typecheck`, and `framework:verify` (integrations: ok) all pass on the unchanged code. Drift reconciled: worktree filesystem already at `C-fix`; staged the worktree index and synced the main checkout from `I-ready` to `C-fix` so both checkouts now have exactly one canonical root for the slug. Issue remains `C-fix-image-folder-bootstrap`.
- 2026-05-05: Codex mandatory QA reviewer pass found the C-fix implementation clean. `runBootstrapFromHandoff` dispatches non-empty `handoff.subroutines` exactly, prevalidates the full target list with `assertKnownSubroutines`, preserves untouched output groups for SVG-only and manifest-only runs, and halts mixed known+unknown target lists with `HALT: UNKNOWN_SUBROUTINE` before changing output. Manifest-only documentation now consistently requires `chosen_design_system_path` in `SKILL.md`, `kit/quickref.md`, and `subroutines/targeted/regenerate-manifest-only.md`. Verified locally with `bun test ./.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` (9 pass, 0 fail); accepted prior same-pass evidence for the full eight-file harness (24 pass, 0 fail), `skills:scan`, `hooks:typecheck`, and `framework:verify` exit 0 with pre-existing `test-audit-backlink-portfolio` warnings.
- 2026-05-05: Codex promoted the issue back to `C-ready-image-folder-bootstrap` after the C-fix targeted dispatch implementation, final verification (`24 pass, 0 fail`, `skills:scan`, `hooks:typecheck`, `framework:verify`), and mandatory QA reviewer pass were clean.
- 2026-05-05: Checked by agent: Codex; Checker LLM: GPT-5; Addendum authored by: Codex. Contract review found no remaining findings. Reverified the full eight-file leaf harness (24 pass, 0 fail), `skills:scan` (30 compliant, 0 failures), `hooks:typecheck`, and `framework:verify` (exit 0 with only pre-existing `test-audit-backlink-portfolio` contract warnings). Review result: move `C-ready-image-folder-bootstrap` to `D-merge-image-folder-bootstrap`.
- 2026-05-05: Re-check by agent: Claude; Checker LLM: Opus 4.7; Addendum authored by: Claude. Confirmed all three prior C-fix findings now resolved in code: `runBootstrapFromHandoff` (`scripts/run-bootstrap.mjs:29-48`) dispatches non-empty `handoff.subroutines` exactly to `writeSvgOutputs` or `writeManifestOutputs`, pre-validates the target list with `assertKnownSubroutines`, and HALTs `UNKNOWN_SUBROUTINE` before any write; `loadHandoff` returns `{inputs, subroutines}` and validates the array shape; manifest-only input contract aligns across `SKILL.md`, `kit/quickref.md`, and `subroutines/targeted/regenerate-manifest-only.md` on the four-input set; `pipeline-contract.test.js:279-357` covers svg-only/manifest-only/unknown-target/full-bootstrap dispatch paths with byte-unchanged assertions on the non-targeted output groups. Reverified independently: full eight-file harness (24 pass, 0 fail), `skills:scan` (compliant=30, failures=0), `hooks:typecheck` clean, `framework:verify` clean (`integrations: ok`). Worktree filesystem and index already at `D-merge-image-folder-bootstrap`; main filesystem at `D-merge` with index drifted at `C-fix`. Reconciled main index via `git add -A -- C-fix-... D-merge-...` so main filesystem and index agree on the canonical `D-merge-image-folder-bootstrap` root. Review result: keep at `D-merge-image-folder-bootstrap`; merge-ready.

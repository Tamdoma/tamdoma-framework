# Planning — Image Folder Bootstrap & Helper Prompt

## User Intent Snapshot

- **Requested change**: Define the per-site `06-images/` bootstrap skill that emits a deterministic SVG logo, deterministic SVG background, a deterministic SVG OG-card visual reference, a self-contained `helper-prompt.md` operator brief, and a machine-readable image manifest the build-phase verifier consumes — so each minisite ships with a per-site visual identity that is footprint-resistant and the operator knows exactly which raster files to drop where.
- **Outcome sought**: A new sibling skill (`design-bootstrap-image-slots`, sibling to `design-create-design-system`) that, given a persona handoff plus chosen design tokens plus the page anatomy from Leaf 4, writes `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, `06-images/helper-prompt.md`, `06-images/image-manifest.json`, and one `06-images/pages/<slug>/.gitkeep` per page slug — fully deterministic on the same inputs, no rasterization performed by the framework.
- **Why this matters now**: The image folder is the only operator-touched surface on a satellite site. If the helper prompt is incomplete the operator drops the wrong files and Leaf 9 (`pbn-quality-audit`) halts the network. If the logo and background are LLM-emitted they are non-reproducible on resume, breaking Leaf 1's byte-determinism contract. If the manifest does not match Leaf 4's page-kind enum the verifier cannot key its checks against the right slots. Pinning all four contracts (SVG generation strategy, manifest schema, slot rules, EXIF policy) in the planning brief prevents three downstream rebuilds.
- **Constraints and exclusions**: No raster generation in v1 (operator brings rasters by any means, including for OG cards). No external SVG-generation API. No persona discovery — persona is fully resolved upstream. No style decisions — all styling derives from `chosen-ds.json` tokens (Leaf 7). No verification of operator-dropped rasters (that is Leaf 9's audit job). No multi-mode lifecycle — this skill bootstraps once per site; verification is a separate skill.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Tunable values live in data files; contract surfaces and invariants live in this brief.
- **Decision trigger**: Synthesis is complete. Both consultants converge on every load-bearing decision. Implementation may proceed once the user approves this brief and the Leaf 9 manifest-path coordination is filed against Leaf 9's planning brief.

## Scope

**In scope:**

1. New skill folder `.claude/skills/design-bootstrap-image-slots/` with `SKILL.md`, deterministic SVG generators, image-manifest schema, helper-prompt template, slot-rules data, weights data, prompt-components data, and acceptance harness.
2. SVG logo generation pipeline: persona archetype + temperament + design tokens → composition variant + family generator + within-family parameter selection → final SVG written to `06-images/logo.svg`. Render-path floor: 8 archetype families × 2 temperament styles × 4 composition variants = 64 deterministic render paths via shared composition primitives (not 64 hand-authored files).
3. SVG background generation pipeline: design tokens → weighted family selection → within-family parameter selection → SVG written to `06-images/background.svg`. ≥6 pattern families with deterministic weighted distribution that under-weights high-distinctiveness families.
4. SVG OG-card visual reference: deterministic site-level template at `06-images/og-card-template.svg`. The manifest's per-page `og_card` slot is the audit contract; the SVG is a starting-point reference the operator may use or replace with their own pipeline.
5. Per-page-kind image-slot rules table covering Leaf 4's exact page-kind enum.
6. `06-images/image-manifest.json` schema (JSON Schema draft 2020-12, `additionalProperties: false`, `_schema_version`, `_library_version` for both shared libraries, `aspect_tolerance_pct` default 2%, `dimensions_tolerance_pct` default 5%, `exif_required: stripped`).
7. `06-images/helper-prompt.md` template: human-readable brief listing every required raster with slot, aspect ratio, target dimensions, descriptive prompt seeded deterministically from persona archetype + page kind + geo + design-system slug, drop path, ExifTool-canonical EXIF strip command, format preference per slot type, non-conforming-raster failure-mode statement.
8. Per-page-slug `06-images/pages/<slug>/.gitkeep` emission so the operator filesystem layout matches the manifest exactly.
9. Logo-template library at `.claude/shared/logo-templates/` with `_lib/` composition primitive layer (SVG string builders, geometric primitives, text rendering helpers, alignment helpers) imported by every family generator.
10. Background-pattern library at `.claude/shared/background-patterns/` with within-family parameter axes.
11. Skill-local data files: `data/page-kind-slot-rules.json`, `data/background-pattern-weights.json`, `data/prompt-components.json`, `data/parameter-axis-vocabulary.json`.
12. Determinism contract: re-running the skill on the same persona + design tokens + anatomy produces byte-identical SVGs and identical manifest. Resume halts with `LIBRARY_VERSION_MISMATCH` if either shared library version drifted from the manifest record.
13. Two targeted subroutines: `targeted/regenerate-svg-only` (design tokens changed, manifest stays) and `targeted/regenerate-manifest-only` (Leaf 4 anatomy changed, SVGs stay).
14. Acceptance harness under `test/`: golden-file fixtures, 10-site uniqueness check on logo+background combinations, manifest-vs-helper-prompt drift detection, determinism check, background-family dominance test (max 30% on a synthetic 10-site sample).

**Out of scope:**

- Raster image generation (operator's job, framework explicitly opts out per seed line 304). Includes OG card rasters.
- EXIF stripping verification (Leaf 9 owns the verifier; this leaf emits the contract).
- Logo originality / trademark conflict checks (operator responsibility; documented in helper prompt).
- Image quality scoring (out of v1 scope; Leaf 9 audits presence + format + dimensions + EXIF only).
- Drip-content image refresh (Leaf 15 may extend this skill later; v1 is single-shot).
- Cross-site image-similarity checks (Leaf 9's job to detect reused logos/backgrounds across the network).
- Windows PowerShell, macOS Preview, and other platform-convenience EXIF commands until implementation verifies them against fixture rasters that Leaf 9 accepts.

## Non-Goals

- Do not extend `design-create-design-system` with SVG generation. Its surface is brand tokens; SVG asset emission is a separate concern.
- Do not call any external image API (Unsplash, Pexels, Stable Diffusion HTTP, etc.) — kills determinism and adds an external dependency.
- Do not LLM-emit the final SVGs — kills byte-determinism on resume. (LLM-free is non-negotiable; the SVGs are programmatic.)
- Do not enforce raster format choice — the manifest specifies preference; the audit (Leaf 9) checks acceptable formats.
- Do not make the logo or background dependent on the page slug — they are per-site assets, identical across all pages of one site.
- Do not embed bitmap data in the emitted SVGs (no base64-encoded raster) — keeps SVGs hand-inspectable and small.
- Do not include `@font-face` rules or any remote font/image references in the emitted SVGs. Wordmark logos must use system-stack font families or `<path>` glyph outlines.
- Do not pin tunable values (background ratios, axis bucket counts) in this prose if they belong in data files. Contract surfaces stay in the brief; tunables live in `data/`.

## Deliverables

1. **Skill folder** at `.claude/skills/design-bootstrap-image-slots/` with `SKILL.md` declaring `workspace: seo`, `output_scope: workspace`, `disable-model-invocation: true`, handoff-v1 inputs, deterministic execution contract.
2. **Logo generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs`.
3. **Background generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-background.mjs`.
4. **OG-card-template generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-og-card-template.mjs`.
5. **Manifest emitter** at `.claude/skills/design-bootstrap-image-slots/scripts/emit-image-manifest.mjs`.
6. **Helper-prompt emitter** at `.claude/skills/design-bootstrap-image-slots/scripts/emit-helper-prompt.mjs`.
7. **Page-folder seeder** at `.claude/skills/design-bootstrap-image-slots/scripts/seed-page-folders.mjs`.
8. **Shared image-model builder** at `.claude/skills/design-bootstrap-image-slots/lib/build-image-model.mjs` — single in-memory model consumed by both the manifest emitter and the helper-prompt emitter (no drift).
9. **JSON Schema** at `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`.
10. **Slot-rules data** at `.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json` with `_compatible_anatomy_schema_version` for Leaf 4 enum drift detection.
11. **Background-pattern weights data** at `.claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json` (skill-local; tunable; under-weights high-distinctiveness families).
12. **Prompt-components data** at `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json` (skill-local; feeds helper-prompt slot descriptions; not hoisted to shared until a second leaf consumes the same components).
13. **Parameter-axis vocabulary** at `.claude/skills/design-bootstrap-image-slots/data/parameter-axis-vocabulary.json` declaring the union of named axes and bucket cardinalities; each family generator declares which axes it `supports`.
14. **Logo-template library** at `.claude/shared/logo-templates/` with:
    - `_lib/` composition primitives (SVG string builders, geometric primitives, text rendering helpers, alignment helpers) imported by every family generator.
    - 8 family generators × 2 temperament styles, plus 4 named composition variants implemented as shared primitives: `wordmark-stacked`, `wordmark-inline`, `roundel-with-monogram`, `roundel-icon-only`. 64 render paths via the cartesian product, not 64 files.
15. **Background-pattern library** at `.claude/shared/background-patterns/` with ≥6 pattern families (`dot_grid`, `diagonal_lines`, `subtle_noise`, `topographic`, `radial_fade`, `solid_with_accent_band`).
16. **Helper-prompt template** at `.claude/skills/design-bootstrap-image-slots/kit/helper-prompt-template.md` with placeholder slots, ExifTool-canonical EXIF strip command, format guidance, non-conforming raster failure-mode statement.
17. **Acceptance harness** at `.claude/skills/design-bootstrap-image-slots/test/`.
18. **Two targeted subroutines** under `.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only/` and `.../regenerate-manifest-only/`.

## Inputs Reviewed

1. Seed parent issue at `issues/P-draft-seo-satellite-network-blueprint.md` lines 296-304 (image-folder & helper-prompt convention), lines 465-474 (Leaf 6 spec), line 294 (EXIF risk-register entry), line 385 (image-slot quality gate), line 396 (halt-on-failure contract).
2. Per-site filesystem structure at seed lines 230-241 (`06-images/` folder layout).
3. Existing skill `design-create-design-system` at `.claude/skills/design-create-design-system/SKILL.md` — confirmed it owns no SVG conventions; SVG asset generation is genuinely net-new.
4. Existing `design-create-design-system` subroutine inventory — none cover image-slot bootstrap.
5. Sibling Leaf 2 (`P-draft-persona-generator`) plan: persona ships `archetype` (8 base × 3 temperaments) and `voice_seed`.
6. Sibling Leaf 4 (`P-draft-randomize-page-anatomy`) plan: page anatomy ships `pages[].slug` and `pages[].kind`. The slot-rules table here references exactly Leaf 4's enum.
7. Sibling Leaf 7 (`P-draft-design-system-picker-from-pool`) seed spec at lines 476-485: design picker outputs `05-design-system/chosen-ds.json`.
8. Sibling Leaf 9 (`P-draft-pbn-quality-audit`) planning brief: audit consumes the image manifest. The Leaf 9 brief currently references `06-images/manifest.json`; this leaf canonicalizes `06-images/image-manifest.json` and a coordination addendum will be filed against Leaf 9.
9. `SERIES.md` Skill Creation Standard: skill shell + SKILL.md + scripts/.gitkeep + kit/quickref.md template-stub generated by `meta-create-skill`; direct-author only the post-generation enrichment files.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `design-bootstrap-image-slots/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The SVG generators, manifest emitter, helper-prompt template, page-folder seeder, schemas, slot-rules table, weights data, prompt components data, axis-vocabulary data, and shared template/pattern libraries are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `design-bootstrap-image-slots`
- **description** (40-80 words): "Generates per-site programmatic SVG logo + background + OG-card visual reference, the per-site image manifest, the helper prompt, and per-page-slug `.gitkeep` markers for satellite-network sites. Hash-seeded from persona archetype + temperament + design tokens + page anatomy. Produces 64 deterministic logo render paths (8 archetype families × 2 temperaments × 4 composition variants) plus 6+ weighted background pattern families. Manifest is the audit contract; helper prompt is operator-facing only."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs (persona, design tokens, anatomy); resolve per-site PRNG `sha256(persona.id|niche|geography|design_system.slug|seed):image-bootstrap:v1`; render logo via family + composition variant + within-family supported axes from `.claude/shared/logo-templates/`; render background via weighted family selection + within-family supported axes from `.claude/shared/background-patterns/`; render OG-card visual reference; build single in-memory image-slot model from `data/page-kind-slot-rules.json` + anatomy + slot defaults; emit `image-manifest.json` (machine-readable contract); emit `helper-prompt.md` (operator-facing) from the same model; seed `pages/<slug>/.gitkeep` per page; record `_library_version` for both shared libraries; write artifacts and execution log.
- **validation-checks** (distilled from Acceptance Criteria): byte-determinism on the same input tuple; manifest-to-helper-prompt drift is zero; all 64 logo render paths exercise their declared `supports` axes without artifacts; pairwise logo+background uniqueness on a synthetic 10-site sample; ≥6 background pattern families present; no single background family exceeds 30% on a synthetic 10-site sample; library-version mismatch halts on resume; `data/page-kind-slot-rules.json` `_compatible_anatomy_schema_version` matches Leaf 4's emitted schema version; emitted SVGs contain no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster.
- **subroutines**: `targeted/regenerate-svg-only` (re-emit SVGs after design tokens change; manifest stays) and `targeted/regenerate-manifest-only` (re-emit manifest + `.gitkeep` markers after Leaf 4 anatomy changes; SVGs stay). `targeted/` is a recognized partition; no `_shared/subroutines/README.md` update required.

### Direct-authored enrichment files (post-generation edits)

- 7 generator + emitter scripts under `scripts/` plus the shared `lib/build-image-model.mjs`.
- `schemas/image-manifest.schema.json` — JSON Schema, draft 2020-12, strict.
- `data/page-kind-slot-rules.json` — per-page-kind slot table with `_compatible_anatomy_schema_version`.
- `data/background-pattern-weights.json` — initial weighted distribution; under-weights high-distinctiveness families.
- `data/prompt-components.json` — descriptive-prompt component table keyed by archetype + page-kind + geo + design-system slug.
- `data/parameter-axis-vocabulary.json` — named axes and bucket cardinalities; each family/composition declares supported subset.
- `kit/helper-prompt-template.md` — operator brief with ExifTool-canonical EXIF strip command, format guidance, non-conforming raster failure-mode statement.
- Shared library at `.claude/shared/logo-templates/_lib/` — composition primitives.
- Shared library at `.claude/shared/logo-templates/<archetype-family>.mjs` — 8 family generators × 2 temperament styles, importing the 4 composition variants from `_lib/`.
- Shared library at `.claude/shared/background-patterns/<pattern-family>.mjs` — 6+ pattern families.
- Acceptance harness under `test/`.
- `kit/quickref.md` template-stub filled with per-site invocation, EXIF strip reference, slot-rules quickref, Leaf 9 audit-contract reference, Leaf 4 page-kind enum coordination.

### Cross-skill considerations

- Page-kind enum is a cross-leaf invariant shared with Leaf 4 (lockstep at synthesis); `_compatible_anatomy_schema_version` is the runtime drift check.
- Manifest schema is consumed by Leaf 9 audit. Leaf 9's planning brief currently references `06-images/manifest.json`; coordinate to `06-images/image-manifest.json` once. Filed against Leaf 9 as a hard precondition.
- Shared libraries at `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` may be reused by Leaves 13 (status report), 14 (operator-tooling DS bootstrap), and 15 (drip-content cadence). Hoist decision is intentional.
- `data/prompt-components.json` stays skill-local until a second leaf consumes the same components. Hoist later if and when proven.
- Persona archetype + temperament dimensions inherited from Leaf 2 (lockstep at synthesis).
- Design tokens inherited from Leaf 7's `chosen-ds.json` (consumed at run time).
- No existing-skill extensions: `design-create-design-system` is left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned-skill template applies given the `subroutines` array); verify the generated folder; direct-author the shared `_lib/` composition primitives FIRST (the family generators import from them); direct-author the family generators and pattern generators; direct-author schemas, data files, scripts, helper-prompt template, and harness; fill the quickref stub; run framework verification; coordinate the page-kind enum lock with Leaf 4 and the manifest path/schema with Leaf 9 in the implementation log.

## Findings

1. **SVG generation is programmatic; LLM emission is incompatible with byte-determinism.** Leaf 1's halt-on-failure contract requires byte-deterministic re-generation on resume. LLM SVG drifts across temperatures and model revisions. Programmatic template emission (TypeScript functions reading persona archetype + tokens, returning a string) is byte-deterministic given the same inputs. Trade aesthetic ceiling for reproducibility — non-negotiable.
2. **The manifest is the contract surface; the helper prompt is operator convenience.** Both come from a single in-memory model (`lib/build-image-model.mjs`) so they cannot drift. Leaf 9 reads only the manifest.
3. **Per-page-kind slot rules live as data, keyed by Leaf 4's enum.** A single `data/page-kind-slot-rules.json` keeps the contract auditable and reusable. Drift between Leaf 4 and Leaf 6 means the audit cannot route slot expectations.
4. **Page-kind enum is inherited from Leaf 4, not redeclared.** The slot-rules data file references Leaf 4's exact 14 unique page-kinds and records `_compatible_anatomy_schema_version` for runtime drift detection.
5. **Logo math: 64 deterministic render paths via shared composition primitives.** 8 archetype families × 2 temperament styles × 4 composition variants. Composition variants (`wordmark-stacked`, `wordmark-inline`, `roundel-with-monogram`, `roundel-icon-only`) live as shared primitives in `_lib/`, not as 64 hand-authored files. Pairwise-collision probability on a synthetic 10-site sample falls below 1%.
6. **Within-family parameters are an axis vocabulary, not a flat matrix.** Each family/composition declares a `supports: [...]` subset of the named axis vocabulary. A `roundel-icon-only` composition has no typography to weight; a `radial_fade` background has no diagonal angle. Brief pins minimum within-family variation: any family must support ≥3 deterministic axes from the vocabulary, with composition-variant selection counted as one axis. Bucket counts live in `data/parameter-axis-vocabulary.json`.
7. **Background pattern selection is deterministic and weighted, not uniform.** 6 families minimum; `data/background-pattern-weights.json` carries the initial distribution. High-distinctiveness families (e.g., `solid_with_accent_band`) are under-weighted; low-distinctiveness families (e.g., `subtle_noise`) are over-weighted. Harness verifies no single family exceeds 30% on a synthetic 10-site sample.
8. **OG-card workflow: site-level visual reference + per-page operator-rasterized slot.** The skill emits one `og-card-template.svg` per site as a starting-point reference. Per-page OG rasters are normal manifest slots like hero/inline_1. Operator may use the template, may use Canva/Figma/AI-gen, may use anything that conforms to the manifest entry. This keeps operator burden symmetric across slot types.
9. **EXIF enforcement at Leaf 9; canonical strip command is ExifTool 12+.** This skill emits `exif_required: stripped` plus operator instructions. Leaf 9 verifies. The helper prompt names ExifTool 12+ canonical (verifier-aligned: same tool the audit uses) with `exiftool -all= -overwrite_original *.{webp,jpg,png}`; ImageMagick 7+ supported alternate with `magick mogrify -strip *.{webp,jpg,png}`. Unverified platform conveniences (Windows PowerShell, macOS Preview, `xattr -c`) are NOT named in the helper prompt; `xattr -c` clears macOS extended attributes only and does not strip embedded EXIF/XMP/IPTC.
10. **Format guidance is opinionated.** WebP primary for content rasters, JPG fallback when operator pipeline cannot produce WebP, PNG only when transparency is genuinely needed, JPG/PNG only for OG cards (Open Graph spec rejects WebP).
11. **`pages/<slug>/.gitkeep` is a real contract, not convenience.** Leaf 9's audit walks `06-images/pages/` to verify slot files. Missing folder = "skill failed to seed" (halt) vs. populated folder with missing files = "operator did not complete drop" (different halt class).
12. **Determinism contract extends batch-02's PRNG.** `sha256(persona.id|niche|geography|design_system.slug|seed):image-bootstrap:v1`. Manifest records `_library_version` for both shared libraries; resume halts with `LIBRARY_VERSION_MISMATCH` on drift.
13. **Shared libraries hoisted at `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`.** Leaves 13/14/15 are likely consumers. Skill-specific data (slot rules, weights, prompt components, axis vocabulary) stays skill-local.
14. **Non-conforming-raster failure mode is explicit halt at Leaf 9.** No silent downsample, no silent format conversion, no warn-only mode for format/EXIF/size mismatches. Tolerance breach within `aspect_tolerance_pct` (default 2%) and `dimensions_tolerance_pct` (default 5%) is accepted silently; breach beyond tolerance halts with manifest-quoting error.

## Decisions

All planning decisions are now closed. The synthesis recorded under `## Addendum Log` reflects the merge of Claude's and Codex's positions plus their two rebuttal rounds.

1. **SVG generation strategy:** programmatic-template emission via TypeScript modules in `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`. LLM-emit rejected (non-deterministic). LLM-emit-template-generator rejected (still non-deterministic across model versions).
2. **Logo render-path floor:** 64 (8 archetype families × 2 temperament styles × 4 composition variants), implemented as 8 family generators × 2 styles importing 4 named composition primitives from `_lib/`. Composition variants: `wordmark-stacked`, `wordmark-inline`, `roundel-with-monogram`, `roundel-icon-only`.
3. **Background-pattern library size:** 6 families minimum (`dot_grid`, `diagonal_lines`, `subtle_noise`, `topographic`, `radial_fade`, `solid_with_accent_band`). Selection is deterministic and weighted.
4. **Background-pattern weighting:** weights live in `data/background-pattern-weights.json`; high-distinctiveness families under-weighted; low-distinctiveness families over-weighted; harness enforces 30% max occurrence on a synthetic 10-site sample. Initial ratio is editable in data without re-opening planning.
5. **Within-family parameter axes:** axis vocabulary in `data/parameter-axis-vocabulary.json`. Logo axes named: `typography_weight` (4), `letterspacing` (3), `corner_radius` (4), `accent_geometry_orientation` (4), `monogram_icon_scale` (3). Background axes named: `pattern_density` (5), `accent_angle` (8), `opacity_tier` (3), `accent_color_role` (3). Each family generator declares `supports: [...]`. Minimum within-family variation: ≥3 axes per family, composition-variant counted as one.
6. **OG-card workflow:** site-level deterministic SVG visual reference at `06-images/og-card-template.svg`; per-page OG raster is a normal operator slot in the manifest with format `png` preferred / `jpg` fallback, dimensions 1200×630, text-safe-area metadata. Operator may use the template or use any pipeline that conforms to the manifest.
7. **Per-page-kind slot rules:**
   - `home`, `service`, `service_city`, `topn_list`, `provider_review`, `article`: hero + inline_1 + og_card
   - `about`, `comparison`, `topic_hub`, `blog_post`: hero + og_card
   - `contact`: og_card
8. **Manifest filename:** canonical `06-images/image-manifest.json`. Coordination addendum filed against Leaf 9 to rename from `06-images/manifest.json`. Hard precondition for implementation.
9. **Manifest schema additions:** `_schema_version`, `_library_version` (one entry per shared library), `aspect_tolerance_pct` (default 2%), `dimensions_tolerance_pct` (default 5%), `exif_required: stripped`, `text_safe_area` (only for og_card slots), per-slot `descriptive_prompt`, `format_preferred`, `format_fallback`.
10. **Tolerance halt-vs-warn behavior:** within-tolerance variation accepted silently by Leaf 9; beyond-tolerance breach halts with manifest-quoting error. Defaults pinned in schema; per-slot override available if a future slot needs tighter or looser bounds.
11. **EXIF enforcement boundary:** this leaf emits the contract; Leaf 9 verifies. Canonical strip command in helper prompt: ExifTool 12+ (`exiftool -all= -overwrite_original *.{webp,jpg,png}`). Supported alternate: ImageMagick 7+ (`magick mogrify -strip *.{webp,jpg,png}`). No other platform commands until implementation verifies them against fixture rasters.
12. **Non-conforming-raster failure mode:** Leaf 9 halts with manifest-quoting error citing the offending slot's manifest entry. No silent downsample, no silent format conversion.
13. **Raster format defaults:** hero/inline = WebP preferred, JPG fallback; og_card = PNG preferred, JPG fallback (no WebP — Open Graph scrapers inconsistent).
14. **Orchestrator chain:** Leaf 2 (persona) → Leaf 4 (anatomy) → Leaf 7 (design picker) → **Leaf 6 (this skill)** → operator drop → Leaf 9 (audit) → ... → Leaf 17 (orchestrator wires the chain).
15. **Subroutine surface:** two targeted subroutines — `targeted/regenerate-svg-only` (design tokens changed) and `targeted/regenerate-manifest-only` (Leaf 4 anatomy changed).
16. **Shared library hoist:** `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` for cross-skill reuse. `prompt-components.json` stays skill-local at `data/prompt-components.json`; hoist later if a second leaf consumes the same components.
17. **SVG portability assertions:** every emitted SVG contains no `<script>`, no `xlink:href` or `href` to external URLs, no `@font-face` rules referencing remote URLs, no `data:image/...` embedded raster. Wordmarks use system-stack `font-family` declarations or `<path>` glyph outlines.

## Detailed Checklist

### A. Skill scaffolding (meta-create-skill output)

- [ ] Compose `meta-create-skill` handoff JSON per Creation Path fields above.
- [ ] Spawn Task subagent invoking `meta-create-skill` with `output-type: artifact`, `subroutines: ["targeted/regenerate-svg-only", "targeted/regenerate-manifest-only"]`.
- [ ] Verify generated `SKILL.md` declares: `workspace: seo`, `output_scope: workspace`, `disable-model-invocation: true`, `model: opus`, `tools: Read, Write, Glob, Bash`, `argument-hint: "[handoff-json-path]"`.
- [ ] Verify the generated folder contains `subroutines/targeted/regenerate-svg-only/` and `subroutines/targeted/regenerate-manifest-only/`.

### B. Shared composition primitives FIRST

- [ ] Create `.claude/shared/logo-templates/_lib/` with: SVG string builders, geometric primitives (rounded-rect, polygon, circle), text rendering helpers (system-stack `font-family`, letter-spacing, weight), alignment helpers (centering, baseline grid).
- [ ] Implement the 4 named composition variants in `_lib/`: `wordmark-stacked`, `wordmark-inline`, `roundel-with-monogram`, `roundel-icon-only`.
- [ ] Per-primitive fixture tests: byte-identical output for the same parameter set.

### C. Logo family generators

- [ ] Create `.claude/shared/logo-templates/<archetype-family>.mjs` for 8 families (names mirror Leaf 2's archetype taxonomy — confirm at synthesis-lock time).
- [ ] Each generator exports `(tokens, hashSeed, compositionVariant) => svgString` and declares `supports: [<axis names from vocabulary>]`.
- [ ] Each generator supports two style variants (formal/playful) keyed by persona temperament.
- [ ] Each generator validates required tokens and halts with `MISSING_TOKEN` if absent.
- [ ] Per-family fixture tests covering each declared `supports` axis.

### D. Background-pattern library

- [ ] Create `.claude/shared/background-patterns/<pattern-family>.mjs` for 6 families: `dot-grid`, `diagonal-lines`, `subtle-noise`, `topographic`, `radial-fade`, `solid-with-accent-band`.
- [ ] Each generator exports `(tokens, hashSeed) => svgString` returning a tile-able SVG and declares `supports: [<axis names from vocabulary>]`.
- [ ] Each generator parameterizes within-family variation by hash seed across its declared `supports` axes.
- [ ] Per-family fixture tests.

### E. SVG generation pipeline

- [ ] Write `scripts/generate-logo.mjs`: reads persona + design tokens, hash-selects family + temperament + composition variant + within-family axis values, calls family generator, writes `06-images/logo.svg`.
- [ ] Write `scripts/generate-background.mjs`: reads design tokens, weighted-hash-selects pattern family from `data/background-pattern-weights.json`, hash-selects within-family axis values, writes `06-images/background.svg`.
- [ ] Write `scripts/generate-og-card-template.mjs`: emits SVG with brand-color background, logo placement region, reserved text-safe area (1200×630), writes `06-images/og-card-template.svg`.
- [ ] Verify all three SVG outputs pass the SVG portability assertions: no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster.
- [ ] Verify all three SVGs render at hero (1200×600), section (800×400), and thumbnail (200×100) sizes without artifacts.

### F. Skill-local data files

- [ ] Write `data/page-kind-slot-rules.json`: `{ "_schema_version": "1.0.0", "_compatible_anatomy_schema_version": "<from Leaf 4>", "rules": { "<page_kind>": { "slots": [...], "rationale": "..." } } }`.
- [ ] Write `data/background-pattern-weights.json`: family → weight, with high-distinctiveness families under-weighted.
- [ ] Write `data/prompt-components.json`: archetype → descriptors, page-kind → subjects, geo → descriptors, lighting → descriptors, style → descriptors. Each entry is a deterministic table, not LLM-emitted.
- [ ] Write `data/parameter-axis-vocabulary.json`: named axes, bucket cardinalities, allowed-value enumerations.

### G. Manifest schema

- [ ] Write `schemas/image-manifest.schema.json` (JSON Schema draft 2020-12, `additionalProperties: false`).
- [ ] Top-level fields: `_schema_version`, `_library_version` (object with entries for `logo-templates` and `background-patterns`), `site_id`, `persona_id`, `design_system_slug`, `aspect_tolerance_pct` (default 2%), `dimensions_tolerance_pct` (default 5%), `pages` (array).
- [ ] Per-page object: `slug`, `kind`, `slots` (array of slot objects).
- [ ] Per-slot object: `slot_id` (enum: hero/inline_1/inline_2/og_card), `aspect_ratio`, `dimensions_target`, `dimensions_min`, `descriptive_prompt`, `reference_path`, `format_preferred`, `format_fallback`, `exif_required` (enum: stripped), `text_safe_area` (only for og_card), per-slot `aspect_tolerance_pct` and `dimensions_tolerance_pct` overrides (optional).
- [ ] Validator test rejects malformed manifests with named errors.

### H. Helper-prompt template + emitters

- [ ] Write `kit/helper-prompt-template.md` with sections: Operator Brief, Per-Page Image Requirements, EXIF Strip Instructions, Format Guidance, OG Card Guidance, Drop Path Reference, Non-Conforming Raster Failure Mode.
- [ ] EXIF section names ExifTool 12+ canonical and ImageMagick 7+ alternate. No other platforms.
- [ ] Format guidance: WebP primary for body, JPG fallback, PNG only for transparency, OG cards PNG/JPG only.
- [ ] Non-conforming-raster section states: "Leaf 9 halts the network with a manifest-quoting error if any dropped raster breaches its slot's tolerance, format, or EXIF contract. The framework does not silently downsample or reformat."
- [ ] Write `lib/build-image-model.mjs`: reads persona + anatomy + slot-rules + tokens + weights + prompt-components + axis-vocabulary; returns one in-memory image-slot model.
- [ ] Write `scripts/emit-image-manifest.mjs`: consumes the model, writes `06-images/image-manifest.json`.
- [ ] Write `scripts/emit-helper-prompt.mjs`: consumes the same model, renders template, writes `06-images/helper-prompt.md`.
- [ ] Per-image `descriptive_prompt` is composed via the deterministic template `{{archetype_descriptor}} {{page_kind_subject}} {{geo_descriptor}} {{lighting_descriptor}} {{style_descriptor}}` with components pulled from `data/prompt-components.json`.
- [ ] Reference paths in manifest match `.gitkeep` paths exactly.

### I. Page-folder seeder

- [ ] Write `scripts/seed-page-folders.mjs`: iterates anatomy.pages, creates `06-images/pages/<slug>/.gitkeep` for each.
- [ ] Verify the slug set matches the manifest's per-page entries exactly.

### J. Subroutine surface

- [ ] Implement `subroutines/targeted/regenerate-svg-only/`: rebuilds only logo + background (and OG-card-template) SVGs in place when design tokens change. Manifest, helper prompt, `.gitkeep` untouched.
- [ ] Implement `subroutines/targeted/regenerate-manifest-only/`: rebuilds manifest + helper prompt + `.gitkeep` when Leaf 4 anatomy changes; SVGs untouched.
- [ ] Document each trigger condition in `SKILL.md`.

### K. Determinism + acceptance harness

- [ ] `test/determinism.test.mjs`: full skill twice with identical inputs → byte-identical SVGs and identical manifest.
- [ ] `test/golden-fixtures/`: sample subset of the cartesian (8 family × 2 temperament × 4 composition × 6 background pattern). Not exhaustive; sample-based.
- [ ] `test/slot-rules-vs-leaf4-anatomy.test.mjs`: imports Leaf 4's emitted page-kind enum (or snapshot fixture) and asserts `data/page-kind-slot-rules.json` covers exactly those kinds — fail on extras or omissions.
- [ ] `test/manifest-against-helper-prompt.test.mjs`: extracts paths from helper prompt; asserts every path is in the manifest and vice versa.
- [ ] `test/svg-validity.test.mjs`: parses every emitted SVG; asserts no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster.
- [ ] `test/uniqueness-10-site.test.mjs`: synthetic 10-site sample; asserts 10 distinct logo+background combinations.
- [ ] `test/background-dominance.test.mjs`: synthetic 10-site sample; asserts no single background family exceeds 30% occurrence.
- [ ] `test/library-version-mismatch.test.mjs`: simulates a version bump in `.claude/shared/logo-templates/` and asserts the resume halts with `LIBRARY_VERSION_MISMATCH`.
- [ ] Run the full harness; record pass output in the implementation log.

### L. Cross-leaf coordination

- [ ] File coordination addendum against Leaf 9's planning brief: rename `06-images/manifest.json` → `06-images/image-manifest.json`. Hard precondition for implementation start.
- [ ] File coordination flag: Leaf 4's page-kind enum is final before this skill runs. Hard precondition.
- [ ] File coordination flag: Leaf 7's `chosen-ds.json` token shape is final before this skill runs. Hard precondition.
- [ ] File coordination note: Leaves 13/14/15 may consume `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`. Hoist is intentional; consumers may extend.

## Acceptance Criteria

1. Given a persona handoff, design tokens, and site anatomy, the skill writes `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, `06-images/helper-prompt.md`, `06-images/image-manifest.json`, and one `.gitkeep` per page slug.
2. Re-running the skill on the same inputs produces byte-identical SVGs and a byte-identical manifest.
3. The image manifest validates against `image-manifest.schema.json`.
4. The page-kind enum in `data/page-kind-slot-rules.json` matches Leaf 4's emitted enum exactly (verified by harness; fails on extras or omissions).
5. The helper prompt is self-contained: an operator can populate every slot using only the prompt + the dropped paths, with no further questions.
6. Every slot listed in the manifest has a corresponding instruction in the helper prompt, and vice versa (no drift).
7. SVG logo and background render at hero (1200×600), section (800×400), and thumbnail (200×100) sizes without artifacts.
8. Every emitted SVG passes the portability assertions: no `<script>`, no remote `xlink:href`/`href`, no `@font-face` remote URL, no embedded raster.
9. Synthetic 10-site sample shows 10 distinct logo+background combinations.
10. Synthetic 10-site sample shows no single background family exceeding 30% occurrence.
11. EXIF strip command in helper prompt is ExifTool 12+ canonical with ImageMagick 7+ as the only named alternate. No `xattr -c`, no macOS Preview, no Windows PowerShell unless implementation verifies them against Leaf 9 first.
12. Manifest records `_library_version` for both shared libraries; resume halts with `LIBRARY_VERSION_MISMATCH` on drift.
13. Tolerance defaults pinned in manifest schema: `aspect_tolerance_pct: 2`, `dimensions_tolerance_pct: 5`. Per-slot override available.

## Done Means

- The skill folder ships at `.claude/skills/design-bootstrap-image-slots/` with all scripts, schemas, data files, kit templates, subroutines, and tests in place.
- The shared libraries ship at `.claude/shared/logo-templates/` (with `_lib/` primitives) and `.claude/shared/background-patterns/` with the 8 logo family generators × 2 temperaments + 4 composition variants and the 6 background pattern families plus per-family fixture tests.
- The acceptance harness passes end-to-end on a sample persona + tokens + anatomy.
- A sample run on a single fixture produces a complete `06-images/` folder identical across two consecutive invocations.
- Leaf 9's planning brief is updated to consume `06-images/image-manifest.json` (coordination addendum filed and merged in Leaf 9's worktree).
- Leaves 4, 7, 9, and 17 reference this skill's manifest as the verified contract surface in their next planning passes.

## Addendum Log

- 2026-05-05: Initial planning brief drafted from seed parent issue and sibling-leaf inputs.
- 2026-05-05: Claude wrote independent planning position with three corrections (logo diversity floor, OG-card workflow, parameter-axis pinning) and three missing primitives (composition primitive layer, version-pinned EXIF commands, non-conforming-raster failure mode).
- 2026-05-05: Codex wrote independent planning position confirming sibling-skill direction, flagging manifest path drift between Leaf 6 (`image-manifest.json`) and Leaf 9 (`manifest.json`), and recommending the 64-render-path model via shared primitives plus two targeted subroutines.
- 2026-05-05: Codex wrote owned rebuttal addendum endorsing Claude's deployability corrections (OG-card reframing, 64 effective render paths, shared composition primitives, non-conforming-raster halt, tolerance fields) and pushing back on flat-matrix parameter axes, untested EXIF platform commands, and prompt-component placement under logo-templates.
- 2026-05-05: Claude wrote owned rebuttal addendum conceding three Codex points (manifest path drift, external-font ban, internal logo-math inconsistency) and defending six implementation-binding details (named axes, version-pinned commands, non-conforming halt, prompt template format, weighting ratios, library version halt).
- 2026-05-05: Codex wrote rebuttal-of-rebuttal addendum locking six convergence items and pushing back on Claude's prose-pinned tunables (parameter axes, EXIF commands, prompt-component placement, background ratio).
- 2026-05-05: Claude wrote rebuttal-of-rebuttal addendum conceding three of Codex's four pushbacks (`xattr -c` factual error in EXIF guidance, prompt-components placement under logo-templates, flat-matrix parameter axes) and partially conceding the background-weighting location.
- 2026-05-05: Synthesis pass rewrote `plan.md` into one current decision brief. All planning decisions are closed. Implementation may proceed pending user approval. The single hard precondition is the Leaf 9 manifest-path coordination, filed against Leaf 9's planning brief.

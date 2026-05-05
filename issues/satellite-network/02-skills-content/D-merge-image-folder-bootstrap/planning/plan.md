# Planning — Image Folder Bootstrap & Helper Prompt

## User Intent Snapshot

- **Requested change**: Define the per-site `06-images/` bootstrap skill that emits a deterministic SVG logo, deterministic SVG background, a self-contained `helper-prompt.md` operator brief, and a machine-readable image manifest the build-phase verifier consumes — so each minisite ships with a per-site visual identity that is footprint-resistant and the operator knows exactly which raster files to drop where.
- **Outcome sought**: A new skill (`design-bootstrap-image-slots`, sibling to `design-create-design-system`) that, given a persona handoff plus chosen design tokens plus the page anatomy from Leaf 4, writes `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, `06-images/helper-prompt.md`, `06-images/image-manifest.json`, and one `06-images/pages/<slug>/.gitkeep` per page slug — fully deterministic on the same inputs, no rasterization performed.
- **Why this matters now**: The image folder is the only operator-touched surface on a satellite site. If the helper prompt is incomplete the operator drops the wrong files and Leaf 9 (`pbn-quality-audit`) halts the network. If the logo and background are LLM-emitted they are non-reproducible on resume, breaking Leaf 1's byte-determinism contract. If the manifest does not match Leaf 4's page-kind enum the verifier cannot key its checks against the right slots. Pinning all four contracts (SVG generation strategy, manifest schema, slot rules, EXIF policy) in the planning brief prevents three downstream rebuilds.
- **Constraints and exclusions**: No raster generation in v1 (operator brings rasters by any means). No external SVG-generation API. No persona discovery — persona is fully resolved upstream. No style decisions — all styling derives from `chosen-ds.json` tokens (Leaf 7). No verification of operator-dropped rasters (that is Leaf 9's audit job).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Synthesis approves the SVG generation strategy, the per-page-kind slot rules, the image manifest schema, and the EXIF enforcement boundary.

## Scope

**In scope:**

1. New skill folder `.claude/skills/design-bootstrap-image-slots/` with `SKILL.md`, deterministic SVG template emitters, image-manifest schema, helper-prompt template, and acceptance harness.
2. SVG logo generation pipeline: persona archetype → logo-template family → token substitution → final SVG written to `06-images/logo.svg`.
3. SVG background generation pipeline: persona archetype + design tokens → background-pattern family → SVG written to `06-images/background.svg`.
4. SVG OG-card template generation: programmatic SVG with reserved text-overlay region, written once to `06-images/og-card-template.svg` (operator rasterizes per page, filling the text region).
5. Per-page-kind image-slot rules table (the contract defining which slots each page-kind requires).
6. `06-images/image-manifest.json` schema definition (JSON Schema draft 2020-12, `additionalProperties: false`, `_schema_version`).
7. `06-images/helper-prompt.md` template: human-readable brief listing every required raster with slot, aspect ratio, target dimensions, descriptive prompt seeded from persona, reference path, EXIF strip instruction, format preference (WebP primary, JPG fallback, PNG only when transparency required, JPG/PNG only for OG cards).
8. Per-page-slug `pages/<slug>/.gitkeep` emission so the operator filesystem layout matches the manifest exactly.
9. Logo-template library at `.claude/shared/logo-templates/` (programmatic SVG generators keyed by archetype family).
10. Background-pattern library at `.claude/shared/background-patterns/` (programmatic SVG pattern generators).
11. Determinism contract: re-running the skill on the same persona + design tokens + anatomy produces byte-identical SVGs and identical manifest.
12. Acceptance harness under `test/`: golden-file fixtures covering all 24 archetype × 6 design-token-family combinations for logos, all background-pattern families, and per-page-kind manifest correctness.

**Out of scope:**

- Raster image generation (operator's job, framework explicitly opts out per seed line 304).
- EXIF stripping verification (Leaf 9 owns the verifier; this leaf emits the contract).
- Logo originality / trademark conflict checks (operator responsibility; documented in helper prompt).
- Per-page OG-card rasterization (operator rasterizes the SVG template themselves; the skill ships only the template).
- Image quality scoring (out of v1 scope; Leaf 9 audits presence + format + EXIF only).
- Drip-content image refresh (Leaf 15 may extend this skill later; v1 is single-shot).
- Cross-site image-similarity checks (Leaf 9's job to detect reused logos/backgrounds across the network).

## Non-Goals

- Do not extend `design-create-design-system` with SVG generation. Its surface is brand tokens; SVG asset emission is a separate concern.
- Do not call any external image API (Unsplash, Pexels, Stable Diffusion HTTP, etc.) — kills determinism and adds an external dependency.
- Do not LLM-emit the final SVGs — kills byte-determinism on resume. (LLM may seed the *prompts* inside `helper-prompt.md`, but the SVGs themselves are programmatic.)
- Do not enforce raster format choice — the manifest specifies preference; the audit (Leaf 9) checks acceptable formats.
- Do not make the logo or background dependent on the page slug — they are per-site assets, identical across all pages of one site.
- Do not embed bitmap data in the emitted SVGs (no base64-encoded raster) — keeps SVGs hand-inspectable and small.

## Deliverables

1. **Skill folder** at `.claude/skills/design-bootstrap-image-slots/` with `SKILL.md` declaring `workspace: seo`, `output_scope: workspace`, handoff-v1 inputs, deterministic execution contract.
2. **Logo generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs` reading persona + tokens, writing `06-images/logo.svg`.
3. **Background generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-background.mjs` reading persona + tokens, writing `06-images/background.svg`.
4. **OG-card-template generator** at `.claude/skills/design-bootstrap-image-slots/scripts/generate-og-card-template.mjs` writing `06-images/og-card-template.svg`.
5. **Manifest emitter** at `.claude/skills/design-bootstrap-image-slots/scripts/emit-image-manifest.mjs` writing `06-images/image-manifest.json`.
6. **Helper-prompt emitter** at `.claude/skills/design-bootstrap-image-slots/scripts/emit-helper-prompt.mjs` writing `06-images/helper-prompt.md`.
7. **Page-folder seeder** at `.claude/skills/design-bootstrap-image-slots/scripts/seed-page-folders.mjs` writing `06-images/pages/<slug>/.gitkeep` per page.
8. **JSON Schema** at `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`.
9. **Slot-rules table** at `.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json` defining which slots each page-kind requires.
10. **Logo-template library** at `.claude/shared/logo-templates/<archetype-family>.mjs` (8 base archetype families × wordmark/roundel/monogram template variants).
11. **Background-pattern library** at `.claude/shared/background-patterns/<pattern-family>.mjs` (≥6 pattern families: `dot_grid`, `diagonal_lines`, `subtle_noise`, `topographic`, `radial_fade`, `solid_with_accent_band`).
12. **Helper-prompt template** at `.claude/skills/design-bootstrap-image-slots/kit/helper-prompt-template.md` with placeholder slots for per-image prompts.
13. **Acceptance harness** at `.claude/skills/design-bootstrap-image-slots/test/` with golden-file fixtures and a runner script.
14. **Subroutine** `subroutines/regenerate/svg-only` for partial regeneration (e.g., operator changed design tokens, only SVGs need refresh — manifest stays).

## Inputs Reviewed

1. Seed parent issue at `issues/P-draft-seo-satellite-network-blueprint.md` lines 296-304 (image-folder & helper-prompt convention) and lines 465-474 (Leaf 6 spec) and line 294 (EXIF risk-register entry) and line 385 (image-slot quality gate).
2. Per-site filesystem structure at seed lines 230-241 (`06-images/` folder layout including `pages/<slug>/` subfolders).
3. Existing skill `design-create-design-system` at `.claude/skills/design-create-design-system/SKILL.md` — confirmed it owns no SVG conventions; SVG asset generation is genuinely net-new.
4. Existing `design-create-design-system` subroutine inventory (`tokens/color-system`, `tokens/typography-scale`, `finalize/brand-tokens`) — none cover image-slot bootstrap.
5. Sibling Leaf 2 (`P-draft-persona-generator`) plan: persona ships `archetype` (8 base × 3 temperaments = 24 effective) and `voice_seed` — confirms persona contract for archetype-driven logo selection.
6. Sibling Leaf 4 (`P-draft-randomize-page-anatomy`) plan: page anatomy ships `pages[].slug` and `pages[].kind` — confirms anatomy contract for page-folder seeding and slot rules.
7. Sibling Leaf 7 (`P-draft-design-system-picker-from-pool`) seed spec at lines 476-485: design picker outputs `05-design-system/chosen-ds.json` (tokens) — confirms design-token contract for SVG token substitution.
8. Sibling Leaf 9 (`P-draft-pbn-quality-audit`) seed spec at lines 500-508: audit consumes the image manifest to verify slot population + format + no EXIF — confirms manifest is the contract surface.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `design-bootstrap-image-slots/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The SVG generators, manifest emitter, helper-prompt template, page-folder seeder, schemas, slot-rules table, and shared template/pattern libraries are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `design-bootstrap-image-slots`
- **description** (40-80 words): "Generates per-site programmatic SVG logo + background + OG-card-template, the per-site image manifest, the helper prompt, and per-page-slug `.gitkeep` markers for satellite-network sites. Hash-seeded from persona archetype + temperament + design tokens + page anatomy. Produces 64-variant logo diversity (8 archetype families × 2 temperaments × 4 composition variants) plus 6+ background pattern families with within-family parameter axes. Manifest is the audit contract; helper prompt is operator-facing only."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs (persona, design tokens, anatomy); resolve per-site PRNG `sha256(persona.id|niche|geography|design_system.slug|seed):image-bootstrap:v1`; render logo via composition + family + within-family parameter axes from `.claude/shared/logo-templates/`; render background via family + within-family parameter axes from `.claude/shared/background-patterns/`; render OG-card visual reference template; assemble in-memory image-slot model from `data/page-kind-slot-rules.json` and the anatomy; emit `image-manifest.json` (machine-readable contract); emit `helper-prompt.md` (operator-facing); seed `pages/<slug>/.gitkeep` per page; record `_library_version` for both shared libraries; write artifacts and execution log.
- **validation-checks** (distilled from Acceptance Criteria): byte-determinism on the same input tuple; manifest-to-helper-prompt drift is zero; all 24 archetype × design-token combinations render without artifacts; pairwise logo+background uniqueness on a synthetic 10-site sample; 6+ background pattern families present; library-version mismatch halts on resume; page-kind-slot-rules.json `_compatible_anatomy_schema_version` matches Leaf 4's emitted schema version.
- **subroutines**: partition on. Suggested mapping using recognized partitions:
  - `targeted/regenerate-svg-only` — re-emit SVGs after design tokens change; manifest stays.
  - `targeted/regenerate-manifest-only` — re-emit manifest + `.gitkeep` markers after Leaf 4 anatomy changes; SVGs stay.
  Adding `targeted/` partition requires no `_shared/subroutines/README.md` update (recognized partition).

### Direct-authored enrichment files (post-generation edits)

- 8 generator scripts under `scripts/` (logo, background, OG-card, manifest, helper-prompt, page-folder seeder, etc.) — TypeScript modules.
- `schemas/image-manifest.schema.json` — JSON Schema, draft 2020-12, strict; includes `aspect_tolerance_pct` (default 2%) and `dimensions_tolerance_pct` (default 5%).
- `data/page-kind-slot-rules.json` — per-page-kind slot table with `_compatible_anatomy_schema_version` for Leaf 4 enum drift detection.
- `kit/helper-prompt-template.md` template-stub with placeholder slots filled with: per-image prompt template, EXIF strip commands per platform (ImageMagick 7+, ExifTool 12+, macOS Preview, Windows PowerShell), format guidance per slot type, the non-conforming-raster failure-mode statement.
- Shared library at `.claude/shared/logo-templates/_lib/` — composition primitives (SVG string builders, geometric primitives, text helpers, alignment helpers).
- Shared library at `.claude/shared/logo-templates/<archetype-family>.mjs` — 8 family generators × 2 temperament style variants.
- Shared library at `.claude/shared/background-patterns/<pattern-family>.mjs` — 6+ pattern families with within-family parameter axes.
- Shared `prompt-components.json` at `.claude/shared/logo-templates/_lib/prompt-components.json` for hash-seeded `descriptive_prompt` composition.
- Acceptance harness under `test/` — golden-file fixtures, 10-site uniqueness check, manifest-vs-helper-prompt drift detection, determinism check.
- `kit/quickref.md` template-stub filled with: per-site invocation, EXIF strip command reference per platform, slot-rules quickref, Leaf 9 audit-contract reference, Leaf 4 page-kind enum coordination.

### Cross-skill considerations

- Page-kind enum is a cross-leaf invariant shared with Leaf 4 (lockstep at synthesis); `_compatible_anatomy_schema_version` is the runtime drift check.
- Manifest schema is consumed by Leaf 9 audit; coordinate the schema version once.
- Shared libraries at `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` may be reused by Leaves 13 (status report), 14 (operator-tooling DS bootstrap), and 15 (drip-content cadence). Hoist decision is intentional.
- Persona archetype + temperament dimensions inherited from Leaf 2 (lockstep at synthesis).
- Design tokens inherited from Leaf 7's `chosen-ds.json` (consumed at run time).
- No existing-skill extensions: `design-create-design-system` is left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned-skill template applies given the `subroutines` array); verify the generated folder; direct-author the shared libraries and `_lib/` primitives FIRST (the skill imports from them); direct-author the schemas, slot-rules, scripts, helper-prompt template, and harness; fill the quickref stub; run framework verification; coordinate the page-kind enum lock with Leaf 4 and the manifest schema with Leaf 9 in the implementation log.

## Findings

1. **SVG generation must be programmatic, not LLM-emitted.** The framework's halt-on-failure contract (seed line 396) requires byte-deterministic re-generation on resume. LLM emission of SVG markup is non-deterministic across temperature settings and model versions; even temperature-zero emission drifts across model revisions. Programmatic template emission (TypeScript/JavaScript functions reading persona archetype + tokens, returning a string) is byte-deterministic given the same inputs. This trades aesthetic ceiling for reproducibility; the trade is mandatory.
2. **The image manifest is the contract surface, not the helper prompt.** The helper prompt is human-readable and operator-facing. The manifest is the machine-readable artifact Leaf 9's verifier consumes. Two artifacts, single source of truth — both emitted from the same in-memory model. Drift between them (e.g., manifest lists `inline_1` for `service` pages but prompt does not) silently breaks the audit.
3. **Per-page-kind slot rules must be data, not code.** Defining "home needs hero + inline_1 + og_card; service needs hero + inline_1; about needs hero; service_city needs hero + inline_1; contact needs nothing" as inline conditionals scatters intent across emitters. A single `page-kind-slot-rules.json` file (machine-readable, human-editable) keeps the contract auditable and makes it trivially reusable by Leaf 9.
4. **Page-kind enum must be inherited from Leaf 4, not redeclared.** Leaf 4 defines `fake_business`: home/service/service_city/about/contact/blog_post; `review_or_comparison`: home/topn_list/provider_review/comparison/about; `info_or_blog`: home/article/topic_hub/about. The slot-rules table here must reference exactly those 14 unique page-kinds. A drift between Leaf 4 and Leaf 6 means the audit cannot route slot expectations.
5. **Logo generation needs an archetype-family taxonomy mapping, not a 24-template-per-archetype matrix.** Leaf 2 defined 24 effective personas (8 base × 3 temperaments). Building 24 distinct logo families is over-engineered. The mapping should collapse 24 archetypes onto a smaller logo-family set: 8 base archetypes → 8 logo families × 2 temperament-driven style variants (formal/playful) = 16 final logo variants. This keeps the library tractable while preserving cross-site visual diversity.
6. **Background pattern selection must avoid dot-grid/topographic dominance.** A library of 6 pattern families with persona-archetype-weighted selection prevents the "every PBN site has a dot-grid background" footprint. Selection is hash-seeded (deterministic) but uniformly distributed across the family library.
7. **OG cards are per-page, not per-site, but rasterization is operator-owned.** Standard OG dimensions are 1200×630, must be PNG or JPG (many scrapers reject WebP). The skill emits a programmatic SVG template with a reserved text-overlay region; the operator rasterizes per-page filling the page title + tagline. The manifest lists each page's OG slot with the dimensions and the template path.
8. **EXIF enforcement boundary belongs at audit, not at bootstrap.** This skill emits the contract ("operator must strip EXIF from all rasters before drop") in the helper prompt and `exif_required: stripped` in the manifest. Leaf 9 enforces by reading EXIF from each dropped file. Putting verification here would require the skill to run after rasters are dropped, which contradicts its bootstrap role.
9. **Format guidance must be opinionated, not optional.** WebP primary for content rasters (smaller, modern), JPG fallback for content rasters when operator's pipeline cannot produce WebP, PNG only when transparency is genuinely needed (rare in body images), JPG/PNG only for OG cards (per Open Graph spec). The manifest encodes `format_preferred` and `format_fallback` per slot; helper prompt restates in plain language.
10. **`pages/<slug>/.gitkeep` is a real contract, not a convenience.** Leaf 9's audit walks `06-images/pages/` to verify slot files exist. If the folder for a page is missing entirely, the audit cannot distinguish "page has no image slots" from "skill failed to seed the folder". Explicit `.gitkeep` per page-slug is the contract that the bootstrap skill ran to completion.
11. **Determinism contract is identical to batch-02's PRNG convention.** Leaves 2/3/4/5 all derive from `sha256(persona.id|niche|geography|seed)`. This skill extends with `sha256(persona.id|niche|geography|design_system.slug|seed)` to incorporate the design-token dependency. Resume re-emits byte-identical SVGs.
12. **Logo-template library belongs at `.claude/shared/logo-templates/`, not inside the skill kit.** Future skills (operator-tooling-design-system-bootstrap in Leaf 14, drip-content cadence in Leaf 15) may regenerate logos for status-page branding or refresh logos quarterly. Hoisting the templates to `.claude/shared/` matches the framework's convention for cross-skill primitive libraries (cf. `.claude/shared/design-systems/`).
13. **Background-pattern library shares the same hoist rationale.** Same reasoning as Finding 12. Status-page (Leaf 13), tear-down report (Leaf 16), and operator-tooling (Leaf 14) may all reuse pattern primitives.

## Decision Framing

1. **SVG generation strategy.** Recommended: programmatic-template emission via TypeScript modules in `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/`. Alternatives considered: (a) LLM-emit final SVG (rejected — non-deterministic), (b) LLM-emit a TypeScript template generator the framework executes (rejected — adds an LLM step that is not reproducible across model versions; the templates are static art, not dynamic logic). Open: confirm programmatic is the only acceptable choice.
2. **Logo-template library scope.** Recommended: 8 archetype families × 2 temperament style variants = 16 final logo generators, each programmatic. Alternative: 24-per-archetype maximalism (rejected as over-engineered) or 3-per-style minimalism (rejected as under-diverse — would let two sites in the same network land on the same logo template). Open: confirm 16 variants is the right diversity floor.
3. **Background-pattern library size.** Recommended: 6 pattern families minimum (`dot_grid`, `diagonal_lines`, `subtle_noise`, `topographic`, `radial_fade`, `solid_with_accent_band`), each with deterministic per-site parameter randomization within the family. Alternative: 12 families (richer diversity, more code to maintain) or 3 families (too footprint-prone). Open: confirm 6 is the right floor.
4. **OG-card handling.** Recommended: emit a programmatic SVG template once per site at `06-images/og-card-template.svg` with a reserved text-overlay region; operator rasterizes per-page filling text. Alternatives: (a) defer entirely to operator with a text-only spec in helper prompt (rejected — too much variance per site), (b) generate one OG template per page (rejected — operator burden multiplies, and per-page art does not improve SEO), (c) build a separate OG-card skill (rejected — over-fragmentation). Open: confirm template-only approach.
5. **Per-page-kind slot rules.** Recommended initial table:
   - `home`: hero + inline_1 + og_card
   - `service`: hero + inline_1 + og_card
   - `service_city`: hero + inline_1 + og_card
   - `about`: hero + og_card
   - `contact`: og_card
   - `blog_post`: hero + og_card
   - `topn_list`: hero + inline_1 + og_card
   - `provider_review`: hero + inline_1 + og_card
   - `comparison`: hero + og_card
   - `article`: hero + inline_1 + og_card
   - `topic_hub`: hero + og_card
   Alternatives: (a) every page gets every slot (rejected — operator burden too high), (b) only home gets non-og slots (rejected — too sparse for editorial credibility). Open: confirm or revise per page-kind.
6. **Image-manifest schema vs Leaf 1 config schemas.** Recommended: standalone schema at `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json`, not extending Leaf 1's config schema. Rationale: it is a per-site artifact, not a network-config artifact. Open: confirm split.
7. **EXIF enforcement boundary.** Recommended: this leaf emits the contract (`exif_required: stripped` in manifest, instruction in helper prompt); Leaf 9 verifies. Alternative: this leaf re-runs after operator drop and verifies (rejected — bootstrap role conflict, requires invocation to be split). Open: confirm boundary.
8. **Raster format defaults.** Recommended: hero/inline = WebP preferred, JPG fallback; og_card = PNG preferred (transparency-safe), JPG fallback. Alternative: JPG everywhere (rejected — modern stack supports WebP) or WebP everywhere including og_card (rejected — Open Graph scrapers inconsistent). Open: confirm.
9. **Where to invoke this skill in the orchestrator chain.** Recommended: after Leaf 7 (design-system picker) emits `05-design-system/chosen-ds.json` and Leaf 4 (anatomy) emits site-anatomy.json. Open: confirm orchestrator slot.
10. **Subroutine surface.** Recommended: ship one subroutine `regenerate/svg-only` for the case where operator changes design tokens and only SVGs need refresh (manifest + helper prompt + .gitkeep already correct). Alternative: ship no subroutines (full skill always runs) or ship `regenerate/manifest-only` too. Open: confirm subroutine inventory.

## Detailed Checklist

### A. Skill scaffolding

- [ ] Create skill folder `.claude/skills/design-bootstrap-image-slots/` with subdirs `subroutines/regenerate/`, `scripts/`, `schemas/`, `data/`, `kit/`, `test/`.
- [ ] Write `SKILL.md` with frontmatter: `name: design-bootstrap-image-slots`, `version: "1.0.0"`, `_schema_version: "1.0.0"`, `model: opus`, `tools: Read, Write, Glob, Bash`, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`, `workspace: seo`, `output_scope: workspace`.
- [ ] Declare handoff inputs: `persona_path`, `design_tokens_path`, `site_anatomy_path`, `network_config_path`, `output_path`.
- [ ] Declare handoff outputs: `deliverable_dir` (`06-images/` per site), `log_path`.
- [ ] Document the byte-determinism contract in SKILL.md prologue.

### B. SVG generation pipeline

- [ ] Write `scripts/generate-logo.mjs`: reads persona archetype + temperament + design tokens (color, typography), looks up template family from `.claude/shared/logo-templates/`, calls template with hash-seeded parameters, writes `06-images/logo.svg`.
- [ ] Write `scripts/generate-background.mjs`: reads persona archetype + design tokens, hash-selects pattern family from `.claude/shared/background-patterns/`, hash-seeds within-family parameters, writes `06-images/background.svg`.
- [ ] Write `scripts/generate-og-card-template.mjs`: emits SVG with brand-color background, logo placement region, reserved text-overlay region (1200×630, viewBox-friendly), writes `06-images/og-card-template.svg`.
- [ ] Verify all three SVG outputs are valid SVG 1.1 markup with no embedded raster, no external references, no `<script>` tags.
- [ ] Verify all three SVGs render at typical hero sizes (1200×600), section sizes (800×400), and thumbnail sizes (200×100) without artifacts.

### C. Logo-template library

- [ ] Create `.claude/shared/logo-templates/` directory.
- [ ] Write 8 archetype-family generators: `established-formal.mjs`, `established-playful.mjs`, `scrappy-formal.mjs`, `scrappy-playful.mjs`, `niche-expert.mjs`, `community-rooted.mjs`, `tech-forward.mjs`, `traditional-craft.mjs` (names mirror Leaf 2's archetype taxonomy — confirm in synthesis).
- [ ] Each generator exports a function `(tokens, hashSeed) => svgString`.
- [ ] Each generator supports two style variants (formal/playful) keyed by persona temperament.
- [ ] Each generator validates required tokens (primary color, secondary color, font family for wordmarks) and halts with `MISSING_TOKEN` if absent.
- [ ] Add per-family fixture tests: same input → byte-identical SVG output.

### D. Background-pattern library

- [ ] Create `.claude/shared/background-patterns/` directory.
- [ ] Write 6 pattern-family generators: `dot-grid.mjs`, `diagonal-lines.mjs`, `subtle-noise.mjs`, `topographic.mjs`, `radial-fade.mjs`, `solid-with-accent-band.mjs`.
- [ ] Each generator exports `(tokens, hashSeed) => svgString` returning a tile-able SVG.
- [ ] Each generator parameterizes within-family variation (line spacing, dot density, noise intensity, accent angle) by hash seed.
- [ ] Add per-family fixture tests: same input → byte-identical SVG output.

### E. Page-kind slot rules

- [ ] Write `data/page-kind-slot-rules.json` encoding the table from Decision Framing item 5.
- [ ] Schema: `{ "_schema_version": "1.0.0", "rules": { "<page_kind>": { "slots": ["hero", "inline_1", "og_card"], "rationale": "..." } } }`.
- [ ] Validate the page-kind enum exactly matches Leaf 4's emitted page-kinds (no extras, no omissions).
- [ ] Document the rules in SKILL.md so synthesis can spot drift between leaves.

### F. Image manifest schema

- [ ] Write `schemas/image-manifest.schema.json` (JSON Schema draft 2020-12, `additionalProperties: false`).
- [ ] Top-level fields: `_schema_version`, `site_id`, `persona_id`, `design_system_slug`, `pages` (array).
- [ ] Per-page object: `slug`, `kind`, `slots` (array of slot objects).
- [ ] Per-slot object: `slot_id` (enum: hero/inline_1/inline_2/og_card), `aspect_ratio` (string: "16/9" etc.), `dimensions_target` `{width, height}`, `dimensions_min` `{width, height}`, `descriptive_prompt` (string), `reference_path` (relative path under `pages/<slug>/`), `format_preferred` (enum: webp/jpg/png), `format_fallback` (enum or null), `exif_required` (enum: stripped), `og_template_path` (only for og_card slot, points to `og-card-template.svg`).
- [ ] Add a draft 2020-12 validator test that rejects malformed manifests with named errors.

### G. Helper-prompt template

- [ ] Write `kit/helper-prompt-template.md` with sections: Operator Brief, Per-Page Image Requirements, EXIF Strip Instructions, Format Guidance, OG Card Rasterization Walkthrough, Drop Path Reference.
- [ ] The template uses `{{persona.business_name}}`, `{{site_id}}`, and `{{#each pages}} ... {{/each}}` placeholders.
- [ ] Per-page section lists every slot with: aspect ratio in plain text, target/min dimensions, prompt seeded from persona archetype and page kind ("Photograph of a residential HVAC technician inspecting a furnace, warm late-afternoon light, no faces clearly visible, in the style of a small-town family business — for the page `home/hero` of `Peak Heating Co`."), drop path.
- [ ] Include a one-paragraph EXIF-strip instruction with platform-specific commands (ImageMagick `-strip`, ExifTool `-all=`, macOS Preview menu).
- [ ] Include format guidance: WebP primary for body, JPG fallback, PNG only for transparency, OG cards JPG/PNG.

### H. Helper-prompt + manifest emitters

- [ ] Write `scripts/emit-helper-prompt.mjs`: reads persona + anatomy + slot-rules + tokens; renders template; writes `06-images/helper-prompt.md`.
- [ ] Write `scripts/emit-image-manifest.mjs`: reads persona + anatomy + slot-rules + tokens; emits manifest; writes `06-images/image-manifest.json`.
- [ ] Both emitters share a single in-memory model (no drift) — refactor to a shared `lib/build-image-model.mjs` helper.
- [ ] Per-image descriptive prompts are seeded from persona archetype + page kind via a deterministic prompt-template lookup (no LLM invocation).
- [ ] Reference paths in manifest match `.gitkeep` paths exactly.

### I. Page-folder seeder

- [ ] Write `scripts/seed-page-folders.mjs`: iterates anatomy.pages, creates `06-images/pages/<slug>/.gitkeep` for each.
- [ ] Verify the slug set matches the manifest's per-page entries exactly.

### J. Subroutine surface

- [ ] Write `subroutines/regenerate/svg-only.md`: rebuilds SVGs in place when operator changes design tokens. Does not touch manifest, helper prompt, or `.gitkeep` files.
- [ ] Document the trigger condition in SKILL.md.

### K. Determinism + acceptance harness

- [ ] Write `test/determinism.test.mjs`: runs the full skill twice with identical inputs, asserts byte-identical SVGs and identical manifest.
- [ ] Write `test/golden-fixtures/` covering 8 archetype-families × 2 temperaments × 6 background-patterns (sample subset, not full cartesian).
- [ ] Write `test/slot-rules-vs-leaf4-anatomy.test.mjs`: imports Leaf 4's emitted page-kind enum (or a snapshot fixture) and asserts the slot-rules table covers exactly those kinds.
- [ ] Write `test/manifest-against-helper-prompt.test.mjs`: parses helper prompt, extracts referenced paths, asserts every path appears in the manifest and vice versa.
- [ ] Write `test/svg-validity.test.mjs`: parses every emitted SVG with a strict XML parser, asserts no `<script>`, no external refs, no embedded raster.
- [ ] Run the full harness; record pass output in the test log.

### L. Cross-leaf coordination flags

- [ ] Flag for synthesis: this skill depends on Leaf 4's page-kind enum being final. Mark as a hard precondition in the orchestrator.
- [ ] Flag for synthesis: this skill depends on Leaf 7's `chosen-ds.json` token shape being final. Mark as a hard precondition.
- [ ] Flag for synthesis: Leaf 9's audit consumes this manifest. Coordinate the manifest schema once, propagate.
- [ ] Flag for synthesis: Leaf 14 (operator-tooling DS bootstrap) and Leaf 15 (drip cadence) may reuse `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` — hoist decision is deliberate.

## Acceptance Criteria

1. Given a persona handoff, design tokens, and site anatomy, the skill writes `06-images/logo.svg`, `06-images/background.svg`, `06-images/og-card-template.svg`, `06-images/helper-prompt.md`, `06-images/image-manifest.json`, and one `.gitkeep` per page slug.
2. Re-running the skill on the same inputs produces byte-identical SVGs and a byte-identical manifest.
3. The image manifest validates against `image-manifest.schema.json`.
4. The page-kind enum in `page-kind-slot-rules.json` matches Leaf 4's emitted enum exactly (verified by harness).
5. The helper prompt is self-contained: an operator can populate every slot using only the prompt + the dropped paths, with no further questions.
6. Every slot listed in the manifest has a corresponding instruction in the helper prompt, and vice versa (no drift, verified by harness).
7. SVG logo and background render at hero (1200×600), section (800×400), and thumbnail (200×100) sizes without artifacts (visually verified on a sample run).
8. No emitted SVG contains `<script>`, external references, or embedded raster data (verified by harness).
9. Pairwise comparison of 10 sites in one network shows 10 distinct logo + background combinations (verified by sampling, not formally enforced — synthesis decides if formal enforcement belongs here or in Leaf 9).
10. EXIF strip instructions in helper prompt include at least one command for each major operator platform (ImageMagick, ExifTool, macOS Preview).

## Done Means

- The skill folder ships at `.claude/skills/design-bootstrap-image-slots/` with all scripts, schemas, data files, kit templates, and tests in place.
- The shared libraries ship at `.claude/shared/logo-templates/` and `.claude/shared/background-patterns/` with the 8 logo families and 6 background patterns plus per-family fixture tests.
- The acceptance harness passes end-to-end on a sample persona + tokens + anatomy.
- A sample run on a single fixture produces a complete `06-images/` folder identical across two consecutive invocations.
- Synthesis reviews and signs off on the SVG generation strategy, slot rules, manifest schema, and EXIF boundary.
- Leaf 9 and Leaf 17 (orchestrator) reference this skill's manifest as the verified contract surface.

## Addendum Log

- (none yet)

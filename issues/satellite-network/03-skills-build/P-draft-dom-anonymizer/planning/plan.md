# Planning — DOM Anonymizer

## User Intent Snapshot

- **Requested change**: Define the post-build sanitizer skill that runs after `dev-build-astro` produces `07-build/dist/`, strips Astro fingerprints, hashes Tailwind class names per site, mangles asset filenames per site, and emits a manifest of the transformations — so identical-template-produced sites within one network do not share DOM/CSS/asset fingerprints that allow Google's footprint detectors to cluster them.
- **Outcome sought**: A new skill (`dev-anonymize-dom`, sibling to `dev-build-astro`) that, given a built `dist/` directory plus a per-site seed, transforms `dist/` in place and writes `07-build/anonymizer-report.json` describing every change. Output is byte-deterministic on the same `dist/` content + same seed; resume reproduces identical sanitized output.
- **Why this matters now**: The seed's footprint risk register (lines 280-294) lists three risks this skill mitigates: generator metadata (line 284), identical asset filenames (line 286), and identical DOM trees (line 285 — partially, working in concert with Leaves 6+7). Without this skill, every site in a 10-site network ships `<meta name="generator" content="Astro">`, identical Tailwind atomic class names (`bg-blue-500 text-white px-4`), and predictable `_astro/index.abc123.css` paths. Two of those three are detectable by automated scrapers; the third is detectable by manual review. Leaf 11 (cf-pages-deployer) is downstream and the orchestrator (Leaf 17) requires this skill to run between build and deploy. Pinning the transformation contract, the hash strategy, the manifest schema, and the verification boundary in planning prevents three downstream rebuilds.
- **Constraints and exclusions**: No section reordering (Leaf 7's layout-plan owns structural variance — anonymizer must not override it). No content edits (Leaf 10 owns content). No image transformations (Leaf 6 owns images). No JSON-LD edits (Leaf 3 owns schema payloads — anonymizer preserves them verbatim). No semantic HTML changes (h1 ordering, list nesting, ARIA roles preserved). No edits to `index.html` or robots/sitemap (the anonymizer's scope is rendered DOM + CSS + asset names, not SEO surface).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Synthesis approves the transformation set, the class-name hash strategy, the manifest schema, the reversibility-map opt-in/opt-out, and the verification boundary between this skill and Leaf 9's audit.

## Scope

**In scope:**

1. New skill folder `.claude/skills/dev-anonymize-dom/` with `SKILL.md`, transformer pipeline, manifest emitter, schemas, and acceptance harness.
2. **Generator-fingerprint strip**: remove `<meta name="generator">`, `<meta name="astro-*">`, `data-astro-cid-*` attributes, `<!-- Astro -->` comments, any framework-injected attributes (`data-svelte-*`, `data-vite-*`).
3. **CSS class-name hash**: enumerate all class names in `dist/_astro/*.css`, generate a deterministic per-site mapping (`bg-blue-500` → `_<site-hash-prefix>_<sequential-suffix>`), apply mapping to all CSS rules, apply mapping to all `class=""` attributes in `dist/**/*.html`, apply mapping to any inline JS that references class names by string.
4. **CSS/JS asset filename hash**: rename `_astro/` folder to `_a-<site-hash>/` (or similar per-site prefix), update all `<link>`, `<script>`, `<img>`, and CSS `url()` references to match.
5. **Optional non-semantic DOM permutation**: hash-seeded reorder of sibling elements that share role and have no meaningful order (e.g., service grid items, testimonial cards). OFF by default — depends on Leaf 7's layout-plan owning section-level ordering. Operator-opt-in via network config flag if extra defense is desired.
6. **Manifest emitter** at `07-build/anonymizer-report.json`: records every transformation with `_schema_version`, site_id, generator_strips (count), class_name_map (when reversibility enabled), asset_rename_map, dom_permutations_applied (count), pre/post structural_hash.
7. **Reversibility map** at `07-build/class-name-map.json` (operator-opt-in via network config): full mapping `original → mangled` for debugging. Default OFF (footprint defense — leaving the map in `dist/` would defeat the purpose).
8. **Per-site PRNG**: `sha256(persona.id|niche|geography|seed)` consistent with batch-02 leaves; per-build subkey (`...:dom-anonymizer:v1`) so per-site mappings are stable across resume but distinct per site.
9. **Acceptance harness** at `.claude/skills/dev-anonymize-dom/test/`: golden-file fixtures, 10-site network simulation showing pairwise structural-hash similarity below threshold + zero generator metadata + distinct asset filenames per site, idempotency check (running anonymizer twice on same input produces same output).
10. **Subroutine surface**: `verify/post-anonymization` (re-checks a sanitized `dist/` for completeness), `regenerate/from-fresh-build` (full pipeline), `partial/css-only` (skip HTML rewriting — only useful for diagnostics).

**Out of scope:**

- Section-order shuffling (Leaf 7's layout-plan owns; anonymizer must NOT override).
- Content edits or rewrites (Leaf 10 owns content).
- Image transformations or SVG mangling (Leaf 6 owns images; SVG `class=""` references are rewritten as part of CSS class-name hash but SVG content otherwise untouched).
- JSON-LD payload edits (Leaf 3 owns schema; preserved verbatim).
- Sitemap/robots edits (build-phase output).
- Semantic HTML restructuring (no h1→h2 reorder, no list reflow).
- HTML/CSS minification (separate build concern; if `dev-build-astro` minifies, anonymizer operates on minified output).
- Cross-site uniqueness verification (Leaf 9's audit owns; anonymizer emits the structural hash, audit compares across sites).
- EXIF strip (Leaf 6 manifest contracts the requirement; Leaf 9 audit verifies on operator-dropped rasters; no EXIF handling here because `dist/` images are operator-prepared and pass through).

## Non-Goals

- Do not extend `dev-build-astro` with anonymization. Its surface is build orchestration; post-build sanitization is a separate concern with different invariants (no semantic edits) and different invocation context (per-site, post-build).
- Do not LLM-emit class-name mappings or DOM permutation choices. Hash-seeded mapping only. Resume byte-determinism is mandatory.
- Do not attempt to disguise that the site is Astro-built by *editorial* changes (e.g., rewriting copy to sound less templated). That is content-weaver territory and out of scope here.
- Do not write the reversibility map by default — leaving `class-name-map.json` in `dist/` defeats the footprint defense. Reversibility is operator-opt-in for debugging only.
- Do not couple the anonymizer to a specific Tailwind version. Class-name enumeration is parsed from generated CSS, not from a Tailwind-specific source. Works for any CSS framework that emits atomic classes.
- Do not run a separate CSS minifier or JS minifier. The anonymizer is class-rewriting only.
- Do not reorder sections, swap component variants, or change the layout-plan output. Leaf 7 owns those decisions.

## Deliverables

1. **Skill folder** at `.claude/skills/dev-anonymize-dom/` with `SKILL.md` declaring `workspace: seo`, `output_scope: workspace`, handoff-v1 inputs, deterministic execution contract.
2. **Generator-strip pass** at `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.mjs` removing meta tags, attributes, comments listed in scope item 2.
3. **CSS class-name hasher** at `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.mjs`: enumerates classes, builds mapping, rewrites CSS rules, rewrites HTML `class=""`, rewrites inline JS.
4. **Asset filename hasher** at `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.mjs`: renames `_astro/` directory and all references.
5. **Optional DOM permuter** at `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.mjs`: OFF by default; operator-opt-in via network config; reorders sibling elements with same role.
6. **Manifest emitter** at `.claude/skills/dev-anonymize-dom/scripts/emit-manifest.mjs`: writes `07-build/anonymizer-report.json` with the schema below.
7. **Pipeline orchestrator** at `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.mjs`: chains the four passes in order (generator-strip → class-hash → asset-hash → optional-permute → manifest emit) with halt-on-error semantics.
8. **JSON Schemas** at `.claude/skills/dev-anonymize-dom/schemas/anonymizer-report.schema.json` and `.claude/skills/dev-anonymize-dom/schemas/class-name-map.schema.json` (both JSON Schema draft 2020-12, `additionalProperties: false`, `_schema_version`).
9. **Verification subroutine** at `.claude/skills/dev-anonymize-dom/subroutines/verify/post-anonymization.md`: re-scans a sanitized `dist/` for residual generator fingerprints, residual Tailwind primitives in HTML, residual `_astro/` paths, emits `verification-report.json`.
10. **Regenerate subroutine** at `.claude/skills/dev-anonymize-dom/subroutines/regenerate/from-fresh-build.md`: runs the full pipeline; the default invocation path.
11. **Diagnostic subroutine** at `.claude/skills/dev-anonymize-dom/subroutines/partial/css-only.md`: only runs CSS class hash + reversibility map emission, useful for debugging style breaks.
12. **Acceptance harness** at `.claude/skills/dev-anonymize-dom/test/` with fixtures, idempotency test, cross-site uniqueness simulation, structural-hash variance test, generator-strip completeness test.

## Inputs Reviewed

1. Seed parent issue at `issues/P-draft-seo-satellite-network-blueprint.md` lines 489-498 (Leaf 8 spec) and lines 284-286 (footprint risk register entries this skill mitigates: generator metadata, identical DOM trees, identical asset filenames) and line 383-384 (quality gate: DOM uniqueness + generator metadata absent).
2. Per-site filesystem at seed lines 230-241 — `07-build/dist/` is the input, transformed in place.
3. Sibling Leaf 11 (`P-draft-cf-pages-deployer`) seed spec at lines ~510-520: deployer consumes the sanitized `dist/` directly. No intermediate format.
4. Sibling Leaf 9 (`P-draft-pbn-quality-audit`) seed spec at lines 500-508: audit verifies "DOM uniqueness pairwise structural-hash similarity below configured threshold" and "Generator metadata absent" — the audit consumes both `dist/` and `anonymizer-report.json`.
5. Sibling Leaf 7 (`P-draft-design-system-picker-from-pool`) plan: layout-plan owns section-level ordering and `network_structural_variance_hash`. Anonymizer must not override this; anonymizer's structural hash is at the *post-anonymization* DOM level (different scope: after Leaf 7's layout decisions are baked into HTML).
6. Sibling Leaf 1 (`P-draft-foundation-workspace-and-config`) plan: network config schema includes anonymizer thresholds and behavior flags — confirms config knobs (`structural_similarity_threshold`, `hash_length`, `reversibility_map_emit`, `dom_permutation_enabled`) live in network config.
7. Sibling Leaf 17 (orchestrator) seed spec: orchestrator runs anonymizer between `dev-build-astro` success and `cf-pages-deployer` invocation.
8. Existing skill `dev-build-astro` at `.claude/skills/dev-build-astro/SKILL.md` lines 1-50 — confirms it owns build orchestration with `output-type: log`, `workspace: development`, complex variant tables; sibling-skill placement for anonymizer is consistent.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `dev-anonymize-dom/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The transformer scripts, manifest emitter, schemas, generator-fingerprint patterns data, idempotency exclusions data, summary artifact emitter, and shared anonymizer libraries are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `dev-anonymize-dom`
- **description** (40-80 words): "Post-build sanitizer for satellite-network sites. Strips Astro generator fingerprints, hashes Tailwind class names per site (frequency-then-hash anti-recovery), renames `_astro/` directory and inner content-hashes via per-site seed salting, optionally permutes non-semantic DOM siblings. Emits `anonymizer-report.json` (full manifest) and `anonymizer-summary.json` (slim audit-readable). Halt-on-failure preserves dist/ as `dist.failed.<timestamp>/`. Cross-site filename ledger prevents per-network collisions."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs and resolve `dist/` path + per-site seed; compute `input_dist_hash` per the pinned algorithm; check idempotency manifest for early-return on identical input; pass 1 (generator-fingerprint strip per `data/generator-fingerprint-patterns.json`); pass 2 (CSS class-name frequency-then-hash enumeration + lockstep rewrite across CSS, HTML, inline JS, SVG); pass 3 (asset directory rename + inner content-hash re-salt + reference rewrite); pass 4 optional (DOM permutation if `dom_permutation_enabled`); cross-site filename collision check against network filename ledger; emit slim summary at `07-build/anonymizer-summary.json`; emit full manifest at `07-build/anonymizer-report.json`; on any pipeline failure rename `dist/` to `dist.failed.<ISO-timestamp>/` and exit; write log.
- **validation-checks** (distilled from Acceptance Criteria): 10-site network simulation shows pairwise structural-hash similarity below threshold; zero generator metadata residue; distinct asset-dir-prefix and inner-filename hashes per site; idempotency holds (second run returns early); cross-site filename collision halt fires on synthetic collision fixture; halt-on-failure preserves `dist.failed.<timestamp>/`; manifest + summary schemas validate.
- **subroutines**: partition on. Suggested mapping using recognized partitions:
  - `validation/post-anonymization` — re-scans sanitized `dist/` for residual fingerprints; emits `verification-report.json`.
  - `phases/full-pipeline` — full re-run; the default invocation path.
  - `targeted/css-classes-only-diagnostic` — only runs CSS class hash + reversibility-map emission; useful for debugging style breaks.

### Direct-authored enrichment files (post-generation edits)

- 7 scripts under `scripts/` (strip-generator-fingerprints, hash-css-classes, hash-asset-filenames, re-salt-inner-content-hashes, permute-non-semantic-dom, emit-manifest, emit-summary, run-pipeline) — TypeScript modules.
- `schemas/anonymizer-report.schema.json`, `schemas/anonymizer-summary.schema.json`, `schemas/class-name-map.schema.json` — JSON Schema, draft 2020-12, strict.
- `data/generator-fingerprint-patterns.json` — externalized pattern list for auditability and easy extension.
- `data/idempotency-exclusions.json` — default exclusions (`.DS_Store`, `.git*`, `_anonymizer_*`); operator-extensible.
- Acceptance harness under `test/` — 10-site cross-uniqueness, idempotency, generator-strip completeness, CSS rewrite correctness, asset rename completeness, DOM permutation semantic safety, manifest schema validation, reversibility default-off, inner-content-hash uniqueness, network filename ledger collision detection.
- `kit/quickref.md` template-stub filled with: per-site invocation, halt-on-failure recovery procedure, idempotency-exclusion override semantics, reversibility-map opt-in warning, PostCSS peer dependency installation, network filename ledger configuration.

### Cross-skill considerations

- Network-config field additions (Leaf 1): `structural_similarity_threshold` (default 0.6), `class_hash_length` (default 8), `asset_dir_prefix_format` (default `_a-<site-hash>`), `reversibility_map_emit` (default false), `dom_permutation_enabled` (default false), `network_filename_ledger_path`, `idempotency_exclusion_extra`. Direct edits at this leaf's implementation phase.
- Cross-site filename ledger lives at the path `network_filename_ledger_path` (Leaf 1 schema field); orchestrator (Leaf 17) owns the file's existence; this skill atomically reads and appends.
- Slim summary artifact (`anonymizer-summary.json`) is the cheap-fast surface Leaf 9 reads; full manifest is the slow-thorough surface for forensics. Leaf 9 also re-scans `dist/` defense-in-depth.
- PostCSS is declared as a peer dependency. The implementation phase asserts PostCSS is installed before generating this skill.
- No existing-skill extensions: `dev-build-astro` is left untouched; section-order remains owned by Leaf 7.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: assert PostCSS peer dependency installed; compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned template applies); verify the generated folder; direct-author the schemas and data files FIRST (scripts depend on them); direct-author scripts, harness; fill quickref stub; coordinate Leaf 1 schema additions; coordinate filename-ledger ownership with Leaf 17; coordinate summary-artifact contract with Leaf 9; run framework verification.

## Findings

1. **Sibling skill placement, not subroutine on `dev-build-astro`.** `dev-build-astro` is a heavyweight production skill owning build orchestration with workspace `development` and an extensive variant table. Bolting per-site footprint sanitization onto it pollutes its surface (different invariants, different invocation context, different workspace alignment — `seo` for the satellite-network use, not `development`). A sibling skill at `.claude/skills/dev-anonymize-dom/` is the consistent pattern with prior leaves.
2. **Section-order shuffling must NOT live in the anonymizer.** Leaf 7's layout-plan generator owns section-level ordering and produces `network_structural_variance_hash`. If the anonymizer also reorders sections, the rendered output diverges from the layout-plan, breaking dev-build-astro's source-of-truth model and potentially breaking content-weaver's per-section content placement (Leaf 10). Section reorder is layout-plan responsibility; anonymizer operates one level below at non-semantic DOM siblings within sections.
3. **Class-name hashing must rewrite consistently across CSS, HTML, and inline JS, or styles break.** Tailwind's atomic-class system ships full classes in HTML (`class="bg-blue-500 text-white px-4"`) referencing rules in the generated CSS (`.bg-blue-500 { ... }`). Renaming the HTML attribute without renaming the CSS rule kills the style. The transform must be a single coordinated mapping pass: enumerate all class names from CSS first (the source of truth for what classes exist), build the mapping, then rewrite CSS + HTML + inline JS in lockstep.
4. **Hash output naming must avoid clashing with valid CSS identifiers.** Hash output `_<site-hash>_<sequential>` is safe (leading underscore is a valid CSS identifier; alphanumeric body avoids special chars; sequential suffix is collision-free within a site). Per-site prefix is defensive — even if two sites accidentally share a CDN edge cache, their classes do not collide.
5. **Hash length: 8 hex chars is the right bar.** Site-hash prefix at 8 hex chars (32 bits) gives ~1 in 4 billion collision probability between any two sites in a network — well under any realistic network size. Sequential suffix is 1-3 chars (alphanumeric base-36) so total mangled class is `_abc12345_a` to `_abc12345_zzz` (`~46k` distinct classes per site, more than any realistic Tailwind output).
6. **Asset filename mangling: rename `_astro/` directory itself, not individual file content-hashes.** Astro emits content-hashed filenames in `_astro/` (`_astro/index.abc123.css`). Two sites built from the same template produce identical content-hashes → identical filenames. Renaming the parent directory (`_astro/` → `_a-<site-hash>/`) breaks the path fingerprint with one transform; the file-level content-hashes remain (which is fine, they are not the footprint vector — the path is). Update all references in HTML/CSS/JS in the same pass.
7. **Reversibility map default OFF; operator-opt-in for debugging.** Emitting `class-name-map.json` in `dist/` is a footprint vulnerability — anyone fetching the site can recover the original Tailwind classes and reverse-fingerprint. Default behavior emits the map only to a separate non-deployed path (`07-build/anonymizer-report.json` includes a hash-only summary, never the full mapping). Operator can opt-in to full map at `07-build/class-name-map.json` for local debugging (and must remember to scrub before deploy).
8. **Manifest is the audit contract surface, not the sanitized HTML.** Leaf 9's audit reads `anonymizer-report.json` to verify the work was done (transformations applied, structural hash recorded). The audit also re-scans `dist/` for residual fingerprints as defense-in-depth. The manifest is the cheap fast check; the re-scan is the slow thorough check.
9. **Per-site PRNG is identical-pattern to batch-02 leaves.** `sha256(persona.id|niche|geography|seed)` with subkey `:dom-anonymizer:v1`. Identical inputs → identical mangled output. Resume reproduces. Subkey allows future versions of the anonymizer to bump without breaking existing sites' resume contracts.
10. **DOM permutation default OFF.** Layout-plan + class-name hashing + asset-rename should produce sufficient structural variance for Leaf 9's threshold. DOM permutation (reordering sibling elements within sections) is operator-opt-in for paranoid networks. Defaulting it ON would risk semantic breakage (some "siblings" actually have implicit order — first/last child CSS pseudo-classes, Schema.org `position` properties).
11. **Generator-strip set must be exhaustive but conservative.** Strip `<meta name="generator">`, `<meta name="astro-*">`, `data-astro-cid-*`, `data-astro-source-*`, Astro identifying comments. Do NOT strip `<meta name="viewport">`, `<meta charset>`, semantic meta (description, og:*, twitter:*), or any user-facing content. The strip list lives in `data/generator-fingerprint-patterns.json` for auditability and easy extension when Astro adds new fingerprints.
12. **Idempotency contract.** Running anonymizer twice on the same input must produce byte-identical output. The second run reads existing `anonymizer-report.json`; if the manifest's input-hash matches the current `dist/` content-hash, return early ("already anonymized for this site+seed"). This is a resume safety net — prevents double-mangling that would produce `__abc12345_a__def67890_q` style runaway names.
13. **CSS class enumeration must handle media queries and pseudo-selectors.** A class can appear in multiple rules: `.bg-blue-500 { ... }`, `@media (...) { .bg-blue-500 { ... } }`, `.bg-blue-500:hover { ... }`. The enumerator must collect all unique class names regardless of where they appear; the rewriter must update every occurrence in every selector context.

## Decision Framing

1. **Reuse decision.** Recommended: sibling skill at `.claude/skills/dev-anonymize-dom/`. Alternative: subroutine on `dev-build-astro` (rejected — workspace mismatch, surface pollution). Open: confirm sibling.
2. **Structural-permutation strategy.** Recommended: class-name hashing + asset filename mangling + generator strip; DOM permutation OFF by default. Alternative: section shuffle ON by default (rejected — conflicts with Leaf 7). Alternative: class-name only (rejected — does not break asset-filename fingerprint). Open: confirm three-pass default + optional fourth pass.
3. **Hash length.** Recommended: 8 hex chars site-prefix + 1-3 base-36 sequential suffix. Alternatives: 6 chars (rejected — collision risk too high), 16 chars (rejected — bloats HTML/CSS). Open: confirm 8.
4. **Reversibility map default.** Recommended: OFF; opt-in via network config. Alternatives: always emit (rejected — footprint vulnerability), never emit (rejected — debugging impossible). Open: confirm opt-in.
5. **Non-semantic DOM permutation default.** Recommended: OFF; opt-in via network config. Alternatives: ON by default (rejected — semantic risk too high). Open: confirm OFF.
6. **Generator-strip pattern source.** Recommended: external JSON at `data/generator-fingerprint-patterns.json` for extensibility. Alternative: hardcoded in script (rejected — Astro versions add new patterns). Open: confirm external JSON.
7. **Manifest schema standalone vs Leaf 1 config.** Recommended: standalone at `schemas/anonymizer-report.schema.json` (per-site artifact, not network config). Open: confirm split.
8. **Idempotency mechanism.** Recommended: input-hash check in manifest enables early return. Alternative: always re-run (rejected — double-mangling risk). Open: confirm input-hash gate.
9. **Where the per-site seed comes from.** Recommended: persona handoff (`persona.id`) + network config (`niche`, `geography`, `seed`). Open: confirm.
10. **Subroutine inventory.** Recommended: three (`verify/post-anonymization`, `regenerate/from-fresh-build`, `partial/css-only`). Open: confirm.
11. **Pre/post structural hash format.** Recommended: digest of normalized DOM tree (tag names + attribute keys + child counts, no values). Emit both pre-anonymization and post-anonymization for Leaf 9 to compare. Open: confirm digest scope.

## Detailed Checklist

### A. Skill scaffolding

- [ ] Create skill folder `.claude/skills/dev-anonymize-dom/` with subdirs `subroutines/{verify,regenerate,partial}/`, `scripts/`, `schemas/`, `data/`, `kit/`, `test/`.
- [ ] Write `SKILL.md` with frontmatter: `name: dev-anonymize-dom`, `version: "1.0.0"`, `_schema_version: "1.0.0"`, `model: opus`, `tools: Read, Write, Glob, Bash`, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`, `workspace: seo`, `output_scope: workspace`.
- [ ] Declare handoff inputs: `dist_path` (the `07-build/dist/`), `persona_path`, `network_config_path`, `output_path` (where manifest is written).
- [ ] Declare handoff outputs: `manifest_path` (`07-build/anonymizer-report.json`), `log_path`.
- [ ] Document the byte-determinism contract, the idempotency gate, and the no-section-reorder constraint in SKILL.md prologue.

### B. Generator-fingerprint strip

- [ ] Write `data/generator-fingerprint-patterns.json` enumerating: meta tag patterns (`generator`, `astro-*`), attribute prefixes (`data-astro-cid-*`, `data-astro-source-*`, `data-svelte-*`, `data-vite-*`), comment patterns (`<!-- Astro -->`, `<!-- vite-*  -->`).
- [ ] Write `scripts/strip-generator-fingerprints.mjs`: walks `dist/**/*.html`, applies pattern strips, records count per pattern in manifest.
- [ ] Verify safe-list: do NOT strip `<meta name="viewport">`, `<meta charset>`, `<meta name="description">`, `<meta property="og:*">`, `<meta name="twitter:*">`, `<link rel="canonical">`, semantic ARIA attributes, or any user-facing content.
- [ ] Add per-pattern fixture tests with known-good HTML.

### C. CSS class-name hasher

- [ ] Write `scripts/hash-css-classes.mjs`.
- [ ] Step 1: enumerate every unique class name from `dist/_astro/*.css` (parse all selectors, all media queries, all pseudo-selector contexts). Use a strict CSS parser (e.g., `postcss` parser) — not regex, which misses cases like comma-separated selectors or `@supports` blocks.
- [ ] Step 2: build deterministic mapping seeded by `sha256(persona.id|niche|geography|seed):dom-anonymizer:v1`. Mapping is sorted input → sequential output: original classes sorted alphabetically, mangled output is `_<site-hash-8-hex>_<base36-seq>` starting at `a`.
- [ ] Step 3: apply mapping to every CSS rule (rewrite selectors, preserve property/value pairs, preserve all `@`-rule context).
- [ ] Step 4: apply mapping to every `class=""` attribute in `dist/**/*.html` (parse with strict HTML parser, do not regex). Handle `class="a b c"` token-split per WHATWG spec.
- [ ] Step 5: apply mapping to inline JS that references class names by string literal (e.g., `el.classList.add("bg-blue-500")`). Use AST parsing with conservative defaults — only rewrite literal strings inside `classList.*`, `className`, `setAttribute("class", ...)` patterns.
- [ ] Step 6: record mapping count, hash-prefix, and sample of 10 mappings in the manifest. Full mapping written to separate file only when reversibility opt-in is true.

### D. Asset filename hasher

- [ ] Write `scripts/hash-asset-filenames.mjs`.
- [ ] Rename `dist/_astro/` directory to `dist/_a-<site-hash-8-hex>/` (or operator-configured prefix from network config).
- [ ] Walk `dist/**/*.html`, `dist/**/*.css`, `dist/**/*.js` and rewrite every reference to `_astro/` paths with the new prefix. Handle `<link href>`, `<script src>`, `<img src>`, CSS `url()`, JS dynamic imports.
- [ ] Preserve content-hashes within filenames (do not change `index.abc123.css` part — only the parent directory).
- [ ] Record old → new directory mapping in manifest.
- [ ] Verify no residual `_astro/` references in `dist/` after the pass; halt with `RESIDUAL_ASTRO_REFERENCE` if any found.

### E. Optional non-semantic DOM permutation

- [ ] Write `scripts/permute-non-semantic-dom.mjs`. OFF by default; runs only when network config sets `dom_permutation_enabled: true`.
- [ ] Strict allow-list of permutable contexts: `<ul>` items inside `[data-permutable="true"]`, `<li>` siblings inside service grids tagged `[data-role="service-grid"]`, `<div>` siblings inside testimonial decks tagged `[data-role="testimonial-deck"]`. Component authors (theme-pack contributors) opt sections in via the data attribute.
- [ ] Hash-seeded reorder using same per-site PRNG.
- [ ] Halt with `PERMUTATION_BREAKS_SEMANTIC` if a permutable context contains `:first-child`/`:last-child` style dependencies (detected by parsing CSS for those pseudo-selectors against the context's class list).

### F. Manifest emitter

- [ ] Write `scripts/emit-manifest.mjs`.
- [ ] Schema fields: `_schema_version`, `site_id`, `persona_id`, `input_dist_hash` (sha256 of input `dist/` content tree), `pre_structural_hash`, `post_structural_hash`, `transformations`: `{generator_strips: {pattern_id: count}, css_classes_hashed: {count, hash_prefix, sample_mapping_first_10}, asset_dir_renamed: {from, to}, dom_permutations_applied: {context_id: count}}`, `reversibility_map_emitted: bool`, `_anonymizer_version`, `_seed_subkey`.
- [ ] Validate against schema before write; halt with `MANIFEST_INVALID` on validation failure.
- [ ] Idempotency check: if manifest exists at output path with matching `input_dist_hash`, log `ALREADY_ANONYMIZED` and exit cleanly without re-transforming.

### G. Pipeline orchestrator

- [ ] Write `scripts/run-pipeline.mjs`: chains generator-strip → class-hash → asset-hash → optional-permute → manifest-emit.
- [ ] Halt-on-error: any pass failure halts the pipeline; partial writes to `dist/` are flagged in error message; operator must restore from backup or re-build.
- [ ] Pre-pipeline: snapshot input `dist/` content hash for idempotency check.
- [ ] Post-pipeline: re-snapshot output `dist/` for verification subroutine consumption.

### H. JSON schemas

- [ ] Write `schemas/anonymizer-report.schema.json` matching the manifest fields above. Draft 2020-12, `additionalProperties: false`.
- [ ] Write `schemas/class-name-map.schema.json` for the optional reversibility map: `{_schema_version, site_id, mapping: {<original>: <mangled>, ...}}`.
- [ ] Add validator tests with malformed manifest fixtures rejected with named errors.

### I. Subroutine surface

- [ ] Write `subroutines/verify/post-anonymization.md`: re-scans sanitized `dist/` for residual generator fingerprints (regex sweep against pattern list), residual Tailwind primitives in HTML (any class matching `/^(bg|text|p[xytrbl]|m[xytrbl]|flex|grid|w-|h-)/` is a violation), residual `_astro/` paths. Emits `verification-report.json` with pass/fail per check.
- [ ] Write `subroutines/regenerate/from-fresh-build.md`: invokes the full pipeline; primary entry point.
- [ ] Write `subroutines/partial/css-only.md`: only runs CSS class hash + reversibility map emission; for diagnostic use when operator wants to inspect mappings without rewriting HTML.

### J. Acceptance harness

- [ ] Write `test/idempotency.test.mjs`: runs anonymizer twice on same input + seed, asserts byte-identical `dist/` and identical manifest.
- [ ] Write `test/cross-site-uniqueness.test.mjs`: simulates 10 sites with distinct seeds against the same template `dist/`, asserts pairwise structural-hash similarity below threshold (default 0.6, configurable), distinct asset directory names, distinct class name prefixes.
- [ ] Write `test/generator-strip-completeness.test.mjs`: fixture HTML containing every known generator fingerprint, asserts all are stripped after pipeline run; fixture HTML with safe-listed meta tags asserts none are stripped.
- [ ] Write `test/css-class-rewrite-correctness.test.mjs`: fixture with CSS rules + matching HTML, asserts every class in HTML resolves to a CSS rule after the rewrite (no orphan classes).
- [ ] Write `test/asset-rename-completeness.test.mjs`: asserts no `_astro/` references remain anywhere in `dist/` after the rename pass.
- [ ] Write `test/dom-permutation-semantic-safety.test.mjs`: fixture with `:first-child` styling on a permutable context, asserts pipeline halts with `PERMUTATION_BREAKS_SEMANTIC`.
- [ ] Write `test/manifest-schema.test.mjs`: validates emitted manifests against the schema.
- [ ] Write `test/reversibility-map-default-off.test.mjs`: asserts default run does NOT emit `class-name-map.json`; opt-in run does.

### K. Cross-leaf coordination flags

- [ ] Flag for synthesis: anonymizer must run AFTER `dev-build-astro` succeeds, BEFORE `cf-pages-deployer` (Leaf 11). Orchestrator (Leaf 17) owns the chain order.
- [ ] Flag for synthesis: anonymizer manifest is consumed by Leaf 9 audit. Coordinate the schema once.
- [ ] Flag for synthesis: anonymizer must NOT reorder sections (Leaf 7's layout-plan owns). Cross-cutting test asserts this.
- [ ] Flag for synthesis: per-site PRNG subkey `:dom-anonymizer:v1` is recorded in manifest; future bumps allowed but must update manifest schema.
- [ ] Flag for synthesis: network config fields (`structural_similarity_threshold`, `hash_length`, `reversibility_map_emit`, `dom_permutation_enabled`, `asset_dir_prefix_format`) live in Leaf 1's network-config schema. Coordinate at synthesis.
- [ ] Flag for synthesis: Leaf 9 audit re-scans `dist/` as defense-in-depth; do not assume manifest alone is the contract.

## Acceptance Criteria

1. Given a built `dist/` directory plus per-site seed, the skill writes sanitized `dist/` in place and emits `07-build/anonymizer-report.json`.
2. Re-running the skill on the same `dist/` + same seed produces byte-identical output (idempotent).
3. Zero `<meta name="generator">`, zero `data-astro-cid-*`, zero Astro identifying comments remain in `dist/**/*.html` after the pass.
4. Zero residual `_astro/` references remain in `dist/`; all references point to the renamed `_a-<site-hash>/` directory.
5. Every class name in `dist/**/*.html` `class=""` attributes resolves to a CSS rule in the renamed asset directory (no orphan classes from incomplete rewriting).
6. Pairwise structural-hash similarity across 10 simulated sites with distinct seeds is below the configured threshold (default 0.6).
7. Pairwise asset directory names across the same 10 sites are distinct.
8. Pairwise class-name prefixes across the same 10 sites are distinct.
9. Reversibility map is NOT written by default; opt-in flag in network config writes it to `07-build/class-name-map.json`.
10. Manifest validates against `anonymizer-report.schema.json`.
11. DOM permutation defaults OFF; opt-in produces semantic-safe reordering only on contexts tagged `[data-permutable="true"]`.
12. Halt-on-error: any pipeline failure produces a manifest with `pipeline_status: failed` and a clear error message.

## Done Means

- The skill folder ships at `.claude/skills/dev-anonymize-dom/` with all scripts, schemas, data files, kit templates, and tests.
- The acceptance harness passes end-to-end on fixture `dist/` directories.
- A 10-site simulation run produces 10 distinct sanitized outputs with structural-hash similarity below threshold.
- Synthesis reviews and signs off on the transformation set, hash strategy, manifest schema, reversibility default, and verification boundary.
- Leaves 9 (audit), 11 (deploy), and 17 (orchestrator) reference this skill's manifest as the verified contract surface.

## Addendum Log

- 2026-05-06: Coordination from Leaf 9 (`test-audit-pbn-network`). The audit leaf is now the canonical owner for network-level DOM uniqueness gating through the flat root config field `dom_structural_similarity_threshold` in `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` (`_schema_version: "0.3.0"`). This leaf should continue emitting its anonymizer report/summary and post-anonymization structural evidence, but it should not pin a competing inline cross-site threshold; the audit skill consumes the anonymizer evidence and applies the configured network threshold.

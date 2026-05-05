# Planning — Design System Picker From Pool

## User Intent Snapshot

- **Requested change**: Define the per-site design-system picker skill that selects one design system per site from `.claude/shared/design-systems/<industry>/`, enforces a no-repeat-within-network rule, and emits `05-design-system/chosen-ds.json` plus a per-site layout plan that produces structural variance even when two sites share a DS — so the satellite-network's per-site visual identity ladders cleanly into Leaf 6 (image bootstrap), Leaf 10 (content weaver), and the dev-build-astro phase.
- **Outcome sought**: A new skill (`design-pick-from-pool`) that, given an industry slug, persona handoff, network ledger, and Leaf 4 site anatomy, writes `05-design-system/chosen-ds.json` (the picked DS slug and resolved token snapshot) and `05-design-system/layout-plan.json` (per-page section sequence and component-variant choices) — fully deterministic on the same inputs, and tolerant of hand-curated pools that have no POOL.md.
- **Why this matters now**: Three downstream leaves block on this picker's contract. Leaf 6 (image bootstrap) consumes `chosen-ds.json` for token substitution. Leaf 10 (content weaver) consumes `layout-plan.json` to know which sections it must populate per page. The dev-build-astro phase consumes both to materialize the Astro project. If the picker ships without a stable contract for either output, all three downstream leaves rebuild against speculative shapes. Pinning the chosen-ds shape, the layout-plan shape, the pool-discovery rules, the no-repeat enforcement, and the pool-exhaustion behavior in planning prevents three downstream rebuilds.
- **Constraints and exclusions**: No DS generation (the DS-pool blueprint owns generation). No theme-pack scaffolding (the pool exports those). No raster generation. No image-slot overwriting (Leaf 6 owns image emission). No actual Astro build (dev-build-astro owns build). The picker is pure selection plus layout planning.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Synthesis approves the layout-plan generation strategy, the pool-exhaustion behavior, the section-catalog convention, and the chosen-ds.json + layout-plan.json schemas.

## Scope

**In scope:**

1. New skill folder `.claude/skills/design-pick-from-pool/` with `SKILL.md`, picker logic, layout-plan generator, schemas, and acceptance harness.
2. Pool-discovery contract: read `POOL.md` when present (formal pool blueprint output), fall back to globbing `<industry>/*/tokens.yaml` and synthesizing a minimal in-memory manifest when absent (hand-curated pool support).
3. No-repeat-within-network selection: read network ledger to get `chosen_ds_slug` for every prior site, exclude from candidate pool, halt with `POOL_EXHAUSTED` per the configured exhaustion strategy.
4. Pool-exhaustion strategy (operator-configurable): `halt` (default), `reuse_with_variance` (allow re-pick with bumped layout-variance seed), `block_at_network_planning` (refuse to start a network if pool size < network size).
5. Hash-seeded picker selection: deterministic given persona + network ledger + seed.
6. Per-site layout plan generation: hash-seeded section sequence + component-variant selection per page-kind, producing structural variance even when two sites share a DS.
7. Section-catalog discovery: consume the DS's `astro-theme/src/components/` inventory when present, fall back to a framework-shared catalog at `.claude/shared/section-catalogs/<industry>/sections.json` for hand-curated pools without theme-packs.
8. JSON Schema for `chosen-ds.json` (slug, token snapshot, resolved theme-pack path, library version pin).
9. JSON Schema for `layout-plan.json` (per-page section sequence with required/optional separation, component variant choices, structural-variance hash).
10. Per-page-kind layout rules: which sections are required for each page-kind (must have hero, must have one of [reviews|testimonials|trust-bar], must have CTA), which are optional with hash-seeded inclusion probability.
11. Acceptance harness: 10-site network simulation showing 10 distinct DS slugs and pairwise structural-variance score above threshold.
12. Subroutine surface: `regenerate/layout-only` for the case where Leaf 4 anatomy changes and only the layout plan needs refresh (chosen DS stays).

**Out of scope:**

- DS generation (DS-pool blueprint owns).
- Theme-pack scaffolding (DS-pool blueprint owns).
- Visual-diversity audit across the pool (DS-pool blueprint's visual-diversity-audit leaf owns).
- Cross-site layout-variance audit (Leaf 9 audit owns; this skill emits the variance hash, Leaf 9 verifies).
- Pool extension or generation triggers (operator's job; documented in helper docs but not implemented here).
- Section component implementation (theme-pack scaffolding owns; picker just references by `section_id`).
- Per-page Astro file emission (dev-build-astro owns).

## Non-Goals

- Do not call `design-create-design-system` or any DS generation skill from the picker. The pool is an external resource.
- Do not LLM-emit the layout plan. Hash-seeded catalog selection is mandatory for resume byte-determinism (consistent with batch-02 PRNG convention).
- Do not couple the picker to the formal DS-pool blueprint. The picker must work against hand-curated pools (the seed explicitly says satellite-network ships first, pool blueprint formalizes hand-curation later).
- Do not enforce diversity quotas across the pool inside the picker. The pool's own diversity audit handles that; the picker just consumes already-diverse-enough DSes.
- Do not embed token values from `tokens.yaml` directly into the layout plan. The layout plan references `chosen-ds.json` by slug; consumers join the two.
- Do not let the picker rewrite the network ledger. Network ledger is owned by the orchestrator (Leaf 17); picker reads it, never writes it.

## Deliverables

1. **Skill folder** at `.claude/skills/design-pick-from-pool/` with `SKILL.md` declaring `workspace: seo`, `output_scope: workspace`, handoff-v1 inputs, deterministic execution contract.
2. **Pool reader** at `.claude/skills/design-pick-from-pool/scripts/read-pool.mjs` that reads `POOL.md` when present and synthesizes a manifest from filesystem when absent.
3. **Picker** at `.claude/skills/design-pick-from-pool/scripts/pick-ds.mjs` that applies no-repeat-within-network rule, hash-seeded selection, and exhaustion strategy.
4. **Layout-plan generator** at `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs` that reads anatomy + page-kind layout rules + section catalog and emits `layout-plan.json`.
5. **Section-catalog reader** at `.claude/skills/design-pick-from-pool/scripts/read-section-catalog.mjs` that consumes the DS's `astro-theme/src/components/` when present, falls back to the shared catalog otherwise.
6. **JSON Schemas** at `.claude/skills/design-pick-from-pool/schemas/chosen-ds.schema.json` and `.claude/skills/design-pick-from-pool/schemas/layout-plan.schema.json` (both JSON Schema draft 2020-12, `additionalProperties: false`, `_schema_version`).
7. **Page-kind layout rules** at `.claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json` defining required and optional sections per page-kind.
8. **Shared section-catalog fallback** at `.claude/shared/section-catalogs/<industry>/sections.json` (one per industry, hand-curated for v1) listing the canonical section IDs and per-page-kind compatibility flags.
9. **Acceptance harness** at `.claude/skills/design-pick-from-pool/test/` with golden-file fixtures for hand-curated and POOL.md-driven pools, 10-site uniqueness check, and layout-variance check.
10. **Subroutine** `subroutines/regenerate/layout-only` for partial regeneration when only anatomy changed.
11. **Operator documentation** at `.claude/skills/design-pick-from-pool/kit/pool-curation-quickref.md` explaining the hand-curated pool minimal contract (just `tokens.yaml` per DS folder) so operators can stand up a pool before the formal pool blueprint exists.

## Inputs Reviewed

1. Seed parent issue at `issues/P-draft-seo-satellite-network-blueprint.md` lines 476-485 (Leaf 7 spec) and lines 296-304 (image-folder coordination — Leaf 6 receives chosen-ds.json) and line 351 (operator-tooling DS bootstrap reuses `design-create-design-system` for a fixed Tamdoma persona — non-blocking for picker but informs DS-pool reuse pattern).
2. Per-site filesystem at seed lines 230-241 — `05-design-system/chosen-ds.json` and `05-design-system/layout-plan.json` are the picker's outputs.
3. Quality-gate at seed line 384 (DOM uniqueness pairwise structural-hash similarity threshold) — Leaf 9 audit consumes both `chosen-ds.json` (for slug uniqueness) and `layout-plan.json` (for structural variance).
4. Sibling DS-pool blueprint seed at `issues/P-draft-seo-design-system-pool-blueprint.md` lines 79-118 (pool filesystem convention), lines 122-133 (POOL.md schema), lines 149-161 (Astro theme-pack contract), lines 163-165 (SVG slot coordination with satellite-network), lines 73-77 (dependency order: satellite-network ships first, pool blueprint formalizes hand-curation later).
5. Existing skill `design-create-design-system` at `.claude/skills/design-create-design-system/SKILL.md` — confirms the picker should not call generation; pool is the only source.
6. Existing skill `design-create-mockup` at `.claude/skills/design-create-mockup/SKILL.md` lines 60-99 — confirms section catalog and component library are first-class concepts in the framework, but design-create-mockup's library is per-variant (creative exploration), whereas the satellite-network picker needs a deterministic per-site catalog.
7. Sibling Leaf 4 (`P-draft-randomize-page-anatomy`) plan: page anatomy ships `pages[].slug` and `pages[].kind` — confirms anatomy contract for layout-plan generation.
8. Sibling Leaf 6 (`P-draft-image-folder-bootstrap-and-helper-prompt`) plan: receives `chosen-ds.json` for token substitution — confirms downstream contract.
9. Sibling Leaf 1 (`P-draft-foundation-workspace-and-config`) plan: network config schema includes pool-related fields — confirms the picker's config knobs (`pool_exhaustion_strategy`, `layout_variance_seed_offset`) live in network config.
10. Sibling Leaf 17 (orchestrator) seed spec: orchestrator owns the network ledger — confirms picker reads but never writes it.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `design-pick-from-pool/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The pool reader, picker, layout-plan generator, schemas, layout-rules table, shared section-catalog under `.claude/shared/`, and operator quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `design-pick-from-pool`
- **description** (40-80 words): "Selects one design system per satellite-network site from `.claude/shared/design-systems/<industry>/` via hash-seeded picker enforcing no-repeat-within-network. Emits `05-design-system/chosen-ds.json` with embedded token snapshot and per-DS drift hash, plus `05-design-system/layout-plan.json` with three-axis variance (anchored section sequence + optional-section inclusion + component-variant choice). Default pool-exhaustion strategy is `block_at_network_planning`. Supports both POOL.md-driven and hand-curated pool discovery."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): validate inputs (industry, persona, network ledger, anatomy); read pool via dual-mode discovery (POOL.md when present, hand-curated filesystem fallback when absent); apply no-repeat filter against ledger; hash-seeded pick from candidate set; halt with `POOL_EXHAUSTED` per the configured strategy; resolve token snapshot from picked DS's `tokens.yaml`; compute `_ds_snapshot_hash` for drift detection; read section catalog (theme-pack first, shared catalog fallback); generate three-axis variance layout plan; assert minimum cross-site layout-variance score (≥40%); validate against `chosen-ds.schema.json` and `layout-plan.schema.json`; write artifacts and log.
- **validation-checks** (distilled from Acceptance Criteria): 10-site network simulation produces 10 distinct DS slugs; pairwise structural-variance score ≥40% between any two same-DS sites; per-DS hash drift halts on resume; POOL.md mode lock prevents silent drift; `dry_run_pool_check` returns accurate `would_exhaust` without side effects; reference examples per pool mode validate.
- **subroutines**: partition on. Suggested mapping using recognized partitions:
  - `targeted/regenerate-layout-only` — anatomy changed; chosen DS stays; only re-emit layout-plan.json.
  - `discovery/dry-run-pool-check` — orchestrator pre-flight; returns `{pool_size, available_size, would_exhaust}` without side effects.

### Direct-authored enrichment files (post-generation edits)

- 5 scripts under `scripts/` (read-pool, pick-ds, generate-layout-plan, read-section-catalog, etc.) — TypeScript modules.
- `schemas/chosen-ds.schema.json`, `schemas/layout-plan.schema.json`, `schemas/section-catalog.schema.json`, `schemas/component-manifest.schema.json` — JSON Schema, draft 2020-12, strict.
- `data/page-kind-layout-rules.json` — committed in this brief for all 14 page-kinds (anchored_start, anchored_end, required_middle, optional_middle with inclusion_probability per optional section).
- Shared section-catalog at `.claude/shared/section-catalogs/<industry>/sections.json` with declared variant-density floors enforced by harness.
- `kit/pool-curation-quickref.md` template-stub filled with: hand-curated pool minimal contract, 12 sample DS folder names per v1 industry (hvac, plumbing, roofing, electrical), POOL.md mode-lock semantics.
- Acceptance harness under `test/` — pool drift, layout-variance floor, hand-curated pool, POOL.md mode lock, Leaf 4 enum coverage.
- `kit/quickref.md` template-stub filled with: per-site invocation, pool-exhaustion strategy decision, layout-variance score interpretation, drift-handling on resume, the orchestrator pre-flight contract.

### Cross-skill considerations

- Page-kind enum cross-leaf invariant with Leaf 4 (lockstep at synthesis).
- Network-config field additions (Leaf 1): `pool_exhaustion_strategy`, `layout_variance_seed_offset`, `picker_seed`, `layout_variance_floor_pct`, `layout_variance_retry_budget`. Direct edits at this leaf's implementation phase.
- Section-catalog schema is consumed by the formal DS-pool blueprint (separate downstream seed) and by `dev-build-astro` at run time. Both contracts pinned in this leaf.
- Orchestrator (Leaf 17) calls `dry-run-pool-check` at network planning before per-site work; ledger is owned by orchestrator and read-only here.
- No existing-skill extensions: `design-create-design-system` is not called and not modified.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned template applies); verify the generated folder; direct-author the schemas, layout-rules table, shared section-catalog FIRST (other components depend on them); direct-author scripts, examples, harness; fill quickref + pool-curation-quickref stubs; coordinate `pool_exhaustion_strategy` etc. into Leaf 1 schema; run framework verification; record orchestrator-coordination tasks for `dry-run-pool-check` integration.

## Findings

1. **Pool discovery must support both POOL.md-driven and hand-curated modes from day one.** The DS-pool blueprint explicitly depends on satellite-network shipping first (DS-pool seed line 73). The picker therefore lands in production before any POOL.md exists. Hand-curated mode is the v1 reality; POOL.md-driven mode is the v2+ optimization. Both must be first-class.
2. **Hand-curated pool contract is just `tokens.yaml` per DS folder.** Operators standing up a pool by hand will not produce `design-system.md`, `astro-theme/`, or `README.md` initially. The picker must extract everything it needs (slug, archetype hint, dominant color, typography pairing) from `tokens.yaml` plus the folder name. Slug = folder name. Archetype hint and dominant color are parsed from the slug (per pool blueprint slug convention `<archetype-keyword>-<style-keyword>-<dominant-color>`).
3. **No-repeat-within-network rule is uncompromisable.** The seed's acceptance criterion (line 484) is "10 sites in one network use 10 distinct DSes". A repeat is an immediate manual-review red flag — same logo style + same color palette + same typography across two sibling sites is the strongest visual footprint a network can produce. The picker's primary loop is candidate filtering by ledger.
4. **Pool-exhaustion strategy must be operator-configurable, with safe default.** Three realistic strategies: (a) `halt` — refuse to pick when pool exhausted, force operator to expand pool; (b) `reuse_with_variance` — allow re-pick with maximum layout-variance seed offset to push structural difference; (c) `block_at_network_planning` — refuse to start a network if pool size < target site count. Default `halt` because it surfaces the issue at the right moment (per-site picker invocation) and stops degradation. Operator can switch to `reuse_with_variance` knowingly when pool growth is impractical.
5. **Layout-plan generation must be hash-seeded catalog selection, not LLM-emitted.** Same rationale as Leaves 2-6: byte-determinism on resume. LLM-emitted section ordering drifts across model versions and temperatures, breaking resume. Catalog selection from a per-page-kind required/optional schema is deterministic and gives sufficient structural variance when seeded with `sha256(persona.id|chosen_ds_slug|page.slug|seed)`.
6. **Structural variance comes from three independent axes, not just section ordering.** Pure section-order shuffling is not enough variance; reordering "Hero → ServiceGrid → ReviewCard" to "Hero → ReviewCard → ServiceGrid" is barely visible. Three axes: (a) section-order shuffle within bounds (some sections are anchored, some are free), (b) optional-section inclusion (each optional section has a hash-seeded inclusion probability), (c) component-variant choice per section (e.g., `ServiceGrid` has variants `3-col-with-icons`, `2-col-with-images`, `4-col-compact`). Combined entropy across three axes produces visible per-site difference.
7. **Section catalog must distinguish "anchored" from "free" sections per page-kind.** A `home` page must lead with `Hero` and end with `Footer` (anchored at start and end). The middle is a hash-seeded shuffle of selected optional sections. Without anchored markers, the picker could emit `Footer → Hero → ServiceGrid` and break the page.
8. **Component-variant choice must reference variants the theme-pack actually ships.** When the chosen DS has a theme-pack (`astro-theme/src/components/`), the picker reads the available component files and their declared variants (from a per-component manifest). When no theme-pack exists (hand-curated pool), the picker references the shared section catalog's declared variants. dev-build-astro is responsible for resolving the variant — it falls back to a generic component if the theme-pack does not implement the chosen variant.
9. **Page-kind enum must match Leaf 4 exactly.** The 14-page-kind enum from Leaf 4 (`fake_business`: home/service/service_city/about/contact/blog_post; `review_or_comparison`: home/topn_list/provider_review/comparison/about; `info_or_blog`: home/article/topic_hub/about) drives the layout-rules table. Drift between Leaf 4 and Leaf 7 means some page kinds get no layout plan and dev-build-astro fails.
10. **Token snapshot in `chosen-ds.json` should be embedded, not referenced.** The picker writes the resolved `tokens.yaml` content into `chosen-ds.json` so downstream consumers (Leaves 6, 10, dev-build-astro) have a single read instead of a join. This duplicates the token data per site but keeps the per-site filesystem self-contained — important because the satellite-network ledger may move sites between hosting accounts and the per-site `06-deliverables/` folder is the unit of portability.
11. **Library version pin protects against pool drift.** When operator extends the pool with a new DS or the formal pool blueprint regenerates, existing sites' `chosen-ds.json` should still resolve identically. The picker writes `_pool_snapshot_version` (the pool's POOL.md generation timestamp or hash of all `tokens.yaml` files when no POOL.md exists) into `chosen-ds.json`. Resume halts with `POOL_VERSION_DRIFT` if the pool changed since the picker ran. Operator decides to re-pick or accept.
12. **Network ledger reads must be transactional-ish.** Two parallel picker invocations (e.g., orchestrator dispatches site-A and site-B picker simultaneously) could both read an empty ledger and pick the same DS. v1 ships single-site-at-a-time orchestration (no parallel picker calls), but the contract should document this explicitly so future parallelization knows the constraint. Per the DS-pool seed pattern, picker is sequential within a network even when other phases parallelize.
13. **Operator quickref doc is a real deliverable.** The skill ships before the formal pool blueprint exists. Operators need a concrete recipe: "drop `tokens.yaml` per DS folder under `.claude/shared/design-systems/<industry>/<slug>/`, name the folder `<archetype>-<style>-<color>`, that is enough for the picker to find them." Without this, operators will email asking what to do; with it, the skill is self-bootstrapping.

## Decision Framing

1. **Pool discovery mode (POOL.md vs filesystem).** Recommended: dual-mode — read POOL.md when present, fall back to filesystem manifest synthesis otherwise. Open: confirm the fallback shape and whether to log a warning when falling back so operator notices missing POOL.md.
2. **Pool-exhaustion strategy default.** Recommended: `halt` as default; document `reuse_with_variance` and `block_at_network_planning` as operator-set alternatives in network config. Open: confirm `halt` is the right default vs `block_at_network_planning` for safety-first.
3. **Layout-plan generation strategy.** Recommended: hash-seeded catalog selection (deterministic). Alternatives considered: (a) LLM-emit section ordering (rejected — non-deterministic), (b) random selection (rejected — not reproducible). Open: confirm catalog-selection is the only acceptable choice.
4. **Section-catalog source priority.** Recommended: theme-pack's component inventory first, shared catalog fallback second. Open: confirm fallback is required for v1 (hand-curated pools without theme-packs) or whether to halt with a clear error.
5. **Three-axis variance vs single-axis.** Recommended: section-order + optional-inclusion + component-variant. Alternative: single-axis (section-order only — rejected as too low entropy). Open: confirm three axes is the right floor.
6. **Layout-rule schema design.** Recommended: per-page-kind table with `anchored_start: [...]`, `anchored_end: [...]`, `required_middle: [...]`, `optional_middle: [...]` (each optional section with `inclusion_probability` and `compatible_variants`). Open: confirm structure or revise.
7. **Token snapshot embedding vs reference.** Recommended: embed full token snapshot into `chosen-ds.json` for per-site self-containment. Open: confirm vs reference-by-slug-only.
8. **Pool-version pinning.** Recommended: write `_pool_snapshot_version` into `chosen-ds.json`; resume halts on drift. Open: confirm vs allowing silent drift.
9. **Where the operator quickref lives.** Recommended: `.claude/skills/design-pick-from-pool/kit/pool-curation-quickref.md`. Alternative: in the issue series readme. Open: confirm location.
10. **Subroutine inventory.** Recommended: ship one subroutine `regenerate/layout-only`. Alternative: two subroutines (also `regenerate/picker-only` for the case where ledger changes but anatomy stays). Open: confirm count.
11. **Cross-leaf coordination on POOL.md schema.** The DS-pool blueprint defines POOL.md schema. The picker reads it. If the pool blueprint changes the schema, the picker must adapt. Recommended: pin the read-side contract in this skill's schema files (`pool-manifest-read.schema.json`) and reject unknown POOL.md versions with `POOL_MANIFEST_VERSION_MISMATCH`. Open: confirm read-side contract pinning.

## Detailed Checklist

### A. Skill scaffolding

- [ ] Create skill folder `.claude/skills/design-pick-from-pool/` with subdirs `subroutines/regenerate/`, `scripts/`, `schemas/`, `data/`, `kit/`, `test/`.
- [ ] Write `SKILL.md` with frontmatter: `name: design-pick-from-pool`, `version: "1.0.0"`, `_schema_version: "1.0.0"`, `model: opus`, `tools: Read, Write, Glob, Bash`, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`, `workspace: seo`, `output_scope: workspace`.
- [ ] Declare handoff inputs: `industry_slug`, `persona_path`, `network_ledger_path`, `site_anatomy_path`, `network_config_path`, `output_path`.
- [ ] Declare handoff outputs: `deliverable_dir` (the site's `05-design-system/`), `log_path`.
- [ ] Document the byte-determinism contract and the dual pool-discovery mode in SKILL.md prologue.
- [ ] Document the no-repeat-within-network rule and pool-exhaustion strategy options in SKILL.md.

### B. Pool discovery

- [ ] Write `scripts/read-pool.mjs`: detects `POOL.md` at `.claude/shared/design-systems/<industry>/POOL.md`; if present, parses the per-DS table to build the manifest; if absent, globs `<industry>/*/tokens.yaml`, parses folder names per slug convention, builds in-memory manifest with synthesized fields (audit score = null, theme-pack path = `<slug>/astro-theme/` if exists, archetype-hint and dominant-color parsed from slug).
- [ ] On fallback, log `POOL_MANIFEST_FALLBACK` warning (non-blocking) so operator knows to formalize.
- [ ] Halt with `POOL_NOT_FOUND` if the industry folder does not exist.
- [ ] Halt with `POOL_EMPTY` if the industry folder exists but contains no DS subfolders.
- [ ] Halt with `POOL_MANIFEST_VERSION_MISMATCH` if POOL.md declares a `_schema_version` the skill does not support.

### C. Picker selection

- [ ] Write `scripts/pick-ds.mjs`: reads pool manifest, reads network ledger, computes `available = pool - already_picked`.
- [ ] If `available` is non-empty: hash-seeded select from `available` using `sha256(persona.id|industry|seed)` modulo `available.length`. Deterministic given inputs.
- [ ] If `available` is empty: apply pool-exhaustion strategy from network config (`halt` default, `reuse_with_variance`, `block_at_network_planning`).
- [ ] On `halt`: emit `POOL_EXHAUSTED` with manifest path and ledger snapshot; refuse to write outputs.
- [ ] On `reuse_with_variance`: re-pick from full pool with hash-seeded selection bumped by `_reuse_generation` counter; record `_reuse_generation: <n>` in `chosen-ds.json`.
- [ ] On `block_at_network_planning`: this strategy halts before the picker runs (orchestrator-level enforcement); picker never sees this branch but the schema must declare it.

### D. Layout-plan generation

- [ ] Write `scripts/generate-layout-plan.mjs`: reads anatomy.pages, reads `data/page-kind-layout-rules.json`, reads section catalog (theme-pack first, shared fallback otherwise), emits per-page section sequence.
- [ ] Per page: pick anchored_start sections in declared order, hash-seeded shuffle of `required_middle`, hash-seeded inclusion of each `optional_middle` section per its `inclusion_probability`, hash-seeded shuffle of selected optionals, anchored_end sections in declared order.
- [ ] Per section: hash-seeded variant choice from `compatible_variants` array.
- [ ] Hash seed per page: `sha256(persona.id|chosen_ds_slug|page.slug|seed)`.
- [ ] Compute `structural_variance_hash` per page (a digest over the final section sequence + variants) and emit at the page level for Leaf 9 audit consumption.
- [ ] Compute `network_structural_variance_hash` over all pages (a digest of the per-page hashes) for cross-site uniqueness checks.

### E. Section-catalog reader

- [ ] Write `scripts/read-section-catalog.mjs`: detects DS theme-pack at `<chosen-ds>/astro-theme/src/components/`; if present, reads per-component manifest (`<component>.manifest.json`) listing variants and per-page-kind compatibility.
- [ ] If theme-pack absent: reads `.claude/shared/section-catalogs/<industry>/sections.json` as fallback.
- [ ] Halt with `SECTION_CATALOG_MISSING` if neither source exists for the industry.
- [ ] Validate every section referenced in `page-kind-layout-rules.json` resolves in the chosen catalog; halt with `SECTION_NOT_AVAILABLE` if not.

### F. Page-kind layout rules

- [ ] Write `data/page-kind-layout-rules.json` covering every Leaf 4 page-kind.
- [ ] Per page-kind: `anchored_start` (e.g., `["Header", "Hero"]`), `anchored_end` (e.g., `["Footer"]`), `required_middle` (sections that must appear), `optional_middle` (sections with `inclusion_probability` 0-1 and `compatible_variants` array).
- [ ] Document the rule shape in SKILL.md so synthesis can spot drift.
- [ ] Validate Leaf 4 page-kind enum coverage in the harness.

### G. Shared section catalog

- [ ] Create `.claude/shared/section-catalogs/<industry>/` directory for each industry the satellite-network targets in v1 (start with `hvac`, `plumbing`, `roofing`, `electrical`).
- [ ] Per-industry `sections.json`: list of canonical section IDs (`Header`, `Hero`, `ServiceGrid`, `ReviewCard`, `ArticleHero`, `ContactBlock`, `FAQBlock`, `Testimonial`, `TrustBar`, `CTA`, `Footer`, etc.) with per-page-kind compatibility flags and per-section variant declarations.
- [ ] Document that this is the v1 fallback; the formal DS-pool blueprint's theme-pack components supersede when present.

### H. JSON schemas

- [ ] Write `schemas/chosen-ds.schema.json`: `_schema_version`, `chosen_ds_slug`, `industry`, `pool_path`, `pool_snapshot_version`, `theme_pack_path` (nullable when no theme-pack), `tokens` (embedded snapshot of tokens.yaml), `archetype_hint`, `dominant_color`, `_reuse_generation` (default 0), `_picked_at`.
- [ ] Write `schemas/layout-plan.schema.json`: `_schema_version`, `site_id`, `chosen_ds_slug`, `pages` (array). Per-page: `slug`, `kind`, `section_sequence` (array of `{section_id, variant, source: anchored_start|required_middle|optional_middle|anchored_end}`), `structural_variance_hash`. Top-level: `network_structural_variance_hash`.
- [ ] Both schemas: JSON Schema draft 2020-12, `additionalProperties: false`, explicit enums for known string fields.
- [ ] Add validator tests rejecting malformed shapes with named errors.

### I. Subroutine surface

- [ ] Write `subroutines/regenerate/layout-only.md`: re-runs layout-plan generation when Leaf 4 anatomy changed but chosen DS is preserved. Reads existing `chosen-ds.json` for slug, regenerates only `layout-plan.json`. Halts if `chosen-ds.json` is absent or corrupt.

### J. Acceptance harness

- [ ] Write `test/determinism.test.mjs`: runs the full skill twice with identical inputs against a fixture pool, asserts byte-identical `chosen-ds.json` and `layout-plan.json`.
- [ ] Write `test/no-repeat-10-sites.test.mjs`: simulates a 10-site network with a 12-DS pool, runs picker per site sequentially, asserts 10 distinct slugs in the ledger.
- [ ] Write `test/pool-exhaustion-halt.test.mjs`: simulates an 8-site network with a 5-DS pool under `halt` strategy, asserts `POOL_EXHAUSTED` raised on site 6.
- [ ] Write `test/pool-exhaustion-reuse.test.mjs`: same setup under `reuse_with_variance`, asserts site 6 re-picks from full pool with `_reuse_generation: 1` and structurally distinct layout.
- [ ] Write `test/hand-curated-pool.test.mjs`: pool fixture with no POOL.md, only `tokens.yaml` per folder, asserts picker still works and emits `POOL_MANIFEST_FALLBACK` warning.
- [ ] Write `test/layout-variance-cross-site.test.mjs`: two sites pick the same DS (forced via `_reuse_generation`), asserts their `network_structural_variance_hash` differs and at least 50% of pages have different `section_sequence`.
- [ ] Write `test/layout-rules-vs-leaf4-anatomy.test.mjs`: imports Leaf 4's emitted page-kind enum (or snapshot fixture) and asserts `page-kind-layout-rules.json` covers exactly those kinds.
- [ ] Write `test/section-catalog-fallback.test.mjs`: fixture pool with theme-pack-less DS, asserts shared catalog is used and no `SECTION_NOT_AVAILABLE` errors.
- [ ] Write `test/pool-version-drift.test.mjs`: simulates pool change between picker runs, asserts `POOL_VERSION_DRIFT` raised on resume.

### K. Operator documentation

- [ ] Write `kit/pool-curation-quickref.md`: minimal recipe for hand-curated pool — folder name = slug per `<archetype>-<style>-<color>` convention; only required file per DS folder is `tokens.yaml`; framework synthesizes everything else; expand to full pool when DS-pool blueprint ships.
- [ ] Include an example: 12 sample DS folder names for `hvac` industry covering archetypes the picker can use.

### L. Cross-leaf coordination flags

- [ ] Flag for synthesis: page-kind enum lockstep with Leaf 4 (hard precondition).
- [ ] Flag for synthesis: `chosen-ds.json` schema is consumed by Leaf 6 (image bootstrap) and dev-build-astro; coordinate once.
- [ ] Flag for synthesis: `layout-plan.json` schema is consumed by Leaf 10 (content weaver) and dev-build-astro; coordinate once.
- [ ] Flag for synthesis: Leaf 9 audit consumes `chosen-ds.json` for slug uniqueness verification and `layout-plan.json` for structural variance verification.
- [ ] Flag for synthesis: orchestrator (Leaf 17) owns the network ledger; picker reads it but never writes. Orchestrator updates ledger after picker returns successfully.
- [ ] Flag for synthesis: pool blueprint POOL.md schema must round-trip with picker's read-side schema (`pool-manifest-read.schema.json`); coordinate at synthesis boundary.

## Acceptance Criteria

1. Given an industry, persona, network ledger, anatomy, and network config, the skill writes `05-design-system/chosen-ds.json` and `05-design-system/layout-plan.json`.
2. Re-running the skill on the same inputs produces byte-identical outputs.
3. 10 sequential picker invocations against a 12-DS pool produce 10 distinct `chosen_ds_slug` values.
4. Pool-exhaustion under `halt` strategy raises `POOL_EXHAUSTED` cleanly with operator-actionable error.
5. Pool-exhaustion under `reuse_with_variance` re-picks with bumped `_reuse_generation` and produces a structurally distinct `layout-plan.json` from the original site's plan (at least 50% of pages differ in `section_sequence`).
6. Hand-curated pool (no POOL.md) works with only `tokens.yaml` per DS folder; emits `POOL_MANIFEST_FALLBACK` warning.
7. Page-kind enum in `page-kind-layout-rules.json` matches Leaf 4's emitted enum exactly (verified by harness).
8. Section catalog falls back to `.claude/shared/section-catalogs/<industry>/sections.json` when DS theme-pack is absent.
9. Cross-site layout-variance: two sites picking the same DS produce different `network_structural_variance_hash` values.
10. Pool-version drift raises `POOL_VERSION_DRIFT` on resume; operator decides to re-pick or accept.
11. JSON schemas validate `chosen-ds.json` and `layout-plan.json`; malformed inputs fail with named errors.

## Done Means

- The skill folder ships at `.claude/skills/design-pick-from-pool/` with all scripts, schemas, data files, kit templates, and tests in place.
- The shared section catalogs ship at `.claude/shared/section-catalogs/<industry>/sections.json` for the v1 industries.
- The acceptance harness passes end-to-end on POOL.md-driven and hand-curated fixtures.
- A sample 10-site network simulation produces 10 distinct DS slugs and structurally varied layout plans.
- Synthesis reviews and signs off on the layout-plan generation strategy, pool-exhaustion behavior, section-catalog convention, schemas, and embed-vs-reference token snapshot decision.
- Leaves 6, 9, 10, 17, and the dev-build-astro phase reference this skill's outputs as the verified contract surface.

## Addendum Log

- (none yet)

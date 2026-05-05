# Planning — Design System Picker From Pool

## User Intent Snapshot

- **Requested change**: Define the per-site design-system picker skill that selects one design system per site from `.claude/shared/design-systems/<industry>/`, enforces a no-repeat-within-network rule, and emits `05-design-system/chosen-ds.json` plus a per-site layout plan that produces structural variance even when two sites share a DS — so the satellite-network's per-site visual identity ladders cleanly into Leaf 6 (image bootstrap), Leaf 10 (content weaver), and the dev-build-astro phase.
- **Outcome sought**: A new skill (`design-pick-from-pool`) that, given an industry slug, persona handoff, network ledger, and Leaf 4 site anatomy, writes `05-design-system/chosen-ds.json` (the picked DS slug, embedded token snapshot, and per-DS drift hash) and `05-design-system/layout-plan.json` (per-page section sequence and component-variant choices) — fully deterministic on the same inputs, and tolerant of hand-curated pools that have no POOL.md.
- **Why this matters now**: Three downstream leaves block on this picker's contract. Leaf 6 consumes `chosen-ds.json` for token substitution. Leaf 10 consumes `layout-plan.json` to know which sections it must populate per page. The dev-build-astro phase consumes both. Pinning the chosen-ds shape, the layout-plan shape, the pool-discovery rules, the no-repeat enforcement, the layered exhaustion model, and the variance contract in planning prevents three downstream rebuilds.
- **Constraints and exclusions**: No DS generation (the DS-pool blueprint owns generation). No theme-pack scaffolding (the pool exports those). No raster generation. No image-slot overwriting (Leaf 6 owns image emission). No actual Astro build (dev-build-astro owns build). No operator-policy escape hatches inside the picker (drift acceptance is orchestrator/repair scope, not picker scope). The picker is pure selection plus layout planning.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Synthesized — all open questions resolved. Awaiting user approval to advance to implementation phase.

## Scope

**In scope:**

1. New skill folder `.claude/skills/design-pick-from-pool/` with `SKILL.md`, picker logic, layout-plan generator, schemas, and acceptance harness.
2. Pool-discovery contract: read POOL.md's machine-readable manifest block when present (mode-locked), fall back to globbing `<industry>/*/tokens.yaml` and synthesizing a minimal in-memory manifest when POOL.md is absent (hand-curated pool support).
3. No-repeat-within-network selection: read network ledger to get `chosen_ds_slug` for every prior site, exclude from candidate pool.
4. Layered pool-exhaustion model: orchestrator preflight enforces operator policy at network planning gate; per-site picker enforces an unconditional `available > 0` invariant check at pick time. The two layers are independent and both always run.
5. Pool-exhaustion strategies (operator-configurable): `block_at_network_planning` (default, refuses short-pool networks at planning unless `reuse_with_variance` is enabled), `halt` (per-site halt only; no preflight refusal), `reuse_with_variance` (allow re-pick with bumped layout-variance seed once pool is exhausted).
6. Hash-seeded picker selection: deterministic given persona + industry + seed; candidates are lexicographically sorted by slug before hash-modulo selection so filesystem order cannot affect output.
7. Per-site layout plan generation: hash-seeded section sequence + component-variant selection per page-kind, producing structural variance even when two sites share a DS under reuse paths.
8. Section-catalog discovery: consume the DS's `astro-theme/src/components/` inventory when present (formal mode); fall back to a framework-shared catalog at `.claude/shared/section-catalogs/<industry>/sections.json` only when there is no theme-pack at all (hand-curated mode).
9. JSON Schema for `chosen-ds.json` (slug, embedded token snapshot, ds-snapshot hash, pool-manifest hash, theme-pack path/version, reuse generation).
10. JSON Schema for `layout-plan.json` (per-page section sequence with required/optional separation, component variant choices, structural-variance hash).
11. Per-page-kind layout rules covering all 14 Leaf 4 page-kinds, committed in this brief's `## Layout Rules Table` deliverable.
12. Variant-density floor on the shared section catalog: ≥4 optional sections per page-kind, ≥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer.
13. Layout-variance contract: ≥40% of pages must differ in `section_sequence` between two same-DS sites; harness verifies the catalog can meet the floor under forced same-DS fixtures; runtime enforces the floor when `reuse_with_variance` is active (retry budget 3, halt with `LAYOUT_VARIANCE_FLOOR_NOT_MET` on exhaustion).
14. Acceptance harness: 10-site network simulation showing 10 distinct DS slugs, pairwise structural-variance score above floor under forced reuse fixture, drift behavior, mode-lock behavior, Leaf 4 enum coverage.
15. Subroutine surface: two subroutines — `targeted/regenerate-layout-only` (anatomy changed, chosen DS preserved) and `discovery/dry-run-pool-check` (orchestrator preflight, side-effect-free).

**Out of scope:**

- DS generation (DS-pool blueprint owns).
- Theme-pack scaffolding (DS-pool blueprint owns).
- Visual-diversity audit across the pool (DS-pool blueprint's visual-diversity-audit leaf owns).
- Cross-site network-level layout-variance audit (Leaf 9 owns; the picker emits the variance hashes, Leaf 9 verifies network-wide).
- Pool extension or generation triggers (operator's job; documented in helper docs but not implemented here).
- Section component implementation (theme-pack scaffolding owns; picker just references by `section_id`).
- Per-page Astro file emission (dev-build-astro owns).
- Operator-policy drift acceptance (orchestrator resume command or manual repair flow owns; the picker just halts and reports `{old_hash, new_hash, ds_path}`).

## Non-Goals

- Do not call `design-create-design-system` or any DS generation skill from the picker. The pool is an external resource.
- Do not LLM-emit the layout plan. Hash-seeded catalog selection is mandatory for resume byte-determinism.
- Do not couple the picker to the formal DS-pool blueprint. The picker must work against hand-curated pools.
- Do not enforce diversity quotas across the pool inside the picker. The pool's own diversity audit handles that.
- Do not embed token values from `tokens.yaml` directly into the layout plan. The layout plan references `chosen-ds.json` by slug; consumers join the two.
- Do not let the picker rewrite the network ledger. The orchestrator (Leaf 17) owns the ledger; picker reads only.
- Do not implement a picker-side `accept_drift` flag. Acceptance of `DS_SNAPSHOT_DRIFT` belongs to the orchestrator resume command or a manual repair flow.
- Do not silently fall back from formal theme-pack mode to shared-catalog mode. Hand-curated and formal modes are mutually exclusive; mixing them is a hard error.
- Do not parse POOL.md as prose. Picker reads only the machine-readable manifest block; surrounding markdown is operator commentary only.

## Deliverables

1. **Skill folder** at `.claude/skills/design-pick-from-pool/` with `SKILL.md` declaring `workspace: seo`, `output_scope: workspace`, handoff-v1 inputs, deterministic execution contract.
2. **Pool reader** at `.claude/skills/design-pick-from-pool/scripts/read-pool.mjs` that reads POOL.md's machine-readable manifest when present and synthesizes a manifest from filesystem when absent. Halts with `POOL_MANIFEST_PARSE_FAILED` if POOL.md exists but its manifest block does not parse.
3. **Picker** at `.claude/skills/design-pick-from-pool/scripts/pick-ds.mjs` that applies no-repeat-within-network rule, lexicographic candidate sort + hash-seeded selection, and unconditional `available > 0` invariant check.
4. **Layout-plan generator** at `.claude/skills/design-pick-from-pool/scripts/generate-layout-plan.mjs` that reads anatomy + page-kind layout rules + section catalog and emits `layout-plan.json`.
5. **Section-catalog reader** at `.claude/skills/design-pick-from-pool/scripts/read-section-catalog.mjs` that consumes the DS's `astro-theme/src/components/` when present (and halts with `THEME_PACK_INCOMPLETE` if any layout-required section's manifest is missing), falls back to the shared catalog only when there is no theme-pack at all.
6. **JSON Schemas** at `.claude/skills/design-pick-from-pool/schemas/`:
   - `chosen-ds.schema.json`: `_schema_version`, `chosen_ds_slug`, `industry`, `pool_path`, `pool_mode` (enum: `manifest` | `hand_curated`), `pool_manifest_hash`, `ds_snapshot_hash`, `theme_pack_path` (nullable), `theme_pack_version` (nullable), `tokens` (embedded snapshot), `archetype_hint`, `dominant_color`, `reuse_generation` (default 0), `_picked_at`.
   - `layout-plan.schema.json`: `_schema_version`, `site_id`, `chosen_ds_slug`, `pages` array. Per-page: `slug`, `kind`, `section_sequence` (array of `{section_id, variant, source: anchored_start|required_middle|optional_middle|anchored_end}`), `structural_variance_hash`. Top-level: `network_structural_variance_hash`.
   - `section-catalog.schema.json`: `_schema_version`, `industry`, `sections` map keyed by `section_id` with `compatible_page_kinds`, `variants[]` (`id`, `declared_in: shared|theme_pack`, `default`), `description`.
   - `component-manifest.schema.json`: `_schema_version`, `section_id`, `variants[]` (`id`, `props_schema`, `default`).
   - `pool-manifest-read.schema.json`: read-side schema for POOL.md's machine-readable block; rejects unknown `_schema_version` with `POOL_MANIFEST_VERSION_MISMATCH`.
   - All JSON Schema draft 2020-12, `additionalProperties: false`, explicit enums for known string fields.
7. **Page-kind layout rules** at `.claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json` covering exactly the 14 Leaf 4 page-kinds — full table committed in this brief's `## Layout Rules Table` section below.
8. **Shared section-catalog fallback** at `.claude/shared/section-catalogs/<industry>/sections.json` for `hvac`, `plumbing`, `roofing`, `electrical` — each meeting the variant-density floor (≥4 optional sections per page-kind, ≥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer).
9. **Acceptance harness** at `.claude/skills/design-pick-from-pool/test/` with golden-file fixtures for hand-curated and POOL.md-driven pools, 10-site uniqueness check, layout-variance check under forced reuse, mode-lock check, theme-pack incompleteness check, Leaf 4 enum coverage check, drift checks (per-DS halts, pool extension does not halt).
10. **Subroutines**:
    - `subroutines/targeted/regenerate-layout-only/` — anatomy changed, chosen DS preserved; re-emits only `layout-plan.json`.
    - `subroutines/discovery/dry-run-pool-check/` — orchestrator preflight; returns `{pool_size, available_size, would_exhaust}` with no side effects.
11. **Operator documentation** at `.claude/skills/design-pick-from-pool/kit/pool-curation-quickref.md` explaining the hand-curated pool minimal contract (just `tokens.yaml` per DS folder, name `<archetype>-<style>-<color>`), with 12 sample DS folder names per v1 industry.
12. **Network-config field commitments** (coordinated into Leaf 1's `pbn-network-config.schema.json`):
    - `pool_exhaustion_strategy`: enum `block_at_network_planning` (default) | `halt` | `reuse_with_variance`.
    - `picker_seed`: string, defaults to network seed.
    - `layout_variance_seed_offset`: integer, default 0.
    - `layout_variance_floor_pct`: number 0-100, default 40.
    - `layout_variance_retry_budget`: integer, default 3.
13. **Variance-hash digest algorithm**: sha256 over a canonicalized JSON serialization of `[{section_id, variant}]` arrays. Both `structural_variance_hash` (per page) and `network_structural_variance_hash` (per network) use this exact algorithm. Pinned in this brief so picker and Leaf 9 audit cannot drift on encoding.

## Inputs Reviewed

1. Seed parent issue at `issues/P-draft-seo-satellite-network-blueprint.md` lines 476-485 (Leaf 7 spec), 296-304 (image-folder coordination — Leaf 6 receives `chosen-ds.json`), 351 (operator-tooling DS bootstrap reuses `design-create-design-system` for a fixed Tamdoma persona — non-blocking for picker but informs DS-pool reuse pattern).
2. Per-site filesystem at seed lines 230-241 — `05-design-system/chosen-ds.json` and `05-design-system/layout-plan.json` are the picker's outputs.
3. Quality-gate at seed line 384 (DOM uniqueness pairwise structural-hash similarity threshold) — Leaf 9 audit consumes both files.
4. Sibling DS-pool blueprint seed at `issues/P-draft-seo-design-system-pool-blueprint.md` lines 79-118 (pool filesystem convention), 122-133 (POOL.md schema), 149-161 (Astro theme-pack contract), 163-165 (SVG slot coordination), 73-77 (dependency order: satellite-network ships first).
5. Existing skill `design-create-design-system` at `.claude/skills/design-create-design-system/SKILL.md` — confirms the picker should not call generation.
6. Existing skill `design-create-mockup` at `.claude/skills/design-create-mockup/SKILL.md` lines 60-99 — confirms section catalog and component library are first-class concepts in the framework.
7. Sibling Leaf 4 (`P-draft-randomize-page-anatomy`) plan: page anatomy ships `pages[].slug` and `pages[].kind` — confirms anatomy contract.
8. Sibling Leaf 6 (`P-draft-image-folder-bootstrap-and-helper-prompt`) plan: receives `chosen-ds.json` for token substitution.
9. Sibling Leaf 1 (`P-draft-foundation-workspace-and-config`) plan: network config schema includes pool-related fields.
10. Sibling Leaf 17 (orchestrator) seed spec: orchestrator owns the network ledger.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `design-pick-from-pool/SKILL.md`, its kit, or its quickref. The skill shell is generated by `meta-create-skill` invoked through a Task subagent. The pool reader, picker, layout-plan generator, schemas, layout-rules table, shared section-catalog under `.claude/shared/`, harness, and operator quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `design-pick-from-pool`
- **description** (40-80 words): "Selects one design system per satellite-network site from `.claude/shared/design-systems/<industry>/` via hash-seeded picker enforcing no-repeat-within-network. Emits `05-design-system/chosen-ds.json` with embedded token snapshot, per-DS drift hash, and pool-manifest forensics hash, plus `05-design-system/layout-plan.json` with three-axis variance. Default pool-exhaustion strategy is `block_at_network_planning`. Supports POOL.md manifest-driven and hand-curated pool discovery; mode-locked."
- **output-type**: `artifact`
- **process-steps** (distilled): validate inputs; read pool via mode-locked discovery (POOL.md manifest block when present, hand-curated filesystem fallback when absent); apply no-repeat filter; lexicographic candidate sort + hash-seeded pick; unconditional `available > 0` invariant check; resolve token snapshot from picked DS's `tokens.yaml`; compute `ds_snapshot_hash` and `pool_manifest_hash`; read section catalog (theme-pack first, halt if formal-mode incomplete; shared catalog only when no theme-pack); generate three-axis variance layout plan; under reuse paths enforce ≥40% layout-variance floor with retry budget 3; validate against schemas; write artifacts and log.
- **validation-checks** (distilled): 10-site simulation produces 10 distinct DS slugs; layout-variance floor ≥40% under forced reuse fixtures; per-DS hash drift halts on resume; pool extension does not halt unrelated sites; POOL.md mode lock prevents silent fallback; `dry_run_pool_check` returns accurate `would_exhaust` without side effects; theme-pack incompleteness halts loud; reference examples per pool mode validate.
- **subroutines**: partition on. Two subroutines:
  - `targeted/regenerate-layout-only` — anatomy changed; chosen DS stays; only re-emit `layout-plan.json`.
  - `discovery/dry-run-pool-check` — orchestrator pre-flight; returns `{pool_size, available_size, would_exhaust}` without side effects.

### Direct-authored enrichment files (post-generation edits)

- 5 scripts under `scripts/` (read-pool, pick-ds, generate-layout-plan, read-section-catalog, hash helpers).
- 5 JSON Schemas under `schemas/` per the `## Deliverables` list.
- `data/page-kind-layout-rules.json` exactly matching the `## Layout Rules Table` section below.
- Shared section catalogs at `.claude/shared/section-catalogs/<industry>/sections.json` for `hvac`, `plumbing`, `roofing`, `electrical`.
- `kit/pool-curation-quickref.md` with hand-curated pool minimal contract, 12 sample DS folder names per v1 industry, mode-lock semantics.
- Acceptance harness under `test/` per `## Detailed Checklist` section J.
- `kit/quickref.md` with per-site invocation, exhaustion-strategy decision, layout-variance score interpretation, drift handling, orchestrator pre-flight contract.

### Cross-skill considerations

- Page-kind enum lockstep with Leaf 4 (hard precondition; harness imports or snapshots Leaf 4's enum).
- Network-config field additions (Leaf 1): `pool_exhaustion_strategy`, `picker_seed`, `layout_variance_seed_offset`, `layout_variance_floor_pct`, `layout_variance_retry_budget`.
- Section-catalog and component-manifest schemas are consumed by the formal DS-pool blueprint and by `dev-build-astro` at run time.
- Orchestrator (Leaf 17) calls `dry_run_pool_check` at network planning before per-site work; ledger is owned by orchestrator and read-only here.
- Variance-hash digest algorithm pinned exactly so Leaf 9 audit and the picker cannot drift on encoding.

## Findings

1. **Pool discovery must support both POOL.md-driven (manifest mode) and hand-curated (filesystem mode) from day one.** The DS-pool blueprint depends on satellite-network shipping first. The picker therefore lands in production before any POOL.md exists. Both modes are first-class but mutually exclusive — mode is locked the moment POOL.md is detected.

2. **POOL.md must expose a machine-readable manifest, not be parsed as prose.** Markdown tables are too brittle for selection logic. The picker reads only a structured block (YAML frontmatter or a fenced JSON code block) inside POOL.md, with `_schema_version` at the top of the parsed object. Surrounding markdown is operator commentary. If the DS-pool blueprint cannot guarantee a structured block inside POOL.md, the cross-leaf contract requires a sibling `POOL.json` instead. A present-but-unparseable POOL.md halts with `POOL_MANIFEST_PARSE_FAILED` rather than silently flipping to filesystem mode.

3. **Hand-curated pool minimal contract is `tokens.yaml` per DS folder.** Slug = folder name. Archetype hint and dominant color are parsed from the slug per the convention `<archetype>-<style>-<color>`. The picker synthesizes the manifest from the filesystem and emits `POOL_MANIFEST_FALLBACK` warning so operator knows POOL.md is missing.

4. **No-repeat-within-network is uncompromisable.** The seed's acceptance criterion is "10 sites in one network use 10 distinct DSes". The picker's primary loop is candidate filtering by ledger; lexicographic sort of candidates before hash-modulo selection ensures filesystem order cannot affect output.

5. **Pool exhaustion is two layers, not one.** Operator policy and per-site invariant defense are independent concerns:
   - **Layer 1 (orchestrator preflight, network planning gate)**: under `block_at_network_planning` (default), refuses to start a network when `pool.size - prior_picks < target_site_count` AND `reuse_with_variance` is not enabled. Operator can opt into `reuse_with_variance` to permit short-pool networks.
   - **Layer 2 (per-site picker, pick time)**: an unconditional `available > 0` invariant check that halts with `POOL_EXHAUSTED` regardless of strategy. State CAN change between preflight and per-site execution (operator deletes a DS folder, ledger hand-edited, future parallelization race); the per-site halt is a defensive belt to the preflight suspenders.

6. **Strategy controls operator-visible policy; the per-site halt is an unconditional invariant.** `pool_exhaustion_strategy` does NOT switch off the picker's `available > 0` check. It only controls (a) whether orchestrator preflight refuses, (b) whether `reuse_with_variance` is allowed when the candidate set is empty.

7. **Per-DS drift detection isolates blast radius.** Whole-pool versioning forces unnecessary re-picks: bumping one unrelated DS would invalidate every site. Per-DS hash (`ds_snapshot_hash` = sha256 of the picked DS's `tokens.yaml` content at pick time) makes pool extension free and pool *modification of in-use DSes* surface only on affected sites. A second hash (`pool_manifest_hash` over the whole manifest at pick time) is recorded as non-gating selection forensics — never triggers a halt, only available for "from which pool state was this picked?" audits.

8. **Drift acceptance is orchestrator scope, not picker scope.** The picker halts with `DS_SNAPSHOT_DRIFT` and reports `{old_hash, new_hash, ds_path}`. Operator policy on accepting drift lives in the orchestrator's resume command or a manual repair flow that rewrites `chosen-ds.json` after explicit operator confirmation. The picker never carries an `accept_drift` flag.

9. **Layout-plan generation is hash-seeded catalog selection, not LLM-emitted.** Same rationale as the rest of batch-02: byte-determinism on resume. Catalog selection from a per-page-kind required/optional schema is deterministic and gives sufficient structural variance when seeded with `sha256(persona.id|chosen_ds_slug|page.slug|seed|layout_variance_seed_offset|reuse_generation)`.

10. **Structural variance comes from three independent axes.** (a) Section-order shuffle within bounds (some sections anchored, some free); (b) optional-section inclusion (each optional section has a hash-seeded inclusion probability); (c) component-variant choice per section. Combined entropy across three axes produces visible per-site difference.

11. **Section catalog must distinguish "anchored" from "free" sections per page-kind.** A `home` page must lead with `Header` and `Hero` and end with `CTA` and `Footer` (anchored). The middle is a hash-seeded shuffle of required + selected optional sections.

12. **Formal theme-pack mode fails loud on incomplete component manifests.** When a theme-pack exists, every section the picked DS's layout plan references must resolve in that theme-pack's component manifests. Otherwise halt with `THEME_PACK_INCOMPLETE`. The shared-catalog fallback is reserved exclusively for hand-curated mode (no theme-pack at all). The check is per-section-required-by-this-site's-layout-plan, not per-section-in-the-shared-catalog — a theme-pack does not have to ship every section the shared catalog declares; it must ship every section this site references.

13. **Variant-density floor on the shared section catalog is mandatory.** Three-axis variance only produces meaningful difference when (a) the catalog declares ≥4 optional sections per page-kind, and (b) ≥3 variants per common section (Hero, ServiceGrid, ReviewCard, ContactBlock, Footer). Below that, three-axis variance collapses to single-axis and the audit fails. The floor is on the shared catalog (the v1 fallback for hand-curated mode); operators do not have to enrich pools to meet it.

14. **Layout-variance floor scope is reuse-path-only.** The no-repeat rule means same-DS comparison never happens in the normal production path; the floor is meaningful only under `reuse_with_variance` and forced fixtures. Three layered checks share the same threshold (≥40%) and the same digest algorithm:
    - **Harness-time (catalog property)**: forced same-DS / forced reuse fixtures verify the catalog *can* meet the floor.
    - **Runtime (this site's layout)**: when `reuse_with_variance` is the active strategy, the picker enforces the floor at runtime — re-roll up to retry budget 3, halt with `LAYOUT_VARIANCE_FLOOR_NOT_MET` on exhaustion.
    - **Audit (network-wide)**: Leaf 9 owns network-level cross-site audit thresholds in production; the picker emits the variance hashes that feed Leaf 9.

15. **Page-kind enum lockstep with Leaf 4.** The 14 page-kinds (`fake_business`: home/service/service_city/about/contact/blog_post; `review_or_comparison`: home/topn_list/provider_review/comparison/about; `info_or_blog`: home/article/topic_hub/about) drive the layout-rules table. Drift between Leaf 4 and Leaf 7 means some page kinds get no layout plan and dev-build-astro fails. The harness imports or snapshots Leaf 4's enum and asserts exact coverage.

16. **Token snapshot embedding (not reference).** Picker writes the resolved `tokens.yaml` content into `chosen-ds.json` so downstream consumers (Leaves 6, 10, dev-build-astro) have a single read. This duplicates token data per site but keeps the per-site filesystem self-contained — important for the per-site `06-deliverables/` portability unit.

17. **Field-naming convention.** Public-contract fields are non-underscored: `chosen_ds_slug`, `industry`, `pool_path`, `pool_mode`, `pool_manifest_hash`, `ds_snapshot_hash`, `theme_pack_path`, `theme_pack_version`, `tokens`, `archetype_hint`, `dominant_color`, `reuse_generation`. Internal-diagnostic fields are underscored: `_schema_version`, `_picked_at`. `reuse_generation` is operator-policy state visible to Leaf 9 audit and dev-build-astro and therefore non-underscored.

18. **Variance-hash digest is pinned at synthesis, not deferred.** sha256 over a canonicalized JSON serialization of `[{section_id, variant}]` arrays. Both per-page and per-network hashes use this exact algorithm. Without this pin, picker and Leaf 9 audit can silently drift on encoding (string-vs-array) and produce always-mismatch.

19. **Network ledger reads must be transactional-ish.** v1 ships single-site-at-a-time orchestration (no parallel picker calls). The skill documents this as a hard caller contract. Future parallelization must add cross-process coordination to the orchestrator before relaxing.

20. **Operator quickref doc is a real deliverable.** The skill ships before the formal pool blueprint exists. Operators need a concrete recipe and starter pool examples (12 sample DS folder names per v1 industry).

## Decision

All open questions from the original `## Decision Framing` resolved through one round of independent positions and one explicit round of rebuttal. No real forks remain. The merged contract:

1. **Pool discovery mode**: dual-mode, mode-locked. POOL.md present → manifest-driven only (no filesystem fallback). POOL.md absent → hand-curated filesystem mode. POOL.md present-but-unparseable → halt with `POOL_MANIFEST_PARSE_FAILED`. Hand-curated mode emits `POOL_MANIFEST_FALLBACK` advisory warning.
2. **Pool-exhaustion model**: two-layer. Layer 1 = orchestrator preflight under operator-set strategy (default `block_at_network_planning`, refuses iff strategy is `block_at_network_planning` AND `reuse_with_variance` not enabled). Layer 2 = per-site picker unconditional `available > 0` invariant check, always runs, halts with `POOL_EXHAUSTED` regardless of strategy.
3. **Pool-exhaustion strategy default**: `block_at_network_planning`. Operator can switch to `halt` (no preflight refusal, just per-site halts) or `reuse_with_variance` (allow re-pick once exhausted).
4. **Layout-plan generation strategy**: hash-seeded catalog selection. LLM emission and random selection both rejected.
5. **Section-catalog source priority**: theme-pack first when present (formal mode); fail loud with `THEME_PACK_INCOMPLETE` if any layout-required section's manifest is missing. Shared catalog used only when there is no theme-pack at all (hand-curated mode). No silent fallback between modes.
6. **Variance axes**: three — section-order shuffle within anchored bounds + optional-section inclusion + component-variant choice.
7. **Layout-rule schema**: per-page-kind table with `anchored_start[]`, `anchored_end[]`, `required_middle[]`, `optional_middle[]` (each optional section with `inclusion_probability` and `compatible_variants[]`). Full table for all 14 Leaf 4 page-kinds committed in `## Layout Rules Table` below.
8. **Token snapshot**: embedded in `chosen-ds.json` for per-site self-containment.
9. **Pool drift detection**: per-DS hash (`ds_snapshot_hash`) gates resume; whole-manifest hash (`pool_manifest_hash`) is non-gating selection forensics. Both recorded in `chosen-ds.json`. Drift acceptance is orchestrator/repair scope.
10. **Variant-density floor**: shared catalog must declare ≥4 optional sections per page-kind and ≥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer. Harness asserts.
11. **Layout-variance floor**: ≥40% of pages must differ in `section_sequence` between two same-DS sites. Harness verifies catalog can meet floor under forced fixtures. Runtime enforces under `reuse_with_variance` (retry budget 3, `LAYOUT_VARIANCE_FLOOR_NOT_MET` on exhaustion). Network-level audit thresholds owned by Leaf 9.
12. **Variance-hash digest algorithm**: sha256 over canonicalized JSON of `[{section_id, variant}]`. Pinned exactly.
13. **Operator quickref**: lives at `.claude/skills/design-pick-from-pool/kit/pool-curation-quickref.md`. Ships with 12 sample DS folder names per v1 industry.
14. **Subroutines**: two — `targeted/regenerate-layout-only` and `discovery/dry-run-pool-check`. The latter is a required (not advisory) orchestrator preflight call.
15. **Field-naming convention**: `_schema_version` and `_picked_at` underscored (internal-diagnostic); all other fields non-underscored (public-contract). `reuse_generation` is non-underscored because it is operator-policy state visible to audit.
16. **POOL.md schema round-trip**: pool blueprint must emit a machine-readable manifest block (or sibling `POOL.json`) conforming to `pool-manifest-read.schema.json`. Coordinated at synthesis boundary; pinned at synthesis here so the pool blueprint cannot ship a prose-only POOL.md.
17. **`block_at_network_planning` × `reuse_with_variance`**: preflight refuses iff `pool_exhaustion_strategy == "block_at_network_planning"` AND `reuse_with_variance` is not enabled. With reuse opted in, preflight permits the network and the picker's per-site invariant guard plus runtime variance floor become the operative defenses.

## Layout Rules Table

The 14 Leaf 4 page-kinds with explicit anchored / required / optional rules. This table is the canonical source for `data/page-kind-layout-rules.json`. Every page-kind meets the variant-density floor (≥4 optional sections).

### `fake_business` family

- **`fake_business/home`**
  - anchored_start: `["Header", "Hero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["ServiceGrid", "ReviewCard", "ContactBlock"]`
  - optional_middle: `[{"id":"TrustBar","p":0.6}, {"id":"Testimonial","p":0.4}, {"id":"FAQBlock","p":0.3}, {"id":"AboutTeaser","p":0.5}]`

- **`fake_business/service`**
  - anchored_start: `["Header", "ServiceHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["ServiceDetail", "ContactBlock"]`
  - optional_middle: `[{"id":"ProcessSteps","p":0.5}, {"id":"Testimonial","p":0.4}, {"id":"FAQBlock","p":0.5}, {"id":"RelatedServices","p":0.4}, {"id":"Pricing","p":0.3}]`

- **`fake_business/service_city`**
  - anchored_start: `["Header", "LocalServiceHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["LocalContext", "ServiceDetail", "ContactBlock"]`
  - optional_middle: `[{"id":"LocalReviews","p":0.6}, {"id":"ServiceArea","p":0.5}, {"id":"LocalLandmarks","p":0.3}, {"id":"FAQBlock","p":0.4}]`

- **`fake_business/about`**
  - anchored_start: `["Header", "AboutHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["TeamBlock", "ValuesBlock"]`
  - optional_middle: `[{"id":"Story","p":0.6}, {"id":"Timeline","p":0.3}, {"id":"Testimonial","p":0.4}, {"id":"Awards","p":0.3}]`

- **`fake_business/contact`**
  - anchored_start: `["Header", "ContactHero"]`
  - anchored_end: `["Footer"]`
  - required_middle: `["ContactForm", "ContactInfo"]`
  - optional_middle: `[{"id":"Map","p":0.7}, {"id":"Hours","p":0.6}, {"id":"FAQBlock","p":0.3}, {"id":"SocialLinks","p":0.4}]`

- **`fake_business/blog_post`**
  - anchored_start: `["Header", "ArticleHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["ArticleBody"]`
  - optional_middle: `[{"id":"TableOfContents","p":0.5}, {"id":"RelatedArticles","p":0.4}, {"id":"AuthorBio","p":0.4}, {"id":"Testimonial","p":0.3}]`

### `review_or_comparison` family

- **`review_or_comparison/home`**
  - anchored_start: `["Header", "ReviewSiteHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["TopProviderList", "MethodologyBlock"]`
  - optional_middle: `[{"id":"IndustryStats","p":0.5}, {"id":"RecentReviews","p":0.5}, {"id":"FAQBlock","p":0.4}, {"id":"EditorPicks","p":0.4}]`

- **`review_or_comparison/topn_list`**
  - anchored_start: `["Header", "TopNHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["RankedList", "MethodologyBlock"]`
  - optional_middle: `[{"id":"ComparisonTable","p":0.6}, {"id":"FAQBlock","p":0.4}, {"id":"RelatedRankings","p":0.4}, {"id":"SelectionCriteria","p":0.5}]`

- **`review_or_comparison/provider_review`**
  - anchored_start: `["Header", "ProviderHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["ProviderDetails", "ProsConsBlock", "ScoreCard"]`
  - optional_middle: `[{"id":"UserReviews","p":0.6}, {"id":"PricingDetails","p":0.5}, {"id":"FAQBlock","p":0.4}, {"id":"Alternatives","p":0.5}]`

- **`review_or_comparison/comparison`**
  - anchored_start: `["Header", "ComparisonHero"]`
  - anchored_end: `["CTA", "Footer"]`
  - required_middle: `["ComparisonTable", "VerdictBlock"]`
  - optional_middle: `[{"id":"SideBySideDetails","p":0.6}, {"id":"UserOpinions","p":0.4}, {"id":"FAQBlock","p":0.4}, {"id":"RecommendationBox","p":0.5}]`

- **`review_or_comparison/about`**
  - anchored_start: `["Header", "AboutHero"]`
  - anchored_end: `["Footer"]`
  - required_middle: `["MethodologyBlock", "EditorialTeam"]`
  - optional_middle: `[{"id":"Mission","p":0.6}, {"id":"ContactInfo","p":0.5}, {"id":"Awards","p":0.3}, {"id":"EditorialPolicy","p":0.4}]`

### `info_or_blog` family

- **`info_or_blog/home`**
  - anchored_start: `["Header", "BlogHero"]`
  - anchored_end: `["Footer"]`
  - required_middle: `["FeaturedArticles", "RecentArticles"]`
  - optional_middle: `[{"id":"TopicGrid","p":0.5}, {"id":"NewsletterCTA","p":0.6}, {"id":"AuthorSpotlight","p":0.3}, {"id":"PopularArticles","p":0.4}]`

- **`info_or_blog/article`**
  - anchored_start: `["Header", "ArticleHero"]`
  - anchored_end: `["Footer"]`
  - required_middle: `["ArticleBody"]`
  - optional_middle: `[{"id":"TableOfContents","p":0.5}, {"id":"RelatedArticles","p":0.5}, {"id":"AuthorBio","p":0.4}, {"id":"NewsletterCTA","p":0.4}]`

- **`info_or_blog/topic_hub`**
  - anchored_start: `["Header", "TopicHero"]`
  - anchored_end: `["Footer"]`
  - required_middle: `["TopicArticleList", "TopicOverview"]`
  - optional_middle: `[{"id":"RelatedTopics","p":0.5}, {"id":"NewsletterCTA","p":0.4}, {"id":"FAQBlock","p":0.4}, {"id":"ExpertOpinion","p":0.3}]`

- **`info_or_blog/about`**
  - anchored_start: `["Header", "AboutHero"]`
  - anchored_end: `["Footer"]`
  - required_middle: `["Mission", "EditorialTeam"]`
  - optional_middle: `[{"id":"Story","p":0.5}, {"id":"ContactInfo","p":0.5}, {"id":"NewsletterCTA","p":0.4}, {"id":"EditorialPolicy","p":0.4}]`

`compatible_variants` per optional section is declared in the shared section catalog and the per-component manifest, not here. Implementation phase wires the join.

## Detailed Checklist

### A. Skill scaffolding

- [ ] Compose `meta-create-skill` handoff JSON per `## Creation Path`.
- [ ] Spawn Task subagent invoking `meta-create-skill` with the handoff (subroutines partition: two subroutines).
- [ ] Verify generated folder shape: `.claude/skills/design-pick-from-pool/` with `SKILL.md`, `subroutines/targeted/regenerate-layout-only/`, `subroutines/discovery/dry-run-pool-check/`, `scripts/.gitkeep`, `kit/quickref.md` template-stub, `test/` placeholder.
- [ ] Verify SKILL.md frontmatter matches handoff: `name`, `version: "1.0.0"`, `_schema_version: "1.0.0"`, `model: opus`, `tools: Read, Write, Glob, Bash`, `output-type: artifact`, `context: fork`, `disable-model-invocation: true`, `argument-hint: "[handoff-json-path]"`, `workspace: seo`, `output_scope: workspace`.
- [ ] Direct-author SKILL.md prologue documenting: byte-determinism contract, mode-locked dual pool discovery, layered exhaustion model, no-repeat invariant, drift halt semantics (picker reports only), variance floor scope.

### B. Schemas first (other components depend on them)

- [ ] `schemas/chosen-ds.schema.json` per `## Deliverables` field list. Naming convention: `_schema_version` and `_picked_at` underscored; all other fields non-underscored.
- [ ] `schemas/layout-plan.schema.json` per `## Deliverables` field list.
- [ ] `schemas/section-catalog.schema.json`.
- [ ] `schemas/component-manifest.schema.json`.
- [ ] `schemas/pool-manifest-read.schema.json` for POOL.md's machine-readable block.
- [ ] All schemas: JSON Schema draft 2020-12, `additionalProperties: false`, explicit enums, validator tests rejecting malformed shapes with named errors.

### C. Layout-rules table data file

- [ ] `data/page-kind-layout-rules.json` exactly matching `## Layout Rules Table` above.
- [ ] Validate against the 14 Leaf 4 page-kinds (snapshot fixture or import).

### D. Shared section catalogs

- [ ] `.claude/shared/section-catalogs/hvac/sections.json` meeting variant-density floor.
- [ ] `.claude/shared/section-catalogs/plumbing/sections.json`.
- [ ] `.claude/shared/section-catalogs/roofing/sections.json`.
- [ ] `.claude/shared/section-catalogs/electrical/sections.json`.
- [ ] Each catalog: ≥4 optional sections per page-kind, ≥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer, conforms to `section-catalog.schema.json`.

### E. Pool reader

- [ ] Write `scripts/read-pool.mjs`: detects POOL.md at `.claude/shared/design-systems/<industry>/POOL.md`; if present, parses the machine-readable manifest block (YAML frontmatter or fenced JSON); validates against `pool-manifest-read.schema.json`; ignores filesystem entries outside the manifest (mode lock).
- [ ] On POOL.md absent: globs `<industry>/*/tokens.yaml`, parses folder names per slug convention, builds in-memory manifest with synthesized fields.
- [ ] On POOL.md present-but-unparseable: halt with `POOL_MANIFEST_PARSE_FAILED`. No silent fallback.
- [ ] On hand-curated mode: log `POOL_MANIFEST_FALLBACK` warning (non-blocking).
- [ ] On unknown POOL.md `_schema_version`: halt with `POOL_MANIFEST_VERSION_MISMATCH`.
- [ ] Halt with `POOL_NOT_FOUND` if industry folder does not exist; `POOL_EMPTY` if industry folder exists but contains no DS subfolders.

### F. Picker selection

- [ ] Write `scripts/pick-ds.mjs`: reads pool manifest, reads network ledger, computes `available = pool - ledger.prior_picks`.
- [ ] Sort candidates lexicographically by slug before selection (filesystem order independence).
- [ ] Per-site invariant: if `available.length == 0`, halt with `POOL_EXHAUSTED` regardless of strategy.
- [ ] Hash-seeded selection: `index = sha256(persona.id|industry|seed) modulo available.length`.
- [ ] If strategy is `reuse_with_variance` AND ledger explicitly invokes reuse path: re-pick from full pool with hash seed bumped by `_reuse_generation` counter; record `reuse_generation: <n>` in `chosen-ds.json`. Then enforce runtime layout-variance floor (see G).
- [ ] Compute `ds_snapshot_hash` (sha256 of picked DS's `tokens.yaml` content).
- [ ] Compute `pool_manifest_hash` (sha256 of canonicalized manifest at pick time).
- [ ] Drift detection on resume: if `chosen-ds.json` exists and `ds_snapshot_hash` differs from current hash of picked DS, halt with `DS_SNAPSHOT_DRIFT` reporting `{old_hash, new_hash, ds_path}`. Do not write outputs. Do not implement an `accept_drift` flag inside the picker.
- [ ] Pool extension (different DS added) does not halt: `pool_manifest_hash` change alone is non-gating.

### G. Layout-plan generation

- [ ] Write `scripts/generate-layout-plan.mjs`: reads anatomy.pages, reads `data/page-kind-layout-rules.json`, reads section catalog (theme-pack first, shared fallback only when no theme-pack), emits per-page section sequence.
- [ ] Per page: anchored_start in declared order; hash-seeded shuffle of `required_middle`; hash-seeded inclusion of each `optional_middle` section per its `inclusion_probability`; hash-seeded shuffle of selected optionals; anchored_end in declared order.
- [ ] Per section: hash-seeded variant choice from `compatible_variants[]`.
- [ ] Hash seed per page: `sha256(persona.id|chosen_ds_slug|page.slug|seed|layout_variance_seed_offset|reuse_generation)`.
- [ ] Compute `structural_variance_hash` per page using the pinned digest algorithm (sha256 over canonicalized JSON of `[{section_id, variant}]` for that page's sequence).
- [ ] Compute `network_structural_variance_hash` over the array of per-page hashes using the same algorithm.
- [ ] Runtime variance-floor enforcement under `reuse_with_variance`: compare this site's per-page hashes against the original site's per-page hashes (from ledger or sibling artifact); compute % of pages differing; if < `layout_variance_floor_pct` (default 40), bump seed and re-roll up to `layout_variance_retry_budget` (default 3); on exhaustion halt with `LAYOUT_VARIANCE_FLOOR_NOT_MET`.

### H. Section-catalog reader

- [ ] Write `scripts/read-section-catalog.mjs`: detects DS theme-pack at `<chosen-ds>/astro-theme/src/components/`; if present, reads per-component manifests (`<component>.manifest.json`) listing variants and per-page-kind compatibility.
- [ ] Formal-mode incompleteness check: every section the picked DS's layout plan references must resolve in theme-pack manifests; otherwise halt with `THEME_PACK_INCOMPLETE` listing missing sections.
- [ ] If theme-pack absent (no `astro-theme/` folder): read `.claude/shared/section-catalogs/<industry>/sections.json` as fallback.
- [ ] Halt with `SECTION_CATALOG_MISSING` if neither source exists for the industry.
- [ ] Validate every section referenced in `page-kind-layout-rules.json` resolves in the chosen catalog; halt with `SECTION_NOT_AVAILABLE` if not.

### I. Subroutines

- [ ] `subroutines/targeted/regenerate-layout-only/SKILL.md`: re-runs layout-plan generation when Leaf 4 anatomy changed but chosen DS is preserved. Reads existing `chosen-ds.json` for slug. Halts if `chosen-ds.json` is absent or corrupt.
- [ ] `subroutines/discovery/dry-run-pool-check/SKILL.md`: side-effect-free; reads pool manifest + network config target_site_count + ledger; returns `{pool_size, available_size, would_exhaust: bool}`. Required by orchestrator at network planning gate.

### J. Acceptance harness

- [ ] `test/determinism.test.mjs`: runs the full skill twice with identical inputs against a fixture pool, asserts byte-identical `chosen-ds.json` and `layout-plan.json`.
- [ ] `test/no-repeat-10-sites.test.mjs`: simulates a 10-site network with a 12-DS pool, runs picker per site sequentially, asserts 10 distinct slugs.
- [ ] `test/pool-exhaustion-halt.test.mjs`: 8-site network with 5-DS pool under `halt` strategy, asserts `POOL_EXHAUSTED` raised on site 6.
- [ ] `test/pool-exhaustion-preflight.test.mjs`: 10-site network with 5-DS pool under default `block_at_network_planning`, asserts `dry_run_pool_check` returns `would_exhaust: true` and orchestrator simulation refuses; verifies preflight permits the network when `reuse_with_variance` is enabled.
- [ ] `test/pool-exhaustion-reuse.test.mjs`: same setup under `reuse_with_variance`, asserts site 6 re-picks with `reuse_generation: 1` and structurally distinct layout meeting ≥40% floor.
- [ ] `test/per-site-invariant.test.mjs`: ledger hand-edited mid-run to make `available` empty; asserts picker halts with `POOL_EXHAUSTED` regardless of strategy.
- [ ] `test/hand-curated-pool.test.mjs`: pool fixture with no POOL.md, only `tokens.yaml` per folder, asserts picker works and emits `POOL_MANIFEST_FALLBACK`.
- [ ] `test/pool-md-mode-lock.test.mjs`: POOL.md present but with orphan filesystem DS folder; asserts orphan is ignored (manifest mode locked) with advisory `POOL_LOCKED_FILESYSTEM_DRIFT` warning.
- [ ] `test/pool-md-parse-failure.test.mjs`: POOL.md present but unparseable; asserts halt with `POOL_MANIFEST_PARSE_FAILED` (no silent flip to filesystem mode).
- [ ] `test/layout-variance-cross-site.test.mjs`: forced same-DS fixture, asserts `network_structural_variance_hash` differs and ≥40% of pages have different `section_sequence`.
- [ ] `test/layout-variance-runtime-enforce.test.mjs`: `reuse_with_variance` active, layout floor failing on first roll, asserts retry budget exhaustion halts with `LAYOUT_VARIANCE_FLOOR_NOT_MET`.
- [ ] `test/layout-rules-vs-leaf4-anatomy.test.mjs`: imports Leaf 4's emitted page-kind enum (or snapshot fixture) and asserts `page-kind-layout-rules.json` covers exactly those 14 kinds.
- [ ] `test/section-catalog-fallback.test.mjs`: hand-curated mode fixture with no theme-pack, asserts shared catalog used.
- [ ] `test/theme-pack-incompleteness.test.mjs`: theme-pack present but missing a component manifest referenced by layout plan, asserts halt with `THEME_PACK_INCOMPLETE`.
- [ ] `test/ds-snapshot-drift.test.mjs`: simulates picked DS's `tokens.yaml` change between picker runs, asserts `DS_SNAPSHOT_DRIFT` raised on resume; verifies pool extension (different DS added) does not halt unrelated sites.
- [ ] `test/variant-density-floor.test.mjs`: catalog with insufficient optional sections, asserts harness fails before integration.
- [ ] `test/digest-algorithm.test.mjs`: golden-file digest computation, locks the canonicalization rules.

### K. Operator documentation

- [ ] `kit/pool-curation-quickref.md`: hand-curated minimal contract (`tokens.yaml` per DS folder, name `<archetype>-<style>-<color>`); 12 sample DS folder names per v1 industry (hvac, plumbing, roofing, electrical); POOL.md mode-lock semantics.
- [ ] `kit/quickref.md`: per-site invocation, exhaustion-strategy decision tree, layout-variance score interpretation, drift-handling on resume, orchestrator pre-flight contract.

### L. Cross-leaf coordination flags

- [ ] Coordinate Leaf 1 schema: add `pool_exhaustion_strategy`, `picker_seed`, `layout_variance_seed_offset`, `layout_variance_floor_pct`, `layout_variance_retry_budget` to `pbn-network-config.schema.json`.
- [ ] Coordinate Leaf 4 page-kind enum: lockstep snapshot or import.
- [ ] Coordinate Leaf 6 (image bootstrap): `chosen-ds.json` schema is the contract.
- [ ] Coordinate Leaf 9 (audit): `network_structural_variance_hash` and `chosen_ds_slug` are the contract; digest algorithm pinned exactly.
- [ ] Coordinate Leaf 10 (content weaver) and dev-build-astro: `layout-plan.json` schema is the contract.
- [ ] Coordinate Leaf 17 (orchestrator): owns ledger writes; calls `dry_run_pool_check` at network planning; owns drift acceptance via resume command.
- [ ] Coordinate DS-pool blueprint: POOL.md must emit a machine-readable manifest block (or sibling `POOL.json`) conforming to `pool-manifest-read.schema.json`.

## Acceptance Criteria

1. Given an industry, persona, network ledger, anatomy, and network config, the skill writes `05-design-system/chosen-ds.json` and `05-design-system/layout-plan.json`.
2. Re-running the skill on the same inputs produces byte-identical outputs.
3. 10 sequential picker invocations against a 12-DS pool produce 10 distinct `chosen_ds_slug` values.
4. `dry_run_pool_check` returns accurate `{pool_size, available_size, would_exhaust}` with no side effects.
5. Pool-exhaustion under `halt` strategy raises `POOL_EXHAUSTED` at the per-site picker cleanly.
6. Pool-exhaustion under `block_at_network_planning` (default) is caught at orchestrator preflight; per-site picker is never reached.
7. Per-site `available > 0` invariant check halts with `POOL_EXHAUSTED` regardless of strategy when ledger state changes mid-run.
8. Pool-exhaustion under `reuse_with_variance` re-picks with bumped `reuse_generation` and produces a structurally distinct `layout-plan.json` meeting ≥40% floor; on retry-budget exhaustion halts with `LAYOUT_VARIANCE_FLOOR_NOT_MET`.
9. Hand-curated pool (no POOL.md) works with only `tokens.yaml` per DS folder; emits `POOL_MANIFEST_FALLBACK`.
10. POOL.md present but unparseable halts with `POOL_MANIFEST_PARSE_FAILED`; no silent flip to filesystem mode.
11. POOL.md present with orphan filesystem DS folders ignores the orphans and emits advisory `POOL_LOCKED_FILESYSTEM_DRIFT`.
12. Theme-pack present but missing a layout-required component manifest halts with `THEME_PACK_INCOMPLETE`; no silent fallback to shared catalog.
13. Page-kind enum in `page-kind-layout-rules.json` matches Leaf 4's emitted enum exactly.
14. Section catalog falls back to shared catalog only when no theme-pack exists at all (hand-curated mode).
15. Per-DS drift halts with `DS_SNAPSHOT_DRIFT` reporting `{old_hash, new_hash, ds_path}`; pool extension (different DS added) does not halt unrelated sites.
16. Variance-hash digest algorithm produces stable byte-identical outputs across runs and matches the algorithm Leaf 9 audit consumes.
17. Shared section catalogs for v1 industries declare ≥4 optional sections per page-kind and ≥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer.
18. JSON schemas validate `chosen-ds.json` and `layout-plan.json`; malformed inputs fail with named errors.
19. `chosen-ds.json` field naming follows the convention: `_schema_version` and `_picked_at` underscored; all other fields including `reuse_generation` non-underscored.
20. Picker contains no `accept_drift` flag or other operator-policy escape hatch.

## Done Means

- The skill folder ships at `.claude/skills/design-pick-from-pool/` with all scripts, schemas, data files, kit templates, subroutines, and tests in place.
- The shared section catalogs ship at `.claude/shared/section-catalogs/<industry>/sections.json` for `hvac`, `plumbing`, `roofing`, `electrical`, all meeting the variant-density floor.
- The acceptance harness passes end-to-end on POOL.md-driven and hand-curated fixtures.
- A 10-site network simulation produces 10 distinct DS slugs and structurally varied layout plans.
- Forced same-DS reuse fixture meets the ≥40% layout-variance floor under runtime enforcement.
- Network-config field commitments land in Leaf 1's `pbn-network-config.schema.json`.
- Cross-leaf coordination flags resolved: page-kind enum lockstep with Leaf 4; orchestrator owns ledger and calls `dry_run_pool_check` at preflight; pool blueprint commits to a machine-readable POOL.md manifest block; Leaf 9 audit consumes the pinned variance-hash digest.
- Synthesis of this brief plus user approval are recorded in the addendum log, advancing the issue to `I-draft`.

## Addendum Log

- Synthesis pass merged Claude's and Codex's independent positions plus both rebuttal addendums plus Claude's second-round rebuttal (user-authorized deeper debate). Both consultants converged after two rounds. No real forks remain. Major changes from original `P-draft` brief:
  - Pool exhaustion is now a two-layer model (orchestrator preflight policy + unconditional per-site invariant check); default strategy `block_at_network_planning`.
  - Drift detection split into per-DS hash (`ds_snapshot_hash`, gates resume) and whole-manifest hash (`pool_manifest_hash`, non-gating forensics).
  - POOL.md must carry a machine-readable manifest block; prose-only POOL.md is rejected at synthesis. Mode lock is hard; parse failure halts with `POOL_MANIFEST_PARSE_FAILED`.
  - Formal theme-pack mode fails loud on incomplete component manifests; shared catalog is hand-curated-mode-only.
  - Layout-variance floor (≥40%) scope is reuse-path-only; harness verifies catalog property; runtime enforces under `reuse_with_variance`; Leaf 9 owns network-level audit.
  - Variant-density floor pinned (≥4 optional sections per page-kind, ≥3 variants per common section).
  - Variance-hash digest algorithm pinned (sha256 over canonical JSON of `[{section_id, variant}]`).
  - Layout-rules table for all 14 Leaf 4 page-kinds committed in the new `## Layout Rules Table` deliverable.
  - Field-naming convention pinned: `_schema_version` / `_picked_at` underscored only; all others non-underscored.
  - `dry_run_pool_check` promoted from advisory to required orchestrator preflight.
  - `accept_drift` flag withdrawn from picker; drift acceptance is orchestrator/repair scope.
  - `block_at_network_planning` × `reuse_with_variance` interaction pinned: preflight refuses iff strategy is `block_at_network_planning` AND `reuse_with_variance` is not enabled.

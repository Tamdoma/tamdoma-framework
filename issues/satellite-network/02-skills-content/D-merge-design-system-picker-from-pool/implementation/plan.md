# Implementation â€” Design System Picker From Pool

## Inherited Intent Snapshot

- **Requested change**: Execute the planning-approved contract for the `design-pick-from-pool` skill â€” generate the skill shell via `meta-create-skill` per framework convention, then direct-author the schemas, layout-rules data, shared section catalogs, scripts, subroutines, harness, and operator quickrefs that planning pinned. Coordinated network-config and ledger schema edits land in this same issue.
- **Execution outcome sought**: A shipped, verified, harness-passing skill at `.claude/skills/design-pick-from-pool/` plus four shared section catalogs at `.claude/shared/section-catalogs/<industry>/` plus coordinated edits in Leaf 1 (`pbn-network-config.schema.json` + example) and Leaf 17 (`ledger.schema.json` + example), all conforming exactly to the synthesized `planning/plan.md`.
- **Why this implementation matters now**: Three downstream leaves (Leaf 6 image bootstrap, Leaf 10 content weaver, Leaf 9 audit) plus the dev-build-astro phase block on this skill's outputs. Until the picker ships, none of those can be implemented against a stable target.
- **Constraints and exclusions**: No deviation from planning-approved decisions, field names, schemas, or thresholds. No invention of new contracts during execution. No silent fallbacks. Picker remains pure (no operator-policy escape hatches). Drift acceptance stays out of picker scope. No `accept_drift` flag inside picker. `_picked_at` is never computed inside the picker via wall-clock. No `scripts/types.ts` or new TypeScript compilation path; picker scripts ship as pure `.mjs` with JSDoc.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Synthesis of `planning/plan.md` approved 2026-05-05. Both implementation consultants wrote independent positions; one rebuttal round each plus one user-authorized deeper-debate round followed. Implementation synthesis (this brief) is now complete; awaiting user approval to advance to `I-ready` and execute.

## Implementation Scope

In scope:

1. Compose and submit the `meta-create-skill` handoff for skill-shell generation per framework convention (with both subroutines partitioned).
2. Direct-author all 5 JSON Schemas in dependency order: `pool-manifest-read` â†’ `section-catalog` + `component-manifest` â†’ `chosen-ds` â†’ `layout-plan`.
3. Direct-author the canonical-JSON helper and hash helpers; lock with golden-file test before any other hash is computed. Real canonicalizer ships immediately (no placeholder `JSON.stringify` path).
4. Direct-author 4 shared section catalogs (hvac, plumbing, roofing, electrical) meeting the variant-density floor (â‰¥4 optional sections per page-kind, â‰¥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer).
5. Direct-author `data/page-kind-layout-rules.json` matching planning's `## Layout Rules Table` exactly for all 14 Leaf 4 page-kinds.
6. Direct-author 5 picker scripts: `read-pool.mjs`, `pick-ds.mjs`, `read-section-catalog.mjs`, `generate-layout-plan.mjs`, plus the canonical-JSON and hash helpers from step 3. Pure `.mjs` with JSDoc on exports; no `scripts/types.ts`; no new TypeScript compilation path.
7. Direct-author 2 subroutines: `targeted/regenerate-layout-only/` and `discovery/dry-run-pool-check/`, each with its own SKILL.md.
8. Direct-author the acceptance harness with a skill-local runner at `test/run-all.mjs` and all fixtures and tests pinned in planning's `## Detailed Checklist` section J.
9. Fill `kit/quickref.md` and `kit/pool-curation-quickref.md` (latter with 12 sample DS folder names per v1 industry).
10. Coordinate Leaf 1 schema additions: 5 new picker-related fields at the top level of `pbn-network-config.schema.json`, plus `pbn-network-config.example.json` updated in the same edit.
11. Coordinate Leaf 17 ledger schema additions: 3 optional new fields under `site_ledger` in `ledger.schema.json` (`chosen_ds_slug`, `network_structural_variance_hash`, `per_page_structural_variance_hashes`), plus `ledger.example.json` updated in the same edit. Schema additions ship in this issue regardless of whether the orchestrator has yet wired the writes.
12. Run framework verification: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`. All four must be green; partial-green is not acceptance.
13. Record cross-leaf coordination addendums where the contract is not a file edit: Leaf 4 page-kind enum lockstep, Leaf 9 digest-algorithm sync, DS-pool blueprint POOL.md machine-readable block contract, Leaf 17 orchestrator runtime wiring required to populate the new ledger fields and call `dry_run_pool_check` at planning.

Out of scope (deferred or owned elsewhere):

- Orchestrator (Leaf 17) runtime wiring of `dry_run_pool_check` invocation at network planning and the per-site ledger writes â€” coordinated via the schema edit (in this issue) plus an addendum (here); the orchestrator runtime change is a separate seed.
- Leaf 9 audit threshold implementation â€” coordinated via addendum, not built here.
- DS-pool blueprint POOL.md emission â€” separate seed; this skill consumes it.
- dev-build-astro variant-resolution logic â€” separate phase.
- The actual orchestrator-side `accept-ds-drift` resume command â€” orchestrator/repair flow scope, documented in addendum only.

## Non-Goals

- Do not deviate from planning-approved field names, schemas, error codes, or thresholds.
- Do not invent new halt conditions beyond those listed in planning's `## Acceptance Criteria` and `## Findings`.
- Do not author the formal pool blueprint's POOL.md emission contract; only consume it via `pool-manifest-read.schema.json`.
- Do not skip the harness â€” every test pinned in planning's checklist J must ship.
- Do not introduce a picker-side `accept_drift` flag or any other operator-policy escape hatch.
- Do not silently fall back from formal theme-pack mode to shared-catalog mode.
- Do not silently fall back when the ledger lacks the runtime variance-floor input fields under `reuse_with_variance` â€” halt loudly with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`.
- Do not refactor or "improve" sibling skills during this phase.
- Do not introduce a `scripts/types.ts` or any new TypeScript compilation path inside this skill â€” boundary contracts come from JSON Schemas plus JSDoc on pure `.mjs` helpers.
- Do not compute `_picked_at` inside the picker via wall-clock; it is orchestrator-supplied or resume-preserved.
- Do not narrow planning's POOL.md dual-format decision (YAML frontmatter or fenced JSON) â€” the reader supports both, with an exactly-one-block invariant.

## Deliverables

1. **Skill folder** at `.claude/skills/design-pick-from-pool/` (generated shell + direct-authored enrichment) containing:
   - `SKILL.md` (generated)
   - `subroutines/targeted/regenerate-layout-only/` (generated shell + direct-authored body)
   - `subroutines/discovery/dry-run-pool-check/` (generated shell + direct-authored body)
   - `scripts/canonical-json.mjs` (real canonicalizer; sorted keys + no whitespace + UTF-8; ships locked with golden vectors before any other hash computation)
   - `scripts/hash-helpers.mjs`
   - `scripts/read-pool.mjs`
   - `scripts/pick-ds.mjs`
   - `scripts/read-section-catalog.mjs`
   - `scripts/generate-layout-plan.mjs`
   - `schemas/pool-manifest-read.schema.json`
   - `schemas/section-catalog.schema.json`
   - `schemas/component-manifest.schema.json`
   - `schemas/chosen-ds.schema.json` (documents `_picked_at` source contract: orchestrator-supplied via `handoff.inputs.picked_at` OR resume-preserved from existing `chosen-ds.json`; halt `PICKED_AT_REQUIRED` if neither)
   - `schemas/layout-plan.schema.json`
   - `data/page-kind-layout-rules.json`
   - `kit/quickref.md`
   - `kit/pool-curation-quickref.md`
   - `test/run-all.mjs` (skill-local harness runner; one Bun command runs the full suite)
   - `test/` fixtures and tests
2. **Shared section catalogs** at `.claude/shared/section-catalogs/<industry>/sections.json` for `hvac`, `plumbing`, `roofing`, `electrical`.
3. **Network-config schema edits** in Leaf 1: `pbn-network-config.schema.json` adds `pool_exhaustion_strategy`, `picker_seed`, `layout_variance_seed_offset`, `layout_variance_floor_pct`, `layout_variance_retry_budget` at the top level (matches planning's "direct config fields" wording); `pbn-network-config.example.json` updated in the same edit.
4. **Ledger schema edits** at `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`: adds three optional fields under `site_ledger` â€” `chosen_ds_slug` (string), `network_structural_variance_hash` (string), `per_page_structural_variance_hashes` (ordered array of `{page_slug, structural_variance_hash}`). `ledger.example.json` updated in the same edit. The orchestrator (Leaf 17) writes these on successful picker run; the schema additions ship here regardless of orchestrator runtime wiring readiness.
5. **Coordination addendums** (markdown notes filed in this phase brief's Addendum Log) describing:
   - Leaf 9 digest algorithm and canonicalizer choice (sha256 over canonical JSON of `[{section_id, variant}]`; canonicalizer = sorted keys + no whitespace + UTF-8; pinned in `scripts/canonical-json.mjs` header).
   - Leaf 4 page-kind enum snapshot location.
   - DS-pool blueprint POOL.md machine-readable block format (YAML frontmatter or fenced JSON, exactly-one-block invariant).
   - Leaf 17 orchestrator runtime wiring required to populate the new ledger fields and to call `dry_run_pool_check` at network planning.
6. **Verification artifacts**: passing `bun .claude/skills/design-pick-from-pool/test/run-all.mjs`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`; full harness pass; 10-site simulation produces 10 distinct slugs; forced-reuse fixture meets â‰¥40% variance floor.

## Complexity Posture

Prefer reusing the framework's existing patterns:

- Schema convention: copy from existing `schemas/` patterns in sibling skills.
- meta-create-skill handoff: copy template from `design-create-design-system` (closest sibling); read `meta-create-skill` source first to catch template drift.
- Script structure: pure `.mjs` modules with explicit exported functions; mirror sibling skills' existing `.claude/skills/*/scripts/*.mjs` convention. JSDoc `@param` / `@returns` on exports for IDE hinting; no TypeScript compilation path inside the skill.
- Test harness: skill-local `test/run-all.mjs` orchestrates the suite via Bun; tests use existing skill conventions where they exist.
- Canonical JSON helper: lives in this skill's `scripts/canonical-json.mjs` until a second consumer (Leaf 9 audit) materializes; promotion to `.claude/shared/` is a future concern, not this issue.

Do not introduce new framework-wide patterns. Do not add abstractions for hypothetical future needs. Do not refactor sibling skills.

## Risks

1. **High: Canonical JSON drift across environments.** Hash-based determinism (picker selection, per-page variance hash, network variance hash, `ds_snapshot_hash`, `pool_manifest_hash`) all depends on byte-stable JSON serialization across Node versions, platforms, and locales. *Mitigation:* Phase 3 ships the real canonicalizer immediately (sorted keys + no whitespace + UTF-8; rejection of non-JSON values BigInt/Symbol/undefined with named errors); golden vectors lock canonicalization rules before any other hash is computed. No placeholder path.

2. **High: Runtime variance-floor enforcement requires prior-site hashes from the ledger.** Under `reuse_with_variance`, the picker compares this site's per-page hashes against the original same-DS site's hashes. *Mitigation:* the network ledger carries them (Phase 8 ships the schema edit in this issue); orchestrator records `{site_id, chosen_ds_slug, network_structural_variance_hash, per_page_structural_variance_hashes[]}` after each successful picker run. Under `reuse_with_variance`, missing prior same-DS hash data halts with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` (named error, not warning). No graceful degradation path.

3. **High: `_picked_at` determinism violation.** Wall-clock `Date.now()` inside the picker breaks the byte-identical rerun contract `test/determinism.test.mjs` asserts. *Mitigation:* `_picked_at` is sourced from `handoff.inputs.picked_at` (orchestrator-supplied) OR preserved verbatim from an existing valid `chosen-ds.json` on resume. If neither is available, halt at input validation with `PICKED_AT_REQUIRED`. Documented in `chosen-ds.schema.json`; exercised by determinism-test fixtures across both source paths.

4. **High: Shared section catalog content burden.** 4 industries Ã— 14 page-kinds Ã— â‰¥4 optional sections Ã— â‰¥3 variants per common section is significant content. *Mitigation:* write `test/variant-density-floor.test.mjs` FIRST; let the test fail until catalogs are real; no green test = no commit.

5. **High: meta-create-skill template drift.** If `meta-create-skill` changes between planning and implementation, the generated shell may not match planning's expectations. *Mitigation:* read `meta-create-skill` source before composing the handoff; verify the partition mapping it accepts matches what planning specified; verify generated folder shape and SKILL.md frontmatter post-generation.

6. **Medium: POOL.md format ambiguity in absence of formal blueprint.** Until the DS-pool blueprint ships its formal POOL.md format, the picker commits to a specific machine-readable contract from documentation alone. *Mitigation:* `read-pool.mjs` supports both YAML frontmatter and fenced JSON code block (per planning's dual-format decision); enforces exactly-one-block invariant â€” halt `POOL_MANIFEST_AMBIGUOUS_FORMAT` if both forms present in the same document; pin the contract in `pool-manifest-read.schema.json` with explicit `_schema_version`; coordinate with the DS-pool seed author via written addendum.

7. **Medium: Ledger schema edit lands before orchestrator wiring.** The picker's runtime variance-floor enforcement assumes Leaf 17 writes the new ledger fields. *Mitigation:* schema additions are optional fields with no breaking effect on existing networks; until the orchestrator wires the writes, the picker halts under `reuse_with_variance` with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` â€” surface, not silence. The default strategy `block_at_network_planning` does not exercise this path, so existing networks continue to work.

8. **Medium: Test fixture pool maintenance.** Harness needs â‰¥10-DS pools, â‰¥5-DS pools, theme-pack-incomplete pools, drift fixtures, mode-lock fixtures, dual-format POOL.md fixtures (YAML frontmatter, fenced JSON, both-blocks-present-for-ambiguity-test). *Mitigation:* author all fixtures under `test/fixtures/<scenario>/` with a `README.md` per scenario; minimize duplication by parameterizing tests across fixtures.

9. **Medium: Cross-leaf coordination items getting deferred or verbal.** Standing rule: every coordination flag becomes either a concrete file edit (`pbn-network-config.*`, `ledger.*`) or a written addendum committed to this phase's `## Addendum Log`. No tracker tickets; no Slack threads.

10. **Low: Field-naming convention drift between schema and code.** Planning pins only `_schema_version` and `_picked_at` as underscored; everything else (including `reuse_generation`) is non-underscored. *Mitigation:* schema authoring is the source of truth; scripts read schema fields via destructuring with the public names; pre-completion residue scan returns zero results for `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback patterns.

11. **Low: Bun-vs-Node JSON quirks.** Picker scripts run under Bun (the framework runtime). The canonicalizer pin reduces the surface but does not eliminate BigInt or Symbol coercion edge cases. *Mitigation:* `test/digest-algorithm.test.mjs` runs under Bun; v1 ships under Bun only. If Leaf 17 later invokes the picker via Node-spawned process, the orchestrator owns the cross-runtime regression test.

## Ordered Execution Structure

The 14 phases below are dependency-ordered. Earlier phases must complete before later phases.

### Phase 1 â€” Skill shell generation

1. Read `meta-create-skill` source to confirm current handoff schema and partition vocabulary.
2. Compose handoff JSON with planning's exact `name`, `description`, `output-type`, `process-steps`, `validation-checks`, and `subroutines: ["targeted/regenerate-layout-only", "discovery/dry-run-pool-check"]`.
3. Invoke `meta-create-skill` per framework convention with the composed handoff. The durable artifacts are (a) the handoff JSON (logged into this phase's Addendum Log), (b) the generated folder shape, and (c) the generated `SKILL.md` frontmatter.
4. Verify generated folder shape: `.claude/skills/design-pick-from-pool/SKILL.md`, `subroutines/targeted/regenerate-layout-only/SKILL.md`, `subroutines/discovery/dry-run-pool-check/SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md` template-stub, `test/` placeholder.
5. Verify `SKILL.md` frontmatter matches planning's spec (workspace, output_scope, model, tools, output-type, context, disable-model-invocation, argument-hint).

### Phase 2 â€” Schemas in dependency order

1. `schemas/pool-manifest-read.schema.json` (upstream â€” defines what the picker reads).
2. `schemas/section-catalog.schema.json` (defines section vocabulary).
3. `schemas/component-manifest.schema.json` (defines theme-pack variant declarations).
4. `schemas/chosen-ds.schema.json` (references tokens, ds_snapshot_hash, pool_manifest_hash; documents `_picked_at` source contract: supplied via `handoff.inputs.picked_at` or preserved verbatim from existing valid `chosen-ds.json`; never wall-clock).
5. `schemas/layout-plan.schema.json` (references `section_id`, `variant` from catalog).

All schemas: JSON Schema draft 2020-12, `additionalProperties: false`, explicit enums for known string fields. Validator tests reject malformed shapes with named errors.

### Phase 3 â€” Canonical JSON + hash helpers (foundational, every later phase depends on this)

1. Choose canonicalizer: internal sorted-keys + no-whitespace + UTF-8 implementation (preferred over JCS dependency to keep complexity low and avoid a new framework dependency). Decision recorded in `scripts/canonical-json.mjs` header comment AND in this phase's `## Addendum Log` so Leaf 9 audit can adopt the same canonicalizer.
2. Author `scripts/canonical-json.mjs` â€” real canonicalizer, no placeholder. Sort object keys; preserve array order; no whitespace; UTF-8 bytes; reject non-JSON values (BigInt, Symbol, undefined) with named errors.
3. Author `scripts/hash-helpers.mjs` exporting (with JSDoc `@param` / `@returns`):
   - `sha256OverCanonical(value): string`
   - `dsSnapshotHash(tokensYamlString): string`
   - `poolManifestHash(manifestObject): string`
   - `structuralVarianceHash(sectionSequence): string` (operates on `[{section_id, variant}]`)
   - `networkStructuralVarianceHash(perPageHashes): string`
4. Author `test/digest-algorithm.test.mjs`: golden-file vectors for every helper. Locks canonicalization rules before any other hash is computed.

### Phase 4 â€” Variant-density floor harness + shared catalogs

1. Author `test/variant-density-floor.test.mjs` FIRST. Test asserts every catalog under `.claude/shared/section-catalogs/*/sections.json` declares â‰¥4 optional sections per page-kind and â‰¥3 variants per Hero/ServiceGrid/ReviewCard/ContactBlock/Footer. Test fails if any catalog falls short.
2. Author `.claude/shared/section-catalogs/hvac/sections.json`.
3. Author `.claude/shared/section-catalogs/plumbing/sections.json`.
4. Author `.claude/shared/section-catalogs/roofing/sections.json`.
5. Author `.claude/shared/section-catalogs/electrical/sections.json`.
6. Each catalog conforms to `section-catalog.schema.json` and meets the floor.

### Phase 5 â€” Layout-rules data file

1. Transcribe planning's `## Layout Rules Table` to `data/page-kind-layout-rules.json` verbatim.
2. Author `test/layout-rules-vs-leaf4-anatomy.test.mjs`: snapshot Leaf 4's emitted page-kind enum into `test/fixtures/leaf4-page-kinds.json`; assert exact 14-kind coverage.
3. Author `test/layout-rules-section-coverage.test.mjs`: every `section_id` in `page-kind-layout-rules.json` resolves in at least one shared section catalog.

### Phase 6 â€” Pool reader + picker

1. Author `scripts/read-pool.mjs`:
   - Detects POOL.md at `.claude/shared/design-systems/<industry>/POOL.md`.
   - Detects machine-readable manifest blocks: YAML frontmatter AND fenced JSON code block. Counts blocks present.
     - Zero blocks â†’ fall back to hand-curated `tokens.yaml` discovery (per planning's hand-curated mode); emit `POOL_MANIFEST_FALLBACK` advisory.
     - Exactly one block â†’ parse and validate against `pool-manifest-read.schema.json`.
     - Two blocks (one of each form) â†’ halt `POOL_MANIFEST_AMBIGUOUS_FORMAT`.
   - On parse failure of the present block: halt `POOL_MANIFEST_PARSE_FAILED`.
   - On hand-curated fallback: glob `<industry>/*/tokens.yaml`, parse folder names per slug convention, synthesize manifest, log `POOL_MANIFEST_FALLBACK`.
   - Halt with `POOL_NOT_FOUND` / `POOL_EMPTY` / `POOL_MANIFEST_VERSION_MISMATCH` per planning.
2. Author `scripts/pick-ds.mjs`:
   - Reads pool manifest + network ledger.
   - Normalizes config once at the boundary applying explicit defaults (`pool_exhaustion_strategy: "block_at_network_planning"`, `picker_seed: <network seed or explicit>`, `layout_variance_seed_offset: 0`, `layout_variance_floor_pct: 40`, `layout_variance_retry_budget: 3`); trusts the normalized object internally.
   - `available = pool âˆ’ ledger.prior_picks` (sorted lexicographically by slug).
   - Per-site invariant: `available.length === 0` â†’ halt `POOL_EXHAUSTED` (regardless of strategy).
   - Hash-seeded selection: `index = sha256OverCanonical([persona.id, industry, seed]) modulo available.length`.
   - Resolves `_picked_at`: prefer `handoff.inputs.picked_at`; otherwise preserve from existing valid `chosen-ds.json`; halt `PICKED_AT_REQUIRED` if neither.
   - Drift detection: if existing `chosen-ds.json` and recomputed `dsSnapshotHash` differs â†’ halt `DS_SNAPSHOT_DRIFT` reporting `{old_hash, new_hash, ds_path}`. No `accept_drift` flag.
   - Pool extension does not halt: `pool_manifest_hash` change alone is non-gating.
3. Author tests:
   - `test/no-repeat-10-sites.test.mjs`
   - `test/per-site-invariant.test.mjs`
   - `test/pool-exhaustion-halt.test.mjs`
   - `test/hand-curated-pool.test.mjs`
   - `test/pool-md-mode-lock.test.mjs`
   - `test/pool-md-parse-failure.test.mjs`
   - `test/pool-md-yaml-frontmatter.test.mjs`
   - `test/pool-md-fenced-json.test.mjs`
   - `test/pool-md-ambiguous-format.test.mjs`
   - `test/ds-snapshot-drift.test.mjs`
   - `test/pool-extension-no-halt.test.mjs`
   - `test/picked-at-required.test.mjs`

### Phase 7 â€” Section-catalog reader + layout-plan generator

1. Author `scripts/read-section-catalog.mjs`:
   - Detects DS theme-pack at `<chosen-ds>/astro-theme/src/components/`.
   - If theme-pack present: read per-component manifests (`<component>.manifest.json`); halt `THEME_PACK_INCOMPLETE` if any layout-plan-required section's manifest is missing.
   - If theme-pack absent (no `astro-theme/`): read `.claude/shared/section-catalogs/<industry>/sections.json`.
   - Halt `SECTION_CATALOG_MISSING` if neither source exists.
2. Author `scripts/generate-layout-plan.mjs`:
   - Reads `anatomy.pages`, `data/page-kind-layout-rules.json`, section catalog.
   - Per page: anchored_start (declared order) + hash-seeded shuffle of required_middle + hash-seeded inclusion of optional_middle + hash-seeded shuffle of selected optionals + anchored_end (declared order).
   - Per section: hash-seeded variant choice from `compatible_variants`.
   - Per-page seed: `sha256OverCanonical([persona.id, chosen_ds_slug, page.slug, seed, layout_variance_seed_offset, reuse_generation])`.
   - Compute `structural_variance_hash` per page via `hash-helpers`.
   - Compute `network_structural_variance_hash` over the array of per-page hashes.
3. Author tests:
   - `test/theme-pack-incompleteness.test.mjs`
   - `test/section-catalog-fallback.test.mjs`
   - `test/section-not-available.test.mjs`
   - `test/layout-variance-cross-site.test.mjs` (forced same-DS fixture)

### Phase 8 â€” Runtime variance-floor enforcement + ledger schema edit

1. Edit `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` to add three optional fields under `site_ledger`:
   - `chosen_ds_slug` (string, optional)
   - `network_structural_variance_hash` (string, optional)
   - `per_page_structural_variance_hashes` (ordered array of `{page_slug, structural_variance_hash}`, optional)
2. Update `ledger.example.json` in the same edit demonstrating populated values for one site entry.
3. Extend `generate-layout-plan.mjs` with runtime enforcement under `reuse_with_variance`:
   - On `reuse_generation > 0`: read prior same-DS site's `per_page_structural_variance_hashes` from the ledger.
   - Compute `% pages differing` between this site's hashes and prior site's hashes.
   - If `< layout_variance_floor_pct`: bump seed and re-roll up to `layout_variance_retry_budget` (default 3).
   - On retry-budget exhaustion: halt `LAYOUT_VARIANCE_FLOOR_NOT_MET`.
   - If prior same-DS hashes are absent from the ledger (orchestrator wiring not yet landed): halt `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`. No warning path; no skipping; no operator escape hatch.
4. Author tests:
   - `test/pool-exhaustion-reuse.test.mjs`
   - `test/layout-variance-runtime-enforce.test.mjs`
   - `test/layout-variance-retry-exhaust.test.mjs`
   - `test/layout-variance-preconditions-missing.test.mjs` (asserts halt under `reuse_with_variance` when ledger fields absent).

### Phase 9 â€” Subroutines

1. Direct-author `subroutines/discovery/dry-run-pool-check/`:
   - Side-effect-free.
   - Reads pool manifest + network config target_site_count + ledger.
   - Returns `{pool_size, available_size, would_exhaust: bool}`.
   - Test: `test/dry-run-pool-check.test.mjs`.
2. Direct-author `subroutines/targeted/regenerate-layout-only/`:
   - Reads existing `chosen-ds.json` for slug.
   - Re-runs layout-plan generation using current anatomy.
   - Halts if `chosen-ds.json` is absent, corrupt, or its `ds_snapshot_hash` drifted.
   - Test: `test/regenerate-layout-only.test.mjs`.
3. Author `test/pool-exhaustion-preflight.test.mjs`: `dry_run_pool_check` returns `would_exhaust: true` for short-pool network; orchestrator simulation refuses; verifies preflight permits the network when `reuse_with_variance` is enabled.

### Phase 10 â€” Determinism harness

1. `test/determinism.test.mjs`: runs full skill twice with identical inputs against a fixture pool; asserts byte-identical `chosen-ds.json` and `layout-plan.json`. Exercises both `_picked_at` source paths (orchestrator-supplied; resume-preserved).
2. Run on local + CI to catch environment-driven nondeterminism.

### Phase 11 â€” Operator documentation

1. Fill `kit/quickref.md` body: per-site invocation, exhaustion-strategy decision tree, layout-variance score interpretation, drift-handling on resume, orchestrator pre-flight contract.
2. Fill `kit/pool-curation-quickref.md` body: hand-curated pool minimal contract (`tokens.yaml` per DS folder), 12 sample DS folder names per v1 industry, mode-lock semantics, sample slug convention `<archetype>-<style>-<color>`, POOL.md dual-format (YAML frontmatter recommended; fenced JSON also supported; do not include both).

### Phase 12 â€” Cross-leaf coordination

1. Edit Leaf 1's `pbn-network-config.schema.json` to add at the top level (matches planning's "direct config fields" wording): `pool_exhaustion_strategy` (enum), `picker_seed` (string), `layout_variance_seed_offset` (integer, default 0), `layout_variance_floor_pct` (number 0-100, default 40), `layout_variance_retry_budget` (integer, default 3). Update `pbn-network-config.example.json` in the same edit.
2. Ledger schema edit and example update (covered in Phase 8 step 1-2; cross-referenced here for cross-leaf coordination tracking).
3. Snapshot Leaf 4's page-kind enum into `test/fixtures/leaf4-page-kinds.json` (single source of truth for harness coverage check).
4. Write Leaf 9 audit coordination addendum into this phase's Addendum Log: digest algorithm = sha256 over canonical JSON of `[{section_id, variant}]`; canonicalizer = sorted keys + no whitespace + UTF-8 (pinned in `scripts/canonical-json.mjs` header); audit reads picker-emitted hashes only, does not recompute.
5. Write DS-pool blueprint coordination addendum into this phase's Addendum Log: POOL.md must carry exactly one machine-readable manifest block (YAML frontmatter OR fenced JSON, not both) conforming to `pool-manifest-read.schema.json`; explicit `_schema_version` at top of parsed object; `kit/pool-curation-quickref.md` recommends YAML frontmatter as the default form.
6. Write Leaf 17 orchestrator runtime coordination addendum into this phase's Addendum Log: orchestrator must (a) call `dry_run_pool_check` at network planning before per-site work, (b) write the new ledger fields after each successful picker run, (c) own the `accept-ds-drift` resume command (out of picker scope).

### Phase 13 â€” Verification gate

All four commands must be green; partial-green is not acceptance:

1. `bun .claude/skills/design-pick-from-pool/test/run-all.mjs` â€” full skill-local acceptance harness (every test pinned in planning's checklist J).
2. `bun run skills:scan --json` â€” framework-level skill scanner.
3. `bun run hooks:typecheck` â€” hook source typecheck.
4. `bun run hooks:verify` â€” full hook verification.

### Phase 14 â€” End-to-end smoke (hard completion gate)

1. 10-site network simulation against fixture pool (12 DSes); assert 10 distinct `chosen_ds_slug` values.
2. Forced same-DS reuse fixture; assert â‰¥40% page-sequence variance under runtime enforcement.
3. All halt-condition tests raise correct named errors (`POOL_EXHAUSTED`, `POOL_MANIFEST_PARSE_FAILED`, `POOL_MANIFEST_AMBIGUOUS_FORMAT`, `THEME_PACK_INCOMPLETE`, `DS_SNAPSHOT_DRIFT`, `LAYOUT_VARIANCE_FLOOR_NOT_MET`, `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`, `PICKED_AT_REQUIRED`).
4. Spot-check generated artifacts validate against `chosen-ds.schema.json` and `layout-plan.schema.json`.
5. Pre-completion residue scan returns zero results across picker code, scripts, schemas, kit/quickrefs, AND tests for: `accept_drift`, `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback patterns (`fall.?back`, `skip.*warn`, `if.*missing.*continue`).

Phase 14 must be fully green before the issue advances to `C-ready`.

## Review Addendum

- Last review date: 2026-05-05
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex (session system label)
- Addendum authored by: Codex
- Issue state: D-merge-design-system-picker-from-pool
- Summary: Codex contract review found no remaining implementation findings. The issue is merge-ready in `D-merge-design-system-picker-from-pool`; both main checkout and active worktree already have a single canonical `D-merge` root, and fresh verification is green.

### Fix Checklist
- [x] No contract findings remain.
  - [x] Skill folder, scripts, schemas, kit docs, subroutines, test harness, and four shared section catalogs match the implementation plan surface.
  - [x] Network-config schema/example and ledger schema/example contain the required additive fields.
  - [x] Theme-pack completeness is scoped to mandatory pre-checks plus actual emitted layout references; unselected optional manifests are not required.
  - [x] Runtime schema validation, deterministic `_picked_at`, source-aware halts, and partial prior-hash precondition checks remain covered.

## Previous Review Addendum

- Last review date: 2026-05-05
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-design-system-picker-from-pool
- Summary: Independent re-verification of Codex's follow-up C-fix repair against the live working tree. The theme-pack pre-check now contains only mandatory sections (`generate-layout-plan.mjs:48-62` `collectMandatorySectionIds`); the catalog reader returns its `source` mode (`read-section-catalog.mjs:22,32`); a new source-aware post-build pass `assertPlanSectionsAvailable` (`generate-layout-plan.mjs:136-145`) walks every emitted section and halts via `missingSectionCode` (`generate-layout-plan.mjs:151-153`) which maps `theme_pack` → `THEME_PACK_INCOMPLETE` and shared → `SECTION_NOT_AVAILABLE`. The positive test `themePackCurrentAnatomyScope` now uses `currentLayoutSectionIds()` (`test/cases.mjs:434-444`) which mirrors the picker's hash-fraction filter, and explicitly asserts `TrustBar` (an unselected optional) is omitted from the fixture. All four verification commands run green (35/35 + empty `skills:scan` + clean `tsc` + 29 hook tests + context-loading + mojibake scans). Residue scan returns zero hits. The issue is merge-ready and the root has been renamed to `D-merge-design-system-picker-from-pool` in both the worktree and the main checkout.

### Fix Checklist
- [x] Restrict theme-pack completeness to sections that the generated layout plan actually references.
  - [x] In `generate-layout-plan.mjs:47-62`, drop `rule.optional_middle.map((section) => section.id)` from the pre-build required-section list; that list is consumed by the pre-build catalog completeness check and previously treated every optional as required regardless of hash selection. Phase 7's contract says theme-pack mode halts when "any layout-plan-required section's manifest is missing".
  - [x] Keep the pre-build check as a fast-fail for `anchored_start`, `required_middle`, and `anchored_end` (mandatory regardless of hash). Preserve the existing fix that scopes page kinds to `input.anatomy.pages` only.
  - [x] Add a post-build completeness pass: after `buildLayoutPlan` produces `pages[*].section_sequence`, verify every emitted `section_id` resolves in the catalog. In theme-pack source mode halt `THEME_PACK_INCOMPLETE`; in shared source mode halt `SECTION_NOT_AVAILABLE`. Thread the `source` returned from `readSectionCatalog` into the post-build pass so the named error matches Phase 7 step 1.
  - [x] Per-section halt behavior is now source-aware, so theme-pack-mode misses surface as `THEME_PACK_INCOMPLETE`, not `SECTION_NOT_AVAILABLE`.
  - [x] Add a positive regression in `test/cases.mjs`: a theme pack that omits an unselected optional section for a current page kind succeeds and produces a valid layout plan.
  - [x] Keep the negative regression asserting `THEME_PACK_INCOMPLETE` for a section that the actual generated plan references.

### Implementation Checklist QA Status
- [x] New skill folder and expected script/schema/kit/test/subroutine surfaces are present.
- [x] Shared section catalogs for `hvac`, `plumbing`, `roofing`, and `electrical` are present.
- [x] Network config schema and example contain the five additive top-level picker fields.
- [x] Ledger schema and example contain the three additive `site_ledger` fields.
- [x] Phase 13 four-command verification gate is green: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs` (35/35), `bun run skills:scan --json` (empty violations/findings/regressions), `bun run hooks:typecheck` (clean tsc), `bun run hooks:verify` (29 hook tests + context-loading + mojibake scans pass).
- [x] Residue scan returns zero hits across the skill for `accept_drift`, `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback patterns (`fall.?back`, `skip.*warn`, `if.*missing.*continue`).
- [x] Boundary schema validation runs at every external read/write boundary: `read-pool.mjs:140`, `read-section-catalog.mjs:30,48,60`, `pick-ds.mjs:73`, `generate-layout-plan.mjs:168`. Backed by validator-driven rejection cases in `test/cases.mjs::schemaShape`.
- [x] `compareAgainstPriorSameDs` (`generate-layout-plan.mjs:142-159`) halts `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` on partial prior page-hash coverage; covered by both the whole-array-absent and partial-coverage variants in `test/cases.mjs::layoutVariancePreconditionsMissing`.
- [x] Phase 14 acceptance is fully met after the repair pass: theme-pack completeness is scoped to mandatory pre-checks plus actual generated layout references, and unselected optional section manifests are not required.

## Regression Checklist

- [x] Sibling skill `design-create-design-system` is not modified.
- [x] Sibling skill `design-create-mockup` is not modified.
- [x] No framework-wide patterns (other skills, shared scripts) are altered without explicit need.
- [x] Existing `.claude/shared/` layout is additive only (new `section-catalogs/` directory; no edits to existing shared content).
- [x] `pbn-network-config.schema.json` edits are additive (5 new top-level optional fields with defaults; no existing fields removed or reshaped).
- [x] `ledger.schema.json` edits are additive (3 new optional fields under `site_ledger`; no existing fields removed or reshaped). Existing networks continue to validate.
- [x] No git history rewrites; no force-pushes; no destructive operations.
- [x] All four verification commands (`run-all.mjs`, `skills:scan --json`, `hooks:typecheck`, `hooks:verify`) pass on the worktree before merge.

## Rollout Notes

- This skill ships before the formal DS-pool blueprint. Operators using v1 must follow `kit/pool-curation-quickref.md` to stand up a hand-curated pool. POOL.md dual-format support is forward-compatible with the formal blueprint when it ships.
- Network-config field additions in Leaf 1 are non-breaking: 5 new top-level optional fields with defaults. Existing networks continue to work; new networks that want the new behavior set the fields explicitly.
- Ledger schema field additions in Leaf 17 are non-breaking: 3 new optional fields under `site_ledger`. Existing ledgers validate without the fields.
- Until the orchestrator (Leaf 17) wires the per-site writes of the new ledger fields, the default strategy `block_at_network_planning` continues to work fully. Networks running under `reuse_with_variance` will halt at the picker with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` until the orchestrator wiring lands â€” surface, not silence. This is intentional: planning's no-fallback posture rules out warning-and-skip paths.
- The picker's `dry_run_pool_check` subroutine is callable independently; orchestrators that do not yet integrate it can ignore it and the picker still functions per its other layers (with the understanding that pool-exhaustion only surfaces at the per-site invariant check, not at planning gate, until orchestrator wiring catches up).

## Done Means

- [x] All deliverables in `## Deliverables` (1-6) shipped.
- [x] All ordered execution phases (1-14) completed in order.
- [x] All acceptance criteria from `planning/plan.md` `## Acceptance Criteria` (1-20) demonstrably met.
- [x] Phase 13 verification gate is fully green: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`.
- [x] Phase 14 end-to-end smoke is fully green: 10-site simulation produces 10 distinct slugs; forced-reuse fixture meets >=40% variance floor; every halt-condition raises the correct named error; residue scans return zero results.
- [x] Cross-leaf coordination addendums (Leaf 4, Leaf 9, Leaf 17, DS-pool blueprint) written in the Addendum Log.
- [x] Implementation synthesis approved.
- [x] `check-issue` confirms implementation matches the contract.

## Addendum Log

- Implementation plan migrated from `planning/plan.md` after user approval on 2026-05-05. Ordered execution structure derived from planning's `## Creation Path > Implementation phase contract` and `## Detailed Checklist`. No decisions changed during migration; the migrated brief was the execution-flavored translation of the synthesized planning brief.
- Implementation synthesis pass (2026-05-05) merged Claude's and Codex's independent positions plus both first-round rebuttal addendums plus Claude's user-authorized second-round rebuttal addendum. Both consultants converged after two rebuttal rounds; no real fork remained at synthesis time. Major changes from the migrated `I-draft` brief:
  - `_picked_at` deterministic-source contract pinned: orchestrator-supplied via `handoff.inputs.picked_at` OR resume-preserved from existing valid `chosen-ds.json`; halt `PICKED_AT_REQUIRED` if neither. Never wall-clock. Documented in `chosen-ds.schema.json` and exercised by `test/picked-at-required.test.mjs` plus determinism-test fixtures.
  - Ledger schema edit promoted from coordination addendum to a real deliverable: `ledger.schema.json` and `ledger.example.json` ship in this issue with three new optional fields under `site_ledger` (`chosen_ds_slug`, `network_structural_variance_hash`, `per_page_structural_variance_hashes`). Phase 8 owns the edit alongside runtime variance-floor enforcement.
  - Graceful-degradation language stripped from `## Rollout Notes`. Under `reuse_with_variance`, missing prior same-DS hash data halts with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` â€” no warning path, no skipping, no operator escape hatch.
  - Skill-local harness runner pinned at `.claude/skills/design-pick-from-pool/test/run-all.mjs`. Verification gate (Phase 13) becomes four commands: `run-all.mjs`, `skills:scan --json`, `hooks:typecheck`, `hooks:verify`. Partial-green is not acceptance.
  - Picker config field placement pinned at the top level of `pbn-network-config.schema.json` with explicit boundary defaulting in `pick-ds.mjs`. `pbn-network-config.example.json` updated in the same edit.
  - POOL.md format pin: dual-format support (YAML frontmatter OR fenced JSON code block, not both) with exactly-one-block invariant; halt `POOL_MANIFEST_AMBIGUOUS_FORMAT` if both forms present in the same document. `kit/pool-curation-quickref.md` recommends YAML frontmatter as the default form but does not declare fenced JSON unsupported. Faithful to planning's dual-format decision.
  - No `scripts/types.ts` and no new TypeScript compilation path. Picker scripts ship as pure `.mjs` with JSDoc on exports; boundary contracts come from JSON Schema validation at every external boundary plus pure-JS helpers internally.
  - Phase 3 ships the real canonicalizer immediately (sorted keys + no whitespace + UTF-8); no placeholder `JSON.stringify` path; no FIXME completion blockers. Golden vectors lock canonicalization rules before any other hash is computed.
  - Phase 14 promoted to a hard completion gate: 10-site simulation, forced same-DS variance, named halt-condition tests, artifact schema checks, and residue scans must all be fully green before `C-ready`.
  - Residue-scan checklist broadened to include `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback language patterns (`fall.?back`, `skip.*warn`, `if.*missing.*continue`) alongside `accept_drift`. Pre-completion `grep -r` returns zero results across picker code, scripts, schemas, kit/quickrefs, AND tests.
  - Phase 1 step 3 wording: "Invoke `meta-create-skill` per framework convention" without privileging a specific agent mechanism; durable artifacts (handoff JSON, generated folder shape, generated SKILL.md frontmatter) are the contract.
  - Leaf 17 orchestrator runtime wiring promoted to a tracked addendum (orchestrator calls `dry_run_pool_check` at planning, writes new ledger fields, owns `accept-ds-drift` resume command).
- No real forks remain at synthesis. Awaiting user approval to advance the issue to `I-ready` and execute.
- QA review (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Issue state: I-ready-design-system-picker-from-pool. Result: repairs required before this can advance. Findings were recorded in `## Review Addendum`: POOL.md documentation-only fallback halts instead of hand-curated fallback, layout-plan seed composition omits the pinned picker seed tuple, regenerate-layout-only lacks named absent/corrupt/drift halts, and canonical key ordering uses locale-sensitive sorting.
- QA repair pass (2026-05-05). All four Review Addendum findings were fixed: docs-only `POOL.md` now uses hand-curated discovery with `POOL_MANIFEST_FALLBACK`; layout plan generation derives optional inclusion, shuffling, and variants from the pinned per-page seed tuple; `regenerate-layout-only` now halts on missing/corrupt chosen artifacts and DS snapshot drift; canonical key and slug ordering now use code-unit sorting. Harness expanded from 29 to 34 tests and all Phase 13/14 commands pass.
- Contract review (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Issue state changed to `C-fix-design-system-picker-from-pool`. Result: repairs required before merge. Findings recorded in `## Review Addendum`: schema files are shipped but not used for real boundary validation, theme-pack completeness is checked against the full global rules table instead of the current anatomy/layout plan, and partial prior ledger hashes can satisfy variance preconditions by being counted as differences.
- Contract review (2026-05-05). Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude. Issue state stays `C-fix-design-system-picker-from-pool`. Independent re-verification of the prior Codex contract review against the live working tree: all four verification commands run green; residue scan returns zero hits; but the three findings remain real and unfixed (no runtime validator path consumes the shipped JSON Schemas; `generate-layout-plan.mjs:17-22` collects `requiredSectionIds` from the global rules table instead of `input.anatomy.pages`; `compareAgainstPriorSameDs` at `generate-layout-plan.mjs:124-137` counts unknown prior page slugs as "differing" instead of halting `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`). The `## Review Addendum` was refreshed with file:line evidence and tightened sub-checklists. Main checkout was still at `I-ready-design-system-picker-from-pool` because Codex's `I-ready -> C-ready -> C-fix` rename trail had not been mirrored; this review pass syncs it to `C-fix-design-system-picker-from-pool` per the Issue State Sync Rule.
- C-fix repair pass (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). All three Claude/Codex review findings were fixed in code and tests: a skill-local JSON Schema validator now enforces the shipped schemas at external read/write boundaries; `generate-layout-plan.mjs` scopes theme-pack completeness to `input.anatomy.pages`; and `compareAgainstPriorSameDs` halts `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` when prior per-page hash coverage is partial. Harness expanded to 35 tests, including malformed schema rejection, current-anatomy theme-pack coverage, and partial prior hash precondition coverage. Verification pass is green: `run-all.mjs`, `skills:scan --json`, `hooks:typecheck`, `hooks:verify`, and residue scan.
- Contract review (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Issue state remains `C-fix-design-system-picker-from-pool`. Result: one repair still required before merge. Re-check confirmed runtime schema validation and partial prior-hash preconditions are repaired, but theme-pack completeness still over-scopes from actual generated layout references to every possible optional section for the current page kinds. Focused skill harness passes 35/35 and residue scan is clean.
- Contract review (2026-05-05). Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude. Issue state remains `C-fix-design-system-picker-from-pool`. Independent re-verification of Codex's latest finding against the live working tree: confirmed real and unfixed. The first three C-fix findings (boundary validation, anatomy-scoped page kinds, partial-coverage variance preconditions) are fully repaired in code and tests; verification gate is green (35/35 + clean skills:scan + clean hooks:typecheck + clean hooks:verify) and residue scan returns zero hits. The remaining contract gap: `generate-layout-plan.mjs:47-62` `collectRequiredSectionIds` includes `rule.optional_middle.map((section) => section.id)` for every optional section of every anatomy-scoped page kind, but `generate-layout-plan.mjs:85` only selects optionals via the hash-fraction filter â€” so a theme pack that legitimately omits an unselected optional manifest still halts `THEME_PACK_INCOMPLETE` even though the generated plan does not reference it. The new positive test `themePackCurrentAnatomyScope` (cases.mjs:171-177) ships every anatomy-scoped optional and so does not cover the gap. The Review Addendum was refreshed with a five-step fix checklist that drops optionals from the pre-build check, adds a source-aware post-build pass, and adds a positive regression for unselected-optional omission.
- C-fix repair pass (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. The remaining theme-pack completeness finding was fixed: the pre-build check now covers only mandatory current-anatomy sections, generated layout sections are checked source-aware against the chosen catalog, and the positive regression omits an unselected optional current-page-kind manifest while still passing. Verification pass is green: `run-all.mjs`, `skills:scan --json`, `hooks:typecheck`, `hooks:verify`, and residue scan.
- QA review (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Issue state remains `C-fix-design-system-picker-from-pool` per implement-issue QA instruction not to rename issue roots. Result: no findings. Re-checked the active repair against the live working tree: mandatory-only theme-pack precheck, source-aware actual-layout postcheck, unselected optional positive regression, schema boundary validation, and partial prior-hash preconditions are all covered; focused harness passes 35/35, framework verification commands pass, and residue scan returns zero hits.
- Required implement-issue QA review (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Issue state remains `C-fix-design-system-picker-from-pool`; independent `check-issue` gate intentionally left unchecked. Result: no findings. Independently inspected Claude's latest theme-pack completeness addendum against the live code: pre-build required sections exclude `optional_middle` while still fast-failing mandatory current-anatomy sections, emitted layout sections halt source-aware (`THEME_PACK_INCOMPLETE` for theme-pack misses, `SECTION_NOT_AVAILABLE` for shared misses), the positive regression omits an unselected current-page-kind optional manifest and passes, the negative regression still fails for an emitted/mandatory missing section, schema validation remains wired at boundaries, and prior-hash preconditions still halt on partial coverage. Verification rerun: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs` (35/35), `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`, and residue scan across picker/shared catalogs returned zero hits.
- Contract review (2026-05-05). Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude. Issue state advanced from `C-fix-design-system-picker-from-pool` to `D-merge-design-system-picker-from-pool` in both the worktree and the main checkout (single canonical root in each, `git ls-files` confirmed). Independent re-verification of the follow-up C-fix repair against the live working tree: `collectMandatorySectionIds` (`generate-layout-plan.mjs:48-62`) now covers only `anchored_start`/`required_middle`/`anchored_end`; `readSectionCatalog` returns its `source` mode and threads it through; `assertPlanSectionsAvailable` (`generate-layout-plan.mjs:136-145`) walks emitted sections and halts via `missingSectionCode` (lines 151-153), which maps theme-pack misses to `THEME_PACK_INCOMPLETE` and shared misses to `SECTION_NOT_AVAILABLE`; per-section halts in `sectionEntry` (lines 120-128) are likewise source-aware. The positive regression `themePackCurrentAnatomyScope` (cases.mjs:171-179) uses `currentLayoutSectionIds()` (cases.mjs:434-444) which mirrors the picker's hash-fraction filter and explicitly asserts `TrustBar` is omitted; the negative regression `themePackIncompleteness` (cases.mjs:163-169) still halts `THEME_PACK_INCOMPLETE`. All four verification commands run green (35/35 harness + empty `skills:scan` + clean `hooks:typecheck` + 29 hook tests + context-loading + mojibake scans pass) and the residue scan returns zero hits. Issue is merge-ready. The `## Review Addendum` was refreshed to merge-ready state and this entry records the rename.
- Contract review (2026-05-05). Checked by agent: Codex. Checker LLM: GPT-5 Codex (session system label). Addendum authored by: Codex. Issue state remains `D-merge-design-system-picker-from-pool`; both the main checkout and active worktree have exactly one canonical root for this slug, and the active git index lists only `D-merge-design-system-picker-from-pool` issue paths. Result: no findings. Rechecked implementation surfaces against the plan and regression checklist: the skill, schemas, quickrefs, subroutines, harness, shared catalogs, network-config schema/example, and ledger schema/example are present; Claude's theme-pack completeness finding remains repaired; runtime schema validation and prior-hash preconditions remain covered. Fresh verification passed: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs` (35/35), `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`, and residue scan returned zero hits. The `check-issue` done gate is now checked.

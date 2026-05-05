# Position

Codex agrees with the core shape of this planning brief: `design-pick-from-pool` should be a deterministic consumer of an existing industry design-system pool, not a generator, and it should emit both the selected design-system artifact and the page-level layout contract that downstream leaves can consume without inventing their own structure.

The issue is worth approving for implementation planning, but the synthesis should tighten several contract edges before execution:

1. The pool-exhaustion default is internally inconsistent. The brief recommends `halt` in Findings, while the meta-create-skill handoff text says the default is `block_at_network_planning`. The safer final contract is both: orchestrator preflight should use `block_at_network_planning` before the network starts, and the per-site picker should still halt with `POOL_EXHAUSTED` if the ledger and pool state make the invariant false at pick time. `reuse_with_variance` should remain an explicit degraded mode, not a passing substitute for the normal no-repeat rule.
2. POOL.md mode must be machine-readable enough to validate. The pool blueprint seed says consumers must read `POOL.md` and must not enumerate folders when it exists, because partial folders may exist during generation. This picker can support hand-curated pools, but the discovery mode should lock cleanly: POOL.md present means manifest-driven discovery only; POOL.md absent means filesystem discovery from complete `tokens.yaml` folders with a structured `POOL_MANIFEST_FALLBACK` warning.
3. Resume drift should distinguish "the chosen DS changed" from "the pool grew." If an existing site already has `chosen-ds.json`, a newly added sibling DS in the same pool should not invalidate that site. The artifact should record both a pool/manifest hash for selection forensics and a chosen-DS snapshot hash over the picked DS's tokens and theme-pack manifest. Resume should halt on chosen-DS drift; pool extension should affect only future picks or explicit re-pick operations.
4. `layout-plan.json` is not optional. Leaf 6, Leaf 10, dev-build-astro, and Leaf 9 need one shared page-section contract. If this leaf emits only `chosen-ds.json`, the network will split page structure across three downstream implementations and lose the cross-site variance audit surface.
5. Section catalogs should be treated as a real compatibility layer, not a loose naming convention. Theme-pack component manifests should be authoritative when present; shared section catalogs should be the v1 bridge for hand-curated token-only pools. Both sources need the same strict schema and the same page-kind compatibility vocabulary.
6. The page-kind enum is the hardest cross-leaf invariant. The layout rules must cover the exact Leaf 4 sitemap page kinds and no extras. This should be verified by a test that imports or snapshots the Leaf 4 enum rather than relying on copied prose.

The planning direction is therefore: approve the skill, keep the two output files, keep deterministic catalog selection, keep hand-curated pool support, but resolve the exhaustion default, discovery-mode lock, and drift semantics before implementation.

# Recommended Direction

Implement a new `.claude/skills/design-pick-from-pool/` skill generated through `meta-create-skill`, then enrich it with direct-authored scripts, schemas, data, fixtures, and quickrefs. Do not extend `design-create-design-system`; that skill owns single-brand token generation and deliberately stops before pool-level selection or per-site layout planning.

The final plan should define this runtime pipeline:

1. Validate handoff inputs: `industry_slug`, `persona_path`, `network_ledger_path`, `site_anatomy_path`, `network_config_path`, and the per-site `05-design-system/` output directory.
2. Read the pool in exactly one mode:
   - If `.claude/shared/design-systems/<industry>/POOL.md` exists, parse the supported manifest structure, validate its version, and ignore extra folders outside the manifest except for a warning.
   - If `POOL.md` is absent, discover hand-curated candidates by globbing `<industry>/*/tokens.yaml`, derive the slug from the folder name, and synthesize the minimal manifest fields.
3. Run the no-repeat filter against the network ledger's prior `chosen_ds_slug` values.
4. Apply exhaustion handling:
   - `block_at_network_planning`: orchestrator preflight refuses to start when pool size is smaller than target network size.
   - `halt`: picker raises `POOL_EXHAUSTED` with the industry, pool path, candidate count, prior slug list, and target site.
   - `reuse_with_variance`: allowed only when explicitly configured; record `_reuse_generation` and make the audit able to see that the DS uniqueness invariant was relaxed.
5. Pick from available candidates with a stable hash seed over the persona, industry, picker seed, and ledger-derived prior-pick set. Sort candidates before indexing so filesystem order cannot affect output.
6. Resolve the picked DS:
   - Embed the parsed token snapshot in `chosen-ds.json`.
   - Record `chosen_ds_slug`, `industry`, `pool_mode`, `pool_manifest_hash`, `ds_snapshot_hash`, optional `theme_pack_path`, optional `theme_pack_version`, and `_reuse_generation`.
   - Use one canonical field naming style. Prefer non-underscored public contract fields, reserving underscored fields only for diagnostic/internal hashes if the wider framework already follows that convention.
7. Read the section catalog:
   - Prefer the picked DS's theme-pack component manifests.
   - Fall back to `.claude/shared/section-catalogs/<industry>/sections.json` for hand-curated pools.
   - Validate catalog, component manifests, and page-kind layout rules before generating any output.
8. Generate `layout-plan.json` deterministically from anatomy pages, page-kind rules, chosen DS slug, persona, seed, `layout_variance_seed_offset`, and `_reuse_generation`.
9. Produce variance through three axes: anchored/free section ordering, optional-section inclusion, and component-variant choice.
10. Validate both outputs against JSON Schemas and write them atomically into `05-design-system/`.

For creation mechanics, the implementation plan should keep the meta-create-skill handoff focused on the skill shell and advertised subroutines. The detailed behavior belongs in direct-authored scripts and tests after generation. That matches the existing `meta-create-skill` contract, which scaffolds skill shape and validation expectations but does not replace implementation work.

# Risks

1. **High: Exhaustion semantics can undermine the core no-repeat promise.** If `reuse_with_variance` is treated as a normal successful run, the network can pass Leaf 7 while violating the seed's "10 sites use 10 distinct DSes" intent. The plan should make reuse an explicit degraded mode that is visible in artifacts and audit.
2. **High: POOL.md parsing can become brittle if it is prose-first.** A markdown table is fine for humans, but the picker needs a versioned machine-readable manifest shape. Without that, small documentation edits can break selection.
3. **High: Broad pool drift checks can create false resume failures.** Hashing the entire pool means adding a new DS breaks existing sites even when their chosen DS did not change. The picker needs both selection forensics and per-DS drift detection.
4. **High: Page-kind drift will break downstream generation.** Leaf 4 produces the sitemap page kinds. Leaf 7 maps those kinds to section sequences. Leaf 10 writes content into those sections. A copied enum will drift unless the harness checks exact coverage.
5. **Medium: Section catalog fallback can hide missing theme-pack work.** The fallback is required for v1 hand-curation, but when a formal theme-pack exists and is incomplete, the picker should not silently paper over that by using the shared catalog. Formal mode should expose incomplete theme-packs.
6. **Medium: Parallel picker invocation can duplicate DS selections.** The plan correctly says v1 orchestration is sequential. The skill should document that as a hard caller contract and the orchestrator should enforce it before any future parallelization.
7. **Medium: Layout variance scoring can drift away from the audit.** This skill emits variance hashes and fixtures; Leaf 9 owns network-level audit thresholds. The two leaves must share the score vocabulary so a layout that "passes" the picker harness means the same thing to the audit.
8. **Low: Shared section catalogs are a data-maintenance burden.** Shipping `hvac`, `plumbing`, `roofing`, and `electrical` catalogs is useful, but each catalog must be tested against the same schema and page-kind rules or v1 will accumulate quiet mismatches.

# Simpler Alternative

The simplest viable alternative is a pick-only skill that reads the pool, enforces no-repeat, and writes `chosen-ds.json`, leaving layout to dev-build-astro. Codex does not recommend that path because it moves the hardest coordination problem downstream. Leaf 6, Leaf 10, dev-build-astro, and Leaf 9 would each need to infer page structure independently, which is more total complexity than a deterministic `layout-plan.json` here.

A narrower acceptable simplification is to keep the full two-artifact contract but reduce implementation branching:

- Ship only two discovery modes: POOL.md manifest mode and hand-curated `tokens.yaml` mode.
- Keep `block_at_network_planning` plus picker-level `POOL_EXHAUSTED` as the normal behavior.
- Keep `reuse_with_variance` behind explicit operator config and audit visibility.
- Ship one layout-only regeneration subroutine plus one dry-run pool-check subroutine.

That keeps the skill focused without giving up the downstream contract.

# Checklist

- [ ] Resolve the exhaustion default as network preflight plus picker-level halt.
- [ ] Define POOL.md's machine-readable manifest contract and version handling.
- [ ] Lock discovery mode: POOL.md present means manifest mode; POOL.md absent means hand-curated filesystem mode.
- [ ] Define exact `chosen-ds.json` schema fields, including token snapshot, pool mode, manifest hash, chosen-DS snapshot hash, theme-pack path/version, and reuse generation.
- [ ] Define exact `layout-plan.json` schema fields, including page slug, page kind, ordered sections, source bucket, component variant, per-page structural hash, and network structural hash.
- [ ] Decide the public/internal field naming convention for hashes before schemas are written.
- [ ] Require stable candidate sorting before hash-index selection.
- [ ] Require all YAML and JSON inputs to be schema-validated once at the boundary.
- [ ] Keep the picker read-only against the network ledger.
- [ ] Make orchestrator responsible for sequential picker invocation and ledger updates.
- [ ] Add the dry-run pool-check subroutine for orchestrator preflight.
- [ ] Add the layout-only regeneration subroutine for Leaf 4 anatomy changes.
- [ ] Validate page-kind layout rules against the Leaf 4 page-kind enum.
- [ ] Validate section catalogs and component manifests against strict schemas.
- [ ] Ensure formal theme-pack mode fails on incomplete component manifests instead of silently using the shared fallback.
- [ ] Ensure hand-curated mode works with only `tokens.yaml` per DS folder and emits `POOL_MANIFEST_FALLBACK`.
- [ ] Add fixtures for POOL.md mode, hand-curated mode, exhausted pool, explicit reuse, DS drift, pool extension without chosen-DS drift, and section-catalog fallback.
- [ ] Add a 10-site simulation proving distinct DS slugs under a sufficiently large pool.
- [ ] Add a same-DS forced-reuse simulation proving layout structural variance changes under `_reuse_generation`.
- [ ] Coordinate Leaf 1 config fields: `pool_exhaustion_strategy`, `picker_seed`, `layout_variance_seed_offset`, `layout_variance_floor_pct`, and `layout_variance_retry_budget`.
- [ ] Coordinate Leaf 6 consumption of `chosen-ds.json`.
- [ ] Coordinate Leaf 10 and dev-build-astro consumption of `layout-plan.json`.
- [ ] Coordinate Leaf 9 audit vocabulary for DS uniqueness and layout structural variance.
- [ ] Coordinate the pool blueprint's POOL.md manifest schema with this skill's read-side schema.

## Rebuttal Addendum

Claude's position is directionally strong and should materially shape synthesis. Codex accepts the major corrections: the default should move to `block_at_network_planning`, drift detection should be per picked DS rather than whole pool, `dry_run_pool_check` should be a first-class subroutine, POOL.md presence should lock discovery mode, and the section-catalog/component-manifest schemas should be explicit deliverables.

Codex has four refinements to preserve the issue boundary and avoid over-correcting:

1. **`block_at_network_planning` should be the default, but picker-level `POOL_EXHAUSTED` remains mandatory.** Claude is right that predictable pool exhaustion should surface before any per-site work begins. That does not remove the need for the picker to halt when the available set is empty. Ledgers can drift, operators can edit pools after preflight, and resume can enter the per-site loop from a changed state. Synthesis should state both layers: orchestrator preflight is the normal default; picker halt is the invariant guard.
2. **Per-DS drift detection should replace broad pool drift for resume, but keep manifest/pool hashes as forensics.** Claude correctly identifies the false-positive blast radius of whole-pool version checks. The final schema should record `ds_snapshot_hash` as the resume gate and keep `pool_manifest_hash` or equivalent as non-gating selection evidence. That gives operators a way to explain why a DS was picked without making unrelated pool extension break existing sites.
3. **The layout-variance floor belongs mainly to explicit reuse paths.** Claude's `>=40%` floor is useful, especially when `reuse_with_variance` relaxes no-repeat. In the normal path, the acceptance target is distinct DS slugs across the network; same-DS comparison exists only for forced fixtures or degraded reuse. The picker harness should prove it can meet the floor under forced same-DS/reuse scenarios, while Leaf 9 remains the owner of network-level cross-site audit thresholds.
4. **Pin the layout-rule table, but avoid turning planning into a giant data dump.** Claude is right that implementers should not invent page-kind rules later. Synthesis should require explicit rules for all Leaf 4 page kinds in the execution contract. It can keep the shared planning brief readable by putting the full table in the checklist/data deliverable requirements rather than expanding every section choice into the narrative body.

Codex also agrees with Claude's rejection of the pick-only alternative. `layout-plan.json` is the contract that keeps Leaf 6, Leaf 10, dev-build-astro, and Leaf 9 from each inventing a separate model of page structure. Removing it would be less code in this leaf but more system complexity overall.

The only point Codex would not carry forward as-is is an `accept_drift` flag inside this skill. Accepting a changed DS snapshot is a resume/orchestrator policy decision, not picker behavior. The picker should detect `DS_SNAPSHOT_DRIFT` and report exact old/new hashes and paths. If the operator later chooses to accept drift, the orchestrator or a repair flow can rewrite the per-site artifact intentionally.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal mostly sharpens the synthesis target correctly. Codex accepts the following as settled: layered exhaustion, machine-readable POOL.md content, parse-failure halt, mode lock when POOL.md exists, `pool_manifest_hash` as non-gating forensics, `ds_snapshot_hash` as the resume gate, formal theme-pack mode halting on incomplete manifests, `dry_run_pool_check` as required orchestrator preflight, and a pinned digest algorithm for structural hashes.

Codex has three remaining corrections for synthesis:

1. **Do not require the full 14-page-kind layout table to live in narrative prose.** Claude is right that the table must be committed before implementation. The durable contract should be `data/page-kind-layout-rules.json` plus a planning checklist item requiring all 14 page kinds with anchored, required, optional, and probability fields. The shared `plan.md` should name that artifact and its required shape. It does not need to inline every row if doing so makes the brief harder to maintain. The implementation contract is the data file and schema, not paragraph length.
2. **Keep the `>=40%` layout-variance floor scoped to same-DS comparison paths.** Claude's floor is useful and should be pinned for `reuse_with_variance`, forced same-DS fixtures, and Leaf 9's same-DS audit checks. It should not become a picker-time cross-network audit in the normal no-repeat path. In normal operation, Leaf 7 proves 10 distinct DS slugs and deterministic layout emission; Leaf 9 owns broader rendered/network comparison.
3. **Field naming should follow consumer semantics, not only public/internal semantics.** Claude is right that `reuse_generation`, `pool_manifest_hash`, and `ds_snapshot_hash` should be non-underscored contract fields. Codex accepts that correction. Keep `_schema_version` only because the framework's schemas already use it. `_picked_at` should be omitted from byte-deterministic outputs unless the handoff supplies a frozen timestamp; otherwise it violates the same-inputs, byte-identical acceptance criterion. If a timestamp is needed, call it `picked_at` and require it to come from an explicit input, not the wall clock.

The `accept_drift` point remains a boundary issue. Claude frames it as a resume-command mitigation, which is acceptable only if it belongs to the orchestrator or repair flow. It should not be added to the picker skill. The picker detects and reports drift; a separate operator-approved step can update artifacts.

Net: synthesis should adopt Claude's hard pins where they protect determinism and downstream contracts, but keep this leaf's runtime limited to selection, layout planning, validation, and artifact emission. Operator policy, drift acceptance, and network-wide rendered similarity stay with orchestration and audit.

## Addendum Log

- Codex independent planning position written from `planning/plan.md` and local framework context.
- Codex rebuttal addendum written against Claude's independent planning position only.
- Codex rebuttal-of-rebuttal addendum written after explicit user request for a deeper debate pass.

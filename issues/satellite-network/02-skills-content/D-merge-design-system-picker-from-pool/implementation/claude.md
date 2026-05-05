# Position

Claude's independent implementation position on Leaf 7 — `design-pick-from-pool`. The planning brief gives a tight execution contract; the live risk is execution-time pitfalls that planning did not surface and ordering decisions inside the implementation phase. The `implementation/plan.md` migration captures the contract correctly, but five execution-time concerns deserve sharper pins before either consultant moves.

## Execution-time concerns the planning brief did not surface

1. **Canonical JSON serialization is a hard dependency, not a detail.** Hash-seeded determinism (picker selection, per-page variance hash, network variance hash, `ds_snapshot_hash`, `pool_manifest_hash`) all depend on byte-stable JSON serialization across Node versions, platforms, and locales. Planning pinned `sha256 over canonicalized JSON of [{section_id, variant}]` but did not pin the canonicalizer. Implementation must adopt either RFC 8785 (JCS) or a clearly-spec'd internal canonicalizer (sort keys, no whitespace, UTF-8 encoding, integer-vs-string canonicalization rules). Without this, byte-determinism breaks silently across CI and dev machines, the harness's determinism test passes by accident on the dev box, and audit reproducibility fails in production. Pick the canonicalizer in Phase 3 (the hash-helpers phase) and reuse it in every script that hashes anything.

2. **POOL.md machine-readable block detection rule must be unambiguous.** Planning allows two formats (YAML frontmatter or fenced JSON code block). Implementation must pick exactly one detection rule, not "try both, take the first that parses" (silent precedence is exactly the kind of brittleness planning rejected for the prose-table case). Recommend: prefer YAML frontmatter (matches the existing framework pattern in skill files); reject documents that contain BOTH a frontmatter block AND a fenced JSON manifest block with `POOL_MANIFEST_AMBIGUOUS_FORMAT`. This avoids the silent precedence rule entirely.

3. **Runtime variance-floor enforcement requires prior-site hashes — pin where they come from.** Under `reuse_with_variance`, the picker has to compare this site's per-page hashes against the original same-DS site's per-page hashes. Two sources are reasonable:
   - **(A) Network ledger carries hashes**: orchestrator records `{site_id, chosen_ds_slug, network_structural_variance_hash, per_page_hashes[]}` after each successful picker run; picker reads ledger.
   - **(B) Picker reads the prior site's `layout-plan.json` directly** by walking the network folder and finding the prior same-DS site by ledger lookup.

   Option A keeps the ledger as canonical state (matches the framework's "one source of truth per concern" pattern) and lets the orchestrator record hashes in the same transaction that updates the ledger. Option B keeps the picker decoupled from cross-site filesystem walks but forces the picker to know prior site paths. Recommend Option A and write a Leaf 17 coordination addendum specifying the ledger field shape. The implementation/plan.md captures this choice in Phase 8; pin it explicitly so it cannot drift during execution.

4. **Schema authoring order is dependent, not arbitrary.** The 5 schemas have an implicit dependency graph:
   - `pool-manifest-read.schema.json` is upstream — defines what the picker reads from POOL.md.
   - `section-catalog.schema.json` and `component-manifest.schema.json` are mid — define the section/variant vocabulary.
   - `chosen-ds.schema.json` is downstream — references the pool-manifest hash field shape and the embedded tokens shape.
   - `layout-plan.schema.json` is downstream-most — references `section_id` and `variant` from the catalog/manifest schemas.

   Author in upstream-first order so each schema's references resolve. Authoring `chosen-ds.schema.json` first leads to field shape being declared, then catalog schema being shaped to match — backwards. The implementation/plan.md Phase 2 already orders this correctly; verify execution honors the order.

5. **Shared section catalog content burden is a real ship risk.** Four industries × 14 page-kinds × ≥4 optional sections × ≥3 variants per common section is meaningful authoring work. Risk: floor violations slipping in late, or placeholder content shipping unchecked. Mitigation: write `test/variant-density-floor.test.mjs` BEFORE catalog authoring (Phase 4 ordering in implementation/plan.md captures this); let the test fail until catalogs are real; no green test = no commit. This is the same test-first discipline that catches `THEME_PACK_INCOMPLETE` cases — apply it consistently.

## Execution risks planning understated

1. **meta-create-skill template drift between planning and execution.** If `meta-create-skill` template changes between when planning composed the handoff and when implementation invokes it, the generated skill shell may not match planning's expectations (e.g., subroutine partition vocabulary changes, frontmatter field renames). Mitigation: Phase 1 step 1 of implementation/plan.md is "read meta-create-skill source"; verify the partition mapping it accepts (`targeted/`, `discovery/`) matches what planning's handoff specifies.

2. **Cross-leaf coordination items getting deferred or verbal.** Planning lists 6 cross-leaf flags. Implementation/plan.md Phase 12 turns each into a concrete edit (Leaf 1 schema) or a written addendum (Leaves 4, 9, 17, DS-pool). The risk is that during execution, addendums get verbal-handoffed ("I'll write a Slack message") rather than committed to this phase's `## Addendum Log`. Standing rule: every coordination flag must produce either a file edit visible in `git diff` or a markdown addendum in `implementation/plan.md`'s `## Addendum Log`. No tracker tickets, no Slack threads.

3. **POOL.md format ambiguity with the not-yet-shipped DS-pool blueprint.** The DS-pool blueprint ships AFTER this skill. The picker has to commit to a specific machine-readable block format from documentation alone. If the blueprint later picks a different format, picker has to adapt. Mitigation: pin the format in `pool-manifest-read.schema.json` with explicit `_schema_version`; coordinate with the DS-pool seed author in writing before locking; if no seed-author response within a reasonable window, lock anyway and accept the future-adapter cost.

4. **Test fixture pool maintenance.** The harness needs ≥10-DS pools (no-repeat 10-sites), ≥5-DS pools (exhaustion), theme-pack-incomplete pools, drift fixtures, mode-lock fixtures with orphan filesystem entries. These ARE deliverables. Mitigation: author all fixtures under `test/fixtures/<scenario>/` with a `README.md` per scenario explaining purpose; minimize duplication by parameterizing tests across fixtures where they share input shape.

5. **Bun runtime quirks vs Node compatibility.** Tamdoma uses Bun for `.ts` execution. The picker scripts will be invoked by orchestrator (likely Node-spawned) and Bun. Risk: Bun-specific JSON serialization differs from V8 in edge cases (BigInt, Symbol, ordering). Mitigation: pinning the canonicalizer in Phase 3 also pins out-of-the-box JSON serialization differences. Run `test/digest-algorithm.test.mjs` under both runtimes if both are exercised; for v1 ship under Bun only and document.

# Recommended Direction

1. **Ship the implementation/plan.md ordered execution structure verbatim.** The 14 phases captured in this phase brief are dependency-correct. Do not reorder. Do not skip phases. Phase 1 (skill shell generation) → Phase 2 (schemas) → Phase 3 (hash helpers) → Phase 4 (catalog floor harness then catalogs) → Phase 5 (layout-rules data) → Phase 6 (read-pool + pick-ds) → Phase 7 (read-section-catalog + generate-layout-plan) → Phase 8 (runtime floor) → Phase 9 (subroutines) → Phase 10 (determinism harness) → Phase 11 (operator docs) → Phase 12 (cross-leaf coordination) → Phase 13 (verification) → Phase 14 (end-to-end smoke).

2. **Pin the canonicalizer in Phase 3 with a written choice in Phase 3 step 1.** Either RFC 8785 (JCS) via a small dependency or an internal sorted-keys + no-whitespace + UTF-8 implementation. The choice is recorded in `scripts/canonical-json.mjs` header comment AND in this phase's `## Addendum Log` so Leaf 9 audit can adopt the same canonicalizer.

3. **Pin POOL.md detection rule: YAML frontmatter ONLY in v1.** Reject documents with multiple machine-readable blocks. Documented in `pool-manifest-read.schema.json` and `kit/pool-curation-quickref.md`. If the DS-pool blueprint later prefers fenced JSON, add it as v2 with explicit migration.

4. **Pin runtime variance-floor input source: Option A (network ledger carries hashes).** Phase 8 step 1 of implementation/plan.md captures this. Write the Leaf 17 coordination addendum as a tracked deliverable.

5. **Test-first ordering inside each phase that has a floor.** Variant-density floor (Phase 4): test before catalogs. Layout-rules section coverage (Phase 5): test before content. Theme-pack incompleteness (Phase 7): test before reader implementation. This keeps invariants visible during authoring instead of as a final review pass.

6. **Strict types at picker module boundary; loose types internally.** `pickDS(handoff: HandoffV1): PickerResult` is strictly typed. Internal helpers can be looser (e.g., `unknown` for parsed YAML) as long as the boundary is clean. Match the existing framework convention in sibling skills.

7. **No new framework-wide patterns.** Canonicalizer goes in this skill's `scripts/`, not in `.claude/shared/`, until a second consumer materializes. Test fixtures stay under this skill's `test/fixtures/`. Schema patterns are copied from sibling skills, not invented.

8. **Coordination addendums are file-visible deliverables.** Leaf 1 schema edits show in `git diff`. Leaves 4, 9, 17, and DS-pool addendums are markdown sections in this phase's `## Addendum Log`. No verbal handoffs. No tracker tickets.

9. **Acceptance harness ships every test in planning's checklist J, no exceptions.** Even tests that look redundant on first reading (e.g., `pool-extension-no-halt` after `ds-snapshot-drift`) catch different failure modes; ship them all.

10. **Verification gate is `bun run hooks:typecheck` AND `bun run hooks:verify` AND full harness pass.** All three must be green before implementation is signed off. Partial-green is not acceptance.

# Risks

1. **High: Canonicalizer choice without consensus blocks Phase 3.** If the framework has no existing canonical-JSON helper and there is no team consensus on JCS vs internal, Phase 3 stalls. *Mitigation:* default to internal sorted-keys implementation (small, reviewable, no new dependency); document explicitly in `scripts/canonical-json.mjs` header; if a future leaf prefers JCS, the swap is a single-helper change.

2. **High: Leaf 17 not ready for ledger field additions during this phase.** Runtime variance-floor enforcement (Phase 8) requires prior-site hashes from the ledger. If Leaf 17 has not landed those fields by the time this phase runs Phase 8, runtime enforcement is non-functional. *Mitigation:* graceful degradation — if ledger does not have the fields, picker emits hashes anyway (in `chosen-ds.json` and `layout-plan.json`) and skips re-roll with a `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` warning. Future Leaf 17 update can wire the inputs.

3. **High: meta-create-skill produces a shell that does not match planning.** *Mitigation:* Phase 1 step 4 verifies generated folder shape and Phase 1 step 5 verifies SKILL.md frontmatter. If the generated shell is wrong, halt implementation, fix meta-create-skill or the handoff, regenerate. Do not paper over with manual edits to the generated SKILL.md.

4. **Medium: Test fixture authoring takes longer than picker code.** Fixture pools (mode lock, parse failure, theme-pack incomplete, drift, exhaustion) are content-heavy. *Mitigation:* author fixtures alongside the test that uses them, not in a separate batch at the end. Each Phase 6/7/8 step authors its tests + fixtures together.

5. **Medium: Leaf 4 page-kind enum drifts during this phase.** Implementation/plan.md Phase 5 step 2 snapshots Leaf 4's enum. If Leaf 4 is itself in active development and changes the enum mid-flight, the snapshot drifts. *Mitigation:* check Leaf 4 phase status before snapshotting; if Leaf 4 is unstable, document the snapshot timestamp in the fixture and add a coordination flag.

6. **Medium: Variant-density floor is unmet for some industry × page-kind combinations.** Some page-kinds in some industries genuinely have fewer than 4 sensible optional sections (e.g., `info_or_blog/about` is content-thin). *Mitigation:* the planning brief's Layout Rules Table already meets ≥4 optional sections per page-kind; verify by transcribing exactly. If transcription reveals a planning gap, raise as a planning addendum, do not invent sections during implementation.

7. **Medium: TypeScript strict mode complaints at module boundary.** Strict typing for handoff JSON requires upfront work. *Mitigation:* author the boundary types in `scripts/types.ts` first, before any other script. Reuse across scripts.

8. **Low: `bun run hooks:verify` includes hook source typecheck. If hook source is mid-refactor when this phase runs, verification fails.** *Mitigation:* run typecheck on a clean tree first; if hook source has unrelated failures, coordinate with the hook owner before proceeding.

9. **Low: Canonical JSON helper becomes a bottleneck if it ships with `JSON.stringify` initially.** *Mitigation:* if Phase 3 ships with a placeholder `JSON.stringify` to unblock other phases, gate it behind `// FIXME: replace with canonicalizer before Phase 14` and treat it as a hard pre-completion blocker.

10. **Low: `accept_drift` accidentally re-introduced via a "convenience" CLI flag during Phase 11 quickref authoring.** *Mitigation:* explicit checklist item in Phase 14: `grep -r accept_drift` returns zero results in picker code, scripts, and quickrefs.

# Simpler Alternative

Ship the picker WITHOUT runtime variance-floor enforcement under `reuse_with_variance`. The harness still verifies the catalog can meet the floor under forced fixtures (Phase 7); Leaf 9's network-level audit catches actual production violations.

**Rejected because:**

- Planning's `## Decision` #11 explicitly pinned runtime enforcement: "Runtime enforces under `reuse_with_variance` (retry budget 3, `LAYOUT_VARIANCE_FLOOR_NOT_MET` on exhaustion)."
- Without runtime enforcement, an operator who flips to `reuse_with_variance` to cope with pool exhaustion ships a network with statistically-different-but-perceptually-identical layouts, and Leaf 9 catches it only after the network is published. Catching at network-published-time is too late.
- The runtime check is not expensive — it's a hash comparison against ledger-recorded prior hashes plus a re-roll loop bounded by retry budget 3.
- Stripping a planning-approved decision in implementation crosses the planning/execution boundary and would require re-opening synthesis. The implementation phase is not the place to revisit planning decisions.

A NARROWER acceptable simplification: ship Phase 13 verification before Phase 14 end-to-end smoke is fully green, with a known set of fixture issues triaged. Keeps scope tight without dropping any planning-approved decisions.

A SECOND narrower acceptable simplification: ship the canonicalizer as a placeholder `JSON.stringify` in Phase 3, gated behind a FIXME, and replace with the real canonicalizer before Phase 14. This unblocks Phases 4-12 from the canonicalizer-choice debate at the cost of one extra cleanup pass. Acceptable if the team genuinely cannot decide JCS vs internal in Phase 3; otherwise prefer making the choice once and shipping it once.

# Checklist

1. Read `meta-create-skill` source; verify partition vocabulary.
2. Compose meta-create-skill handoff JSON; both subroutines partitioned correctly (`targeted/regenerate-layout-only`, `discovery/dry-run-pool-check`).
3. Spawn Task subagent; generate skill shell.
4. Verify generated folder shape and SKILL.md frontmatter against planning's spec.
5. Author `schemas/pool-manifest-read.schema.json`.
6. Author `schemas/section-catalog.schema.json`.
7. Author `schemas/component-manifest.schema.json`.
8. Author `schemas/chosen-ds.schema.json`.
9. Author `schemas/layout-plan.schema.json`.
10. Decide canonicalizer (JCS or internal); record in `scripts/canonical-json.mjs` header AND `## Addendum Log`.
11. Author `scripts/canonical-json.mjs`.
12. Author `scripts/hash-helpers.mjs` exporting all five hash helpers.
13. Author `test/digest-algorithm.test.mjs` with golden-file vectors.
14. Author `test/variant-density-floor.test.mjs` BEFORE catalogs.
15. Author `.claude/shared/section-catalogs/hvac/sections.json`.
16. Author `.claude/shared/section-catalogs/plumbing/sections.json`.
17. Author `.claude/shared/section-catalogs/roofing/sections.json`.
18. Author `.claude/shared/section-catalogs/electrical/sections.json`.
19. Transcribe planning's Layout Rules Table to `data/page-kind-layout-rules.json` verbatim.
20. Author `test/layout-rules-vs-leaf4-anatomy.test.mjs`; snapshot Leaf 4 enum into `test/fixtures/leaf4-page-kinds.json`.
21. Author `test/layout-rules-section-coverage.test.mjs`.
22. Author `scripts/read-pool.mjs` with mode lock, YAML-frontmatter-only detection, parse-failure halt.
23. Author `scripts/pick-ds.mjs` with lexicographic candidate sort, per-site invariant, drift detection. No `accept_drift` flag.
24. Author tests: no-repeat-10-sites, per-site-invariant, pool-exhaustion-halt, hand-curated-pool, pool-md-mode-lock, pool-md-parse-failure, ds-snapshot-drift, pool-extension-no-halt.
25. Author `scripts/read-section-catalog.mjs` with formal-mode hard fail on incompleteness.
26. Author `scripts/generate-layout-plan.mjs` with three-axis variance.
27. Author tests: theme-pack-incompleteness, section-catalog-fallback, section-not-available, layout-variance-cross-site (forced same-DS).
28. Pin runtime variance-floor input source as Option A (network ledger); write Leaf 17 coordination addendum.
29. Extend `generate-layout-plan.mjs` with runtime variance-floor enforcement, retry budget 3, `LAYOUT_VARIANCE_FLOOR_NOT_MET` halt.
30. Author tests: pool-exhaustion-reuse, layout-variance-runtime-enforce, layout-variance-retry-exhaust.
31. Author `subroutines/discovery/dry-run-pool-check/` with side-effect-free check.
32. Author `subroutines/targeted/regenerate-layout-only/` with chosen-DS preservation.
33. Author tests: dry-run-pool-check, regenerate-layout-only, pool-exhaustion-preflight.
34. Author `test/determinism.test.mjs`.
35. Fill `kit/quickref.md` body.
36. Fill `kit/pool-curation-quickref.md` body with 12 sample DS folder names per v1 industry.
37. Edit `pbn-network-config.schema.json` to add 5 picker-related fields.
38. Write Leaf 17 ledger coordination addendum into this phase's `## Addendum Log`.
39. Write Leaf 9 audit coordination addendum into this phase's `## Addendum Log`.
40. Write DS-pool blueprint POOL.md format coordination addendum into this phase's `## Addendum Log`.
41. Run `bun run hooks:typecheck`.
42. Run `bun run hooks:verify`.
43. Run full acceptance harness end-to-end.
44. 10-site simulation: 10 distinct slugs.
45. Forced-reuse fixture: ≥40% variance floor met.
46. All halt-condition tests raise correct named errors.
47. `grep -r accept_drift` returns zero results in picker code, scripts, quickrefs.
48. Spot-check generated artifacts validate against `chosen-ds.schema.json` and `layout-plan.schema.json`.

## Rebuttal Addendum

Codex's independent implementation position lands five catches that strengthen the execution contract; I accept-and-amplify them. One Codex framing rests on a misread that I counter-correct without changing substance. Three items Codex did not contest I re-pin as still-relevant.

### Accept-and-amplify

1. **`_picked_at` is a determinism bug in the migrated brief — Codex is right, I missed it.** Wall-clock `Date.now()` inside the picker is incompatible with the `test/determinism.test.mjs` contract that asserts byte-identical reruns. Codex's two-source resolution is exactly right: `_picked_at` comes from `handoff.inputs.picked_at` (orchestrator-supplied), OR is preserved verbatim from an existing valid `chosen-ds.json` on resume; halt at input validation with `PICKED_AT_REQUIRED` if neither. Pin: `_picked_at` is NEVER computed inside the picker. Reflect this in `chosen-ds.schema.json` (the field stays, but its source contract is documented) and add a determinism-test fixture that exercises both paths (supplied + preserved). This is a Critical correction the synthesis must absorb before Phase 3.

2. **Ledger schema edit becomes a deliverable, not just a coordination addendum.** Codex is correct that planning's `## Decision` #11 ("Runtime enforces under `reuse_with_variance`") cannot be honored if the live `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` has no place for `chosen_ds_slug`, per-page hashes, or `network_structural_variance_hash`. My plan.md Phase 8 step 1 weakly downgraded this to "Document in coordination addendum to Leaf 17" — Codex correctly elevates it to a schema edit shipped in this issue. Pin: deliverables list adds `ledger.schema.json` plus `ledger.example.json` edits. The picker reads three optional new fields under `site_ledger`: `chosen_ds_slug`, `network_structural_variance_hash`, and `per_page_structural_variance_hashes` (ordered array of `{page_slug, structural_variance_hash}`). Orchestrator (Leaf 17) writes them on successful picker run; the schema additions ship in this phase regardless of whether Leaf 17 has wired the writes yet.

3. **Remove graceful degradation from runtime variance enforcement — Codex is right, I was wrong.** My Risk 2 mitigation suggested the picker emit hashes and skip re-roll with a `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` warning if ledger fields are absent under `reuse_with_variance`. That contradicts planning's strict no-fallback posture and Decision #11. Concede outright: under `reuse_with_variance`, missing prior same-DS hash data halts with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` (named error, not warning). No warnings, no skipping, no operator escape hatch. The `## Rollout Notes` section in my plan.md must be rewritten to remove the "non-functional but does not break" language.

4. **Pin self-contained harness runner + `skills:scan` in the verification gate.** My plan.md Phase 13 said "Full acceptance harness end-to-end" without naming the entrypoint; `hooks:verify` is a framework-wide hook check, not a skill-local test discovery surface. Codex's pin is exactly right: add `.claude/skills/design-pick-from-pool/test/run-all.mjs` as the skill-local runner. The verification gate becomes four commands instead of two: `bun .claude/skills/design-pick-from-pool/test/run-all.mjs`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run hooks:verify`. Pin in plan.md Phase 13 and Done Means.

5. **Pin config field placement: top-level fields with explicit boundary defaulting.** Codex correctly notes that `pbn-network-config.schema.json` is `additionalProperties: false` and that JSON Schema `default` is documentation, not runtime mutation. Two pins: (a) the 5 picker fields are top-level optional fields (matches planning's "direct config fields" wording), not nested under a new sub-object; (b) the picker normalizes config once at the boundary applying explicit defaults (`pool_exhaustion_strategy: "block_at_network_planning"`, `picker_seed: <network seed or explicit>`, `layout_variance_seed_offset: 0`, `layout_variance_floor_pct: 40`, `layout_variance_retry_budget: 3`), then trusts that normalized object internally. Update `pbn-network-config.example.json` in the same edit.

### Counter-corrections

6. **"Task subagent" framing — not a substantive disagreement.** Codex's position #11 says the implementation agent should "run the skill workflow in the environment it has; the output contract is what matters" — implying my Phase 1 step 3 ("Spawn Task subagent invoking `meta-create-skill`") privileges a Claude-specific mechanism. Counter: Tamdoma's framework convention is Task-agent invocation; my plan's durable artifacts are already (a) the composed handoff JSON (logged in addendum log), (b) the generated folder shape (verified Phase 1 step 4), and (c) the generated SKILL.md frontmatter (verified Phase 1 step 5). Both consultants agree these are the durable contract. Synthesis should phrase Phase 1 step 3 as "Invoke `meta-create-skill` per framework convention" without re-litigating the agent mechanism — the wording change is fine; the substance is unchanged.

7. **`.mjs` consistency is fine, but Codex's rationale is shaky.** Codex argues `.mjs` "avoids creating a new TypeScript build path." That rationale is incorrect: per the project's CLAUDE.md, "Bun runs `.ts` directly with no build step." The actual reason to prefer `.mjs` for picker scripts is that the existing `.claude/skills/*/scripts/*.mjs` convention is what to match, and skill-local runtime scripts are not in the typed-hooks-and-workflow surface CLAUDE.md addresses. Accept the `.mjs` decision; reject the "avoid TypeScript build" reasoning. The choice is "match existing skill convention," not "avoid build."

### Re-pin requests for synthesis

8. **Bun-vs-Node JSON quirks (my Risk 5) is still relevant.** Codex did not contest this risk. The canonicalizer pin (Phase 3) reduces the surface but does not eliminate it: BigInt and Symbol coercion may differ between Bun and V8 even after sorted-keys post-processing. Re-pin: `test/digest-algorithm.test.mjs` runs under Bun (the framework runtime); v1 ships under Bun only; if Leaf 17 later invokes the picker via Node-spawned process instead of Bun, the orchestrator owns the cross-runtime regression test, not this skill.

9. **`accept_drift` and `_reuse_generation` zero-residue scan stays in the gate.** Codex's residue scan list (`accept_drift`, `_reuse_generation`, silent-fallback language, placeholder text) broadens my checklist item 47. Adopt the broader set. Pre-completion `grep -r` checks must return zero results across picker code, scripts, schemas, kit/quickrefs, AND tests for: `accept_drift`, `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback patterns (`fall.?back`, `skip.*warn`, `if.*missing.*continue`).

10. **Test-first ordering inside each Phase — Codex's two-commit packaging is fine but not required.** Codex's `Simpler Alternative` proposes splitting implementation into two execution commits: (1) contract foundation with failing tests, (2) behavior to make tests green. My Recommended Direction #5 already pins test-first ordering inside each floor-bearing phase. The two formulations agree on substance; the two-commit packaging is an optional implementer choice. Synthesis should not mandate two-commit packaging but should note both consultants agree on test-first.

### Standing items not in dispute

- Canonicalizer: internal sorted-keys + no-whitespace + UTF-8 (preferred over JCS dependency); locked in Phase 3 with golden-file test before any other hash is computed.
- POOL.md format: YAML frontmatter only in v1; reject documents with both YAML frontmatter and fenced JSON block with `POOL_MANIFEST_AMBIGUOUS_FORMAT`.
- Schema dependency order: `pool-manifest-read` → `section-catalog` + `component-manifest` → `chosen-ds` → `layout-plan`.
- Test-first variant-density floor (Phase 4): write `test/variant-density-floor.test.mjs` before authoring catalog JSON.
- 14-page-kind layout rules transcribed verbatim from planning's `## Layout Rules Table`.
- No new framework-wide patterns; canonicalizer stays in skill until a second consumer materializes.
- `meta-create-skill` source must be re-read before composing the handoff (Phase 1 step 1) to catch template drift.
- Acceptance harness fixtures (mode lock, parse failure, theme-pack incomplete, drift, exhaustion) ARE deliverables, not afterthoughts; author each fixture alongside the test that uses it.
- DS-pool blueprint POOL.md format coordination via written addendum (not file edit) until the blueprint ships.

### Synthesis-bound action items

For implementation synthesis to fold into `plan.md`:

- Add `_picked_at` deterministic-source pin (orchestrator-supplied via `handoff.inputs.picked_at` OR resume-preserved; halt with `PICKED_AT_REQUIRED` otherwise) to `chosen-ds.schema.json` documentation, the determinism-test fixtures, and Done Means.
- Promote ledger schema edit from coordination addendum to a real deliverable: add `ledger.schema.json` and `ledger.example.json` to `## Deliverables` and to Phase 12 step 2.
- Rewrite `## Rollout Notes` to strip the graceful-degradation language; replace with explicit `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` halt under `reuse_with_variance` when ledger fields are absent.
- Pin `.claude/skills/design-pick-from-pool/test/run-all.mjs` as the skill-local harness entrypoint in Phase 13 and Done Means.
- Add `bun run skills:scan --json` to the verification gate (Phase 13, Done Means, and the regression checklist).
- Pin the 5 picker config fields at the top level of `pbn-network-config.schema.json`; pin explicit boundary defaulting in `scripts/pick-ds.mjs`; add `pbn-network-config.example.json` to the Phase 12 edit.
- Broaden residue-scan checklist item 47 to include `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback language patterns.
- Re-phrase Phase 1 step 3 as "Invoke `meta-create-skill` per framework convention" without privileging the agent mechanism in the visible contract.

No real fork remains. Every Codex catch lands cleanly without a tradeoff against my independent position; my own concessions on `_picked_at`, ledger-schema scope, and graceful-degradation rollout language are unambiguous. Synthesis is straightforward.

## Second-Round Rebuttal Addendum

User explicitly authorized a deeper-debate second round. Codex's rebuttal addendum raises seven points. Five are reaffirmations of items my own first-round rebuttal already absorbed; two surface real new forks I now concede. Net effect: the implementation contract tightens further and no unresolved fork remains.

### Real new forks Codex's rebuttal raises — both conceded

**Fork A: POOL.md format — Codex is right; concede dual-format with exactly-one-block invariant.**

My first-round rebuttal's "standing items not in dispute" list claimed "YAML frontmatter only in v1" was settled. That was wrong. Codex correctly notes that the synthesized planning brief allowed "YAML frontmatter or fenced JSON code block" — narrowing to YAML-only in the implementation phase reopens a planning decision, which crosses the planning/execution boundary. The right invariant is Codex's framing: exactly one machine-readable manifest block, regardless of which form it takes. Pin:

- POOL.md may carry EITHER YAML frontmatter OR a fenced JSON code block, not both.
- `read-pool.mjs` detects both forms, counts them, and:
  - Zero blocks → fall back to hand-curated `tokens.yaml` discovery (per the existing planning decision) or halt `POOL_MANIFEST_MISSING` if the mode lock requires a manifest.
  - Exactly one block → parse and validate against `pool-manifest-read.schema.json`.
  - Two blocks (one of each form) → halt `POOL_MANIFEST_AMBIGUOUS_FORMAT`.
- `kit/pool-curation-quickref.md` recommends YAML frontmatter as the default form (matches existing framework conventions) but does NOT declare fenced JSON unsupported.

Withdraw the YAML-only pin from my first-round "standing items" list. This formulation is more faithful to the synthesized planning brief and avoids re-litigating a settled planning fork during implementation.

**Fork B: TypeScript boundary types — Codex is right; no `scripts/types.ts`, use JSON Schema + JSDoc.**

My independent position Risk 7 mitigation said "author the boundary types in `scripts/types.ts` first, before any other script." Codex correctly objects: the deliverables list ships `.mjs` scripts; the framework typechecks hooks-and-workflow TypeScript surfaces (per project CLAUDE.md), not arbitrary skill-local TS; introducing a new TS compilation path for one skill is framework machinery the issue does not need. The right way to achieve strict boundaries in a `.mjs` skill is:

- JSON Schema validation at every external boundary (handoff input, ledger reads, schema outputs) — already in scope.
- Pure-JS helpers with JSDoc `@param` / `@returns` annotations for IDE hinting.
- No `scripts/types.ts`. No new TS compilation path. No tsconfig additions for this skill.

Concede outright. Withdraw `scripts/types.ts` from Risk 7 mitigation. The boundary contract IS the schema contract; the scripts are pure JS with JSDoc.

### Withdrawn "narrower simplifications" from my independent position

Codex's rebuttal correctly rejected both narrower simplifications I floated under `# Simpler Alternative`. I formally withdraw both:

**Withdrawn 1: Placeholder canonicalizer behind FIXME.**

I offered "ship the canonicalizer as a placeholder `JSON.stringify` in Phase 3, gated behind a FIXME, and replace before Phase 14" as a fallback if team consensus on JCS-vs-internal stalled. Codex correctly rejects this: the canonicalizer is a root dependency, repo conventions prohibit placeholder/TODO completion blockers, and any tests + fixtures generated against placeholder digests would churn when the real canonicalizer lands. Withdraw the option. Phase 3 ships the real canonicalizer (internal sorted-keys + no-whitespace + UTF-8) immediately, with golden vectors locked first. Risk 9 in my independent position becomes "no longer applicable — placeholder option formally withdrawn."

**Withdrawn 2: Phase 13 sign-off before Phase 14 smoke is fully green.**

I offered "ship Phase 13 verification before Phase 14 end-to-end smoke is fully green, with a known set of fixture issues triaged" as a way to keep scope tight. Codex correctly rejects this: planning's acceptance criteria and Done Means both require the 10-site simulation, forced same-DS variance, named halt-condition tests, and artifact schema checks. Phase 14 is a hard completion gate; partial green is not acceptance. Withdraw the option. Phase 14 must be fully green before the issue advances to `C-ready`.

### Reaffirmations — Codex restates items my first-round rebuttal already accepted

These are NOT new forks. My owned first-round `## Rebuttal Addendum` already absorbed them; Codex's rebuttal addendum independently arrives at the same conclusions, which is convergence rather than disagreement:

- **Graceful degradation removed** — my first-round accept-and-amplify #3 already conceded outright. Under `reuse_with_variance`, missing prior same-DS hash data halts with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`. No warning path. Codex's "First" objection was already in the bag.
- **Test runner pinned** — my first-round accept-and-amplify #4 already adopted Codex's pin of `.claude/skills/design-pick-from-pool/test/run-all.mjs` + `bun run skills:scan --json`. Codex's "Fifth" objection was already in the bag.
- **`_picked_at` deterministic source** — my first-round accept-and-amplify #1 already conceded the orchestrator-supplied-or-resume-preserved contract.
- **Ledger schema as deliverable** — my first-round accept-and-amplify #2 already promoted this from coordination addendum to a real deliverable in the issue.
- **meta-create-skill mechanism as output contract** — my first-round counter-correction #6 already framed the durable artifacts (handoff JSON + generated folder shape + SKILL.md frontmatter verification) as the contract; the agent mechanism is framework convention, not a Claude-specific dependency.

### Final synthesis ground

After this second round, the consolidated synthesis-bound action items become:

1. `_picked_at` deterministic-source pin (orchestrator-supplied or resume-preserved; halt `PICKED_AT_REQUIRED` otherwise).
2. Ledger schema edit promoted to deliverable: `ledger.schema.json` + `ledger.example.json` ship in this issue.
3. Strip graceful-degradation rollout note; halt with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING` under `reuse_with_variance` when prior hashes absent.
4. Skill-local harness runner `.claude/skills/design-pick-from-pool/test/run-all.mjs` + `bun run skills:scan --json` in the verification gate.
5. Top-level placement of 5 picker config fields in `pbn-network-config.schema.json` with explicit boundary defaulting in `pick-ds.mjs`; update `pbn-network-config.example.json` in the same edit.
6. **POOL.md supports both YAML frontmatter AND fenced JSON; reader enforces exactly-one-block invariant; halt `POOL_MANIFEST_AMBIGUOUS_FORMAT` if both present.** *(new from second round — Fork A concede; planning's dual-format decision preserved.)*
7. **No `scripts/types.ts`; boundary contract = JSON Schema validation at the boundary + JSDoc annotations on pure-JS helpers.** *(new from second round — Fork B concede; no new TS compilation path.)*
8. **Withdraw both "narrower simplifications" from my independent position: Phase 3 ships real canonicalizer immediately (no placeholder); Phase 14 is hard sign-off gate (no partial green).** *(new from second round — formal withdrawals.)*
9. Broaden residue-scan checklist item 47 to include `_reuse_generation`, `_pool_snapshot_version`, and silent-fallback language patterns alongside `accept_drift`.
10. Re-phrase Phase 1 step 3 as "Invoke `meta-create-skill` per framework convention" without privileging the agent mechanism in the visible contract.

No real fork remains after this second round. Synthesis can proceed to one coherent execution brief without escalating any fork to user choice.

## Addendum Log

- Claude independent implementation position written from `implementation/plan.md` (just-migrated) plus `planning/plan.md` (synthesized and approved on 2026-05-05) as inherited decision context. `implementation/codex.md` was not read.
- Claude rebuttal addendum (2026-05-05) targets only Codex's independent implementation position. Codex's own `## Rebuttal Addendum` section was not read. Five accept-and-amplify items (`_picked_at` determinism, ledger-schema-as-deliverable, no-graceful-degradation, harness-runner-pin, config-placement-pin), two counter-corrections (Task-agent framing, `.mjs` rationale), and three re-pin requests (Bun-vs-Node, residue-scan breadth, test-first packaging).
- Claude second-round rebuttal addendum (2026-05-05) written under explicit user authorization for deeper-debate. Codex's `## Rebuttal Addendum` (now substantive) was read. Two real new forks conceded (POOL.md dual-format with exactly-one-block invariant; no `scripts/types.ts`, JSON Schema + JSDoc instead). Two "narrower simplifications" formally withdrawn from my independent position (placeholder canonicalizer behind FIXME; Phase 13 sign-off before Phase 14 fully green). Five Codex points are reaffirmations of first-round-accepted items. No remaining unresolved fork.

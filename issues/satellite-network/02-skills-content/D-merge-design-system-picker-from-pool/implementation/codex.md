# Position

The implementation brief is directionally ready, but I would not execute it as-is without tightening a few contract edges first. The planning synthesis made the right product decisions: new `design-pick-from-pool` skill, mode-locked pool discovery, no-repeat selection, deterministic layout planning, shared section catalogs, and strict drift/exhaustion behavior. The execution plan translates most of that well.

The weak spots are not conceptual. They are places where the implementation could pass its own prose while still failing the framework contract:

1. `_picked_at` conflicts with byte determinism unless it comes from a deterministic input or is preserved from an existing artifact. A wall-clock timestamp would make the required "same inputs produce byte-identical outputs" test impossible.
2. Runtime layout-variance enforcement depends on prior same-DS hashes, but the live `ledger.schema.json` has no place for `chosen_ds_slug`, per-page hashes, or `network_structural_variance_hash`. A coordination note alone is weaker than the runtime feature the plan requires.
3. The plan says to edit `pbn-network-config.schema.json`, but the live schema is `additionalProperties: false` and has nested domain sections. The execution synthesis should pin exact placement and defaulting behavior so the implementer does not invent a config shape mid-code.
4. The harness has no existing skill-local test runner convention in this repo. The plan must name the exact command for the acceptance harness instead of relying on `hooks:verify` to discover new skill tests.
5. The meta-create-skill step is correct, but the implementation plan should make the durable artifact the handoff JSON and generated folder shape, not a Claude-specific "Task subagent" mechanism. The implementation agent can run the skill workflow in the environment it has; the output contract is what matters.

My position: keep the planned build, but make implementation synthesis promote these into explicit execution requirements before coding starts.

# Recommended Direction

1. **Keep the ordered shape: schemas and hashing before behavior.** Start with schemas, canonical JSON, hash helpers, and golden vectors. Nothing else should compute `pool_manifest_hash`, `ds_snapshot_hash`, `structural_variance_hash`, or `network_structural_variance_hash` until the canonicalizer test is locked.

2. **Use a local deterministic JSON canonicalizer, not a new dependency, unless implementation proves an existing framework helper already exists.** The repo already depends on `js-yaml`, so POOL.md frontmatter parsing can reuse that. For canonical JSON, add the smallest skill-local serializer for JSON-safe objects: sorted object keys, array order preserved, no whitespace, UTF-8 bytes, rejection of non-JSON values. Lock with golden tests.

3. **Resolve `_picked_at` deterministically.** Keep the schema field because planning pinned it, but do not write wall-clock time inside the picker. The implementation should either:
   - require `handoff.inputs.picked_at` / orchestrator-supplied run timestamp and echo it exactly, or
   - preserve `_picked_at` from an existing valid `chosen-ds.json` on resume.

   If neither exists, the skill should halt at input validation instead of inventing time. This is the only way to keep both `_picked_at` and byte-identical reruns.

4. **Make ledger-backed variance enforcement a real schema change, not only an addendum.** Since runtime `reuse_with_variance` compares against prior same-DS site hashes, this issue should update `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` and the example ledger, or the implementation synthesis should mark Phase 8 blocked until that lands. I prefer updating the ledger schema in this issue because the picker and orchestrator contract is already in scope. Add optional per-site fields under `site_ledger`:
   - `chosen_ds_slug`
   - `network_structural_variance_hash`
   - `per_page_structural_variance_hashes` as an ordered array of `{page_slug, structural_variance_hash}`

   Then have `generate-layout-plan.mjs` read those fields from prior same-DS sites. Do not scan sibling site folders as a hidden alternate source.

5. **Pin config field placement before coding.** Add the five picker fields to the live `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` in one explicit location. The lowest-friction implementation is top-level optional fields, because planning named them as direct config fields. If synthesis prefers a nested object, it must rename the plan's references accordingly before implementation starts.

6. **Treat schema `default` as documentation, not runtime mutation.** JSON Schema defaults do not populate values by themselves. The picker should parse external config once at the boundary and then use one normalized config object with explicit defaults for:
   - `pool_exhaustion_strategy: "block_at_network_planning"`
   - `picker_seed: <network seed or explicit picker seed>`
   - `layout_variance_seed_offset: 0`
   - `layout_variance_floor_pct: 40`
   - `layout_variance_retry_budget: 3`

   Inside picker logic, trust that normalized object.

7. **Remove graceful degradation from runtime variance enforcement.** The rollout note saying Leaf 17 can be unready and enforcement "skips re-roll and emits a warning" contradicts planning's strict runtime enforcement and the no-fallback posture. Under `reuse_with_variance`, missing prior same-DS hash data means the picker cannot prove the contract. It should halt with a named variance-precondition error or an expanded `LAYOUT_VARIANCE_FLOOR_NOT_MET` payload, not continue.

8. **Define a self-contained harness command.** Add a skill-local runner such as `.claude/skills/design-pick-from-pool/test/run-all.mjs`, then make final verification include:
   - `bun .claude/skills/design-pick-from-pool/test/run-all.mjs`
   - `bun run skills:scan --json`
   - `bun run hooks:typecheck`
   - `bun run hooks:verify`

   `hooks:verify` is framework-wide; the new acceptance harness needs its own explicit entrypoint.

9. **Use `.mjs` consistently for picker scripts and tests.** The deliverable list uses `.mjs`, and this avoids creating a new TypeScript build path for skill-local runtime code. Type coverage still comes from schema validation, pure helpers, deterministic fixtures, and the existing framework hook typecheck.

10. **Generate the shell, then direct-author only the promised enrichments.** Compose the `meta-create-skill` handoff as a checked or logged artifact, run `meta-create-skill`, verify generated shape, then edit only the picker-specific scripts, schemas, data, catalogs, subroutines, quickrefs, and tests.

# Risks

1. **Critical: `_picked_at` can make determinism fail.** If implementation writes current time, `test/determinism.test.mjs` cannot pass honestly. Smallest fix: make timestamp an input or preserved resume field.

2. **Critical: variance enforcement can become a warning path.** The plan's rollout note currently permits skipping runtime variance enforcement when ledger fields are absent. That violates the planning acceptance criteria. Smallest fix: implement ledger fields or block/halt when they are absent under `reuse_with_variance`.

3. **High: ledger schema drift.** The current ledger schema has no DS-pick fields. If the picker reads fields that are not schema-backed, Leaf 17 can write ledgers that validation rejects or omit fields the picker requires. Smallest fix: edit `ledger.schema.json` and `ledger.example.json` with the picker-owned read contract.

4. **High: config placement ambiguity.** The config schema is strict. Adding fields in an improvised nesting location will break downstream readers. Smallest fix: synthesis pins exact property location and the implementation updates the example config too.

5. **High: canonicalization mismatch with Leaf 9.** If Leaf 9 recomputes hashes using a different encoding, audits will disagree with picker output. Smallest fix: one golden digest fixture committed in picker tests and referenced in the Leaf 9 coordination addendum.

6. **Medium: shared section catalog content volume.** The four catalogs are enough content to invite placeholders. Smallest fix: write `variant-density-floor.test.mjs` before authoring catalog JSON and keep fixtures honest.

7. **Medium: POOL.md parser ambiguity.** Supporting both YAML frontmatter and fenced JSON is fine only if the parser rejects files containing both. Smallest fix: parse exactly one machine-readable block and halt on ambiguity.

8. **Medium: meta-create-skill output drift.** The generator may emit a slightly different shell than the implementation plan expects. Smallest fix: verify the generated frontmatter and folder shape immediately, then adapt enrichment paths to the generated shell without changing the planning contract.

9. **Low: field-name residue.** Older debate used underscored names such as `_reuse_generation`; implementation must use `reuse_generation`. Smallest fix: add a residue scan for `_reuse_generation`, `_pool_snapshot_version`, and `accept_drift`.

# Simpler Alternative

The simpler safe alternative is to split the work into two execution commits inside one implementation:

1. Contract foundation: generate skill shell, schemas, canonical JSON/hash helpers, config/ledger schema additions, layout-rules JSON, and the harness runner with failing tests.
2. Behavior and content: pool reader, picker, section-catalog reader, layout generator, shared catalogs, subroutines, quickrefs, fixtures, and final green harness.

I would not remove the layout plan, shared catalogs, runtime reuse enforcement, or dry-run preflight from v1. Those are the parts downstream leaves need. The only simplification I recommend is sequencing: make the contract layer fail loudly first, then fill behavior until it passes.

# Checklist

- [ ] Confirm implementation root is `I-draft-design-system-picker-from-pool` in both active worktree and main checkout.
- [ ] Read `meta-create-skill` current contract before composing the handoff.
- [ ] Create or log the `meta-create-skill` handoff JSON with the planning-approved name, description, process steps, validation checks, and two subroutines.
- [ ] Generate the skill shell and verify generated frontmatter and folder shape before enrichment.
- [ ] Add schemas in dependency order: `pool-manifest-read`, `section-catalog`, `component-manifest`, `chosen-ds`, `layout-plan`.
- [ ] Pin `_picked_at` behavior to deterministic input or resume preservation; do not use wall-clock time.
- [ ] Add canonical JSON and hash helpers with golden digest vectors before picker behavior.
- [ ] Add a skill-local acceptance runner and make every test callable by one Bun command.
- [ ] Add layout-rules data for all 14 Leaf 4 page-kinds and verify exact coverage.
- [ ] Add shared section catalogs only after the variant-density test exists.
- [ ] Implement POOL.md parsing with mode lock, parse failure halt, unknown version halt, and ambiguous-format halt.
- [ ] Implement hand-curated mode from `tokens.yaml` folders only when POOL.md is absent.
- [ ] Implement picker selection from lexicographically sorted available slugs.
- [ ] Keep the picker read-only against the network ledger.
- [ ] Implement `DS_SNAPSHOT_DRIFT` on changed picked DS tokens and keep `pool_manifest_hash` non-gating.
- [ ] Implement section-catalog discovery: theme-pack first, incomplete theme-pack halts, shared fallback only when no theme-pack exists.
- [ ] Implement layout-plan generation from page anatomy, layout rules, catalog variants, persona, seed, offset, and `reuse_generation`.
- [ ] Edit `pbn-network-config.schema.json` and its example with the five picker config fields in one pinned location.
- [ ] Edit `ledger.schema.json` and its example with DS-pick/hash fields needed for runtime variance enforcement, or mark implementation blocked before coding Phase 8.
- [ ] Under `reuse_with_variance`, halt rather than warn if prior same-DS hash data is missing.
- [ ] Implement `dry-run-pool-check` as side-effect-free and fixture-test it.
- [ ] Implement `regenerate-layout-only` without changing `chosen-ds.json`.
- [ ] Fill both quickrefs with operator-useful content and no placeholders.
- [ ] Add residue scans for `accept_drift`, `_reuse_generation`, silent fallback language, and placeholder text.
- [ ] Run `bun .claude/skills/design-pick-from-pool/test/run-all.mjs`.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Verify 10-site simulation, forced same-DS variance, hand-curated mode, POOL.md mode lock, theme-pack incompleteness, DS drift, pool extension, and byte determinism all pass.

## Rebuttal Addendum

Claude's independent implementation position is mostly aligned with mine and with the phase brief. I agree with the core thrust:

1. Canonical JSON is foundational and must be locked before any hash-dependent behavior.
2. POOL.md machine-readable block parsing must be unambiguous.
3. Runtime variance enforcement should use ledger-carried prior hashes, not sibling-site filesystem scanning.
4. Schema authoring order matters and should stay upstream-first.
5. The shared section catalog floor needs a test-first implementation path.
6. Cross-leaf coordination must land as visible files or phase addendums, not verbal handoffs.

The disagreements are narrower, but they matter because they affect whether implementation can honestly satisfy planning's acceptance criteria.

**First: do not degrade runtime variance enforcement to a warning.** Claude names missing Leaf 17 ledger fields as a high risk, then proposes graceful degradation: emit hashes, skip re-roll, and warn with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`. That conflicts with the synthesized planning brief and with the implementation brief's own no-fallback posture. Under `reuse_with_variance`, the picker is explicitly responsible for proving the same-DS layout met the variance floor before it writes the result. If prior same-DS hashes are unavailable, the runtime contract is not satisfiable. The smallest safe synthesis is one of two choices:

1. Add the needed ledger schema fields in this implementation phase and test them.
2. Mark Phase 8 blocked until the ledger contract lands.

Continuing with a warning is the one path I would reject. It creates success-shaped output where the picker could not enforce the guarantee.

**Second: supporting both YAML frontmatter and fenced JSON is acceptable if ambiguity halts.** Claude recommends YAML-frontmatter-only for v1. I agree YAML frontmatter is the best default and fits framework conventions, but planning already allowed "YAML frontmatter or fenced JSON code block." Implementation does not need to narrow that unless synthesis chooses to reopen the POOL.md contract. The important invariant is not "YAML only"; it is "exactly one machine-readable manifest block." If neither block exists, halt. If both exist, halt with `POOL_MANIFEST_AMBIGUOUS_FORMAT`. If exactly one exists, parse and validate it. That keeps planning's compatibility while avoiding silent precedence.

**Third: no placeholder canonicalizer.** Claude's second narrower simplification says shipping Phase 3 with `JSON.stringify` behind a FIXME can unblock later phases. I reject that for this implementation plan. The canonicalizer is a root dependency, and the repository instructions prohibit placeholder/TODO residue as completion blockers. More importantly, later tests and fixtures would be generated against the wrong digest behavior, then churn when the real canonicalizer lands. The cheaper path is to write the internal sorted-key canonicalizer immediately and lock it with golden vectors.

**Fourth: do not sign off before Phase 14 smoke is green.** Claude's other narrower simplification allows Phase 13 verification before Phase 14 end-to-end smoke is fully green, with fixture issues triaged. That can be a local work-in-progress checkpoint, but it cannot be an accepted implementation outcome. The implementation brief's Done Means and planning acceptance criteria both require the 10-site simulation, forced same-DS variance, named halt-condition tests, and artifact schema checks. Synthesis should preserve Phase 14 as a hard completion gate.

**Fifth: keep the test runner explicit.** Claude says "full acceptance harness pass" but does not name the command. Since the repo does not expose a current skill-local test convention for this new skill, implementation synthesis should require a runnable entrypoint such as `.claude/skills/design-pick-from-pool/test/run-all.mjs`. Then verification can be concrete: run the harness command plus `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run hooks:verify`.

**Sixth: be careful with TypeScript scope.** Claude proposes `scripts/types.ts` and strict boundary types. The implementation deliverables are `.mjs` scripts, and the existing framework verification typechecks hook TypeScript, not arbitrary skill-local JS. I agree with strict validated boundaries, but I would implement that through JSON Schemas and pure JS helpers unless synthesis explicitly changes the script format. Adding a new TS compilation path for this skill would be extra framework machinery.

**Seventh: the meta-create-skill mechanism should be recorded as an output contract, not a consultant-runtime dependency.** Claude repeats "spawn Task subagent" from the migrated implementation plan. For actual implementation, the important thing is to generate the shell through `meta-create-skill`, preserve the generated shape, and direct-author only the planned enrichments. The synthesis should not depend on a Claude-specific Task mechanism; it should specify the handoff artifact, invocation expectation, and generated folder verification.

My merged recommendation for synthesis:

- Keep Claude's dependency ordering, test-first catalog floor, Option A ledger source, and cross-leaf file-visible coordination.
- Adopt Codex's stricter execution gates for `_picked_at`, ledger-schema-backed variance enforcement, harness entrypoint, and no-placeholder canonicalizer.
- Keep POOL.md dual-format support only if the parser enforces exactly-one-block semantics.
- Remove the rollout note that says variance enforcement can skip re-roll and warn.
- Require green Phase 14 smoke before the issue can become execution-ready.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal lands the important corrections. I accept the concessions on `_picked_at`, ledger-schema scope, no graceful degradation, harness entrypoint, top-level config fields, and explicit boundary defaulting. Those should become synthesis requirements without further debate.

Three narrow points still need clean synthesis wording:

1. **POOL.md v1 format should not silently rewrite planning.** Claude re-pins "YAML frontmatter only in v1." I still prefer the planning-compatible contract: support YAML frontmatter or fenced JSON, but require exactly one machine-readable block and halt with `POOL_MANIFEST_AMBIGUOUS_FORMAT` if both exist. That preserves the synthesized planning brief and does not add ambiguity. If synthesis chooses YAML-only anyway, it must consciously update `planning/plan.md` inheritance, `pool-manifest-read.schema.json`, `pool-curation-quickref.md`, and the POOL.md fixtures so the implementation plan is not carrying a hidden planning change.

2. **Ledger schema edits are hard deliverables, but Leaf 17 behavior stays out of scope.** Claude now agrees `ledger.schema.json` and `ledger.example.json` should ship here. The synthesis should phrase this carefully: this issue adds the readable/writeable schema fields and tests the picker against them; Leaf 17 still owns orchestrator ledger writes and preflight integration. Under `reuse_with_variance`, if the prior same-DS ledger fields are absent, the picker halts with `LAYOUT_VARIANCE_PRECONDITIONS_MISSING`. That is a picker enforcement requirement, not a Leaf 17 implementation.

3. **The canonicalizer should be internal and final before downstream fixtures.** Claude now says internal sorted-keys is preferred; that should be the synthesis decision, not a "JCS or internal" implementation-time fork. The implementation plan should remove the placeholder `JSON.stringify` escape hatch entirely. Golden vectors come first, then every later hash fixture is built against the real helper.

On Claude's counter-corrections:

- **Task-agent wording**: agreed. Say "Invoke `meta-create-skill` per framework convention using the composed handoff" and verify the generated artifacts. That keeps the contract portable across Codex/Claude execution surfaces.
- **`.mjs` rationale**: accepted. The reason is local skill-script convention, not TypeScript build avoidance. Keep `.mjs` unless synthesis explicitly decides to add a typed skill-runtime path, which I do not recommend.
- **Bun-vs-Node risk**: keep it as a residual risk, but not as extra scope. v1 runs and verifies under Bun. Cross-runtime compatibility becomes an orchestrator concern if a later leaf invokes picker scripts through Node.
- **Residue scan**: adopt the broader scan list, but implement it as a concrete harness test rather than a human grep note where possible.
- **Two-commit packaging**: optional. The execution contract is test-first ordering, not commit granularity.

No user decision is needed. The synthesis path is straightforward: remove fallback language, make `_picked_at` deterministic, promote ledger/config/example edits to deliverables, pin the harness runner, lock the internal canonicalizer before behavior, and choose one explicit POOL.md v1 parsing contract.

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, sibling `planning/plan.md`, and live repo context.
- Codex rebuttal addendum written against Claude's independent implementation position.
- Codex rebuttal-of-rebuttal addendum written after explicit user request for a deeper implementation debate pass.

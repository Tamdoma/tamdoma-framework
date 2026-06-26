# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `01-handoff-binding`
Issue root: `issues/open/schema-handoff-and-scope/01-handoff-binding/02p-unconsumed-deliverable-gate/`

## User Intent Snapshot

Add a validation gate that fails when a planning artifact advertised as development-feeding is not referenced by any consumer input in the active blueprint.

- **Requested change:** Introduce a machine-readable producer→consumer binding declaration and a validation gate that asserts every planning deliverable marked development-feeding has a matching typed consumer input key in the blueprint handoff.
- **Outcome sought:** The class of bug behind this whole series — a produced planning artifact silently never consumed — becomes impossible to leave invisible. The gate catches the next dropped deliverable automatically.
- **Why this matters now:** Today the advertisement is prose only (`test-audit-technical-seo/SKILL.md:6` "Planning artifacts feed directly to development skills"). Nothing enforces it; the `schema-recommendations` drop passed every gate silently.
- **Constraints and exclusions:** Detection only — the gate does not auto-wire bindings or mutate skills. Framework-only (operator-locked).
- **Decision trigger:** The gate must prove it *fires* on the unbound `schema-recommendations` case (captured as a fixture) and *passes* once a binding exists. The "passes against the live repo once leaf 01 lands" proof is deferred to the integration leaf `05s` so this leaf stays acceptance-independent of leaf 01.

## Observed Symptom

A produced planning artifact with no consumer reference passes every gate silently.

Concrete evidence:
- `schema-recommendations.md` is produced in blueprint Phase 2c of all three website blueprints, yet no consumer input key carries it (`dev-build-astro/SKILL.md` has no schema input; blueprint references it only as prose, `local-business-website.md:1094`).
- The existing validation hooks (`.claude/hooks/validation/`) include `validate-skill-deps.ts`, `validate-handoff-schema.ts`, and `validate-skill-invocation.ts`, but none asserts that an advertised development-feeding deliverable has a downstream consumer.

## Expected Behavior

The gate detects an advertised development-feeding artifact with no downstream consumer and surfaces it as a contract violation.

Full observable end state:
- A machine-readable declaration exists by which a producer skill marks a deliverable as development-feeding (today only prose).
- A validation gate enumerates those declared development-feeding deliverables and asserts each is referenced by some typed consumer input key on both the consumer skill manifest and the active blueprint's handoff chain.
- On a blueprint where a declared development-feeding deliverable has no consumer input key, the gate raises a structured contract violation naming the deliverable and the missing consumer.
- On a correctly bound blueprint, the gate passes.

## Scope Of The Leaf

A new validation/gate surface in the framework's validation layer, plus the small producer-side declaration the gate reads.

Named-surface inventory:
- `.claude/hooks/types/contracts.ts` — extend `ProducesEntry` (`:29-34`) with the typed producer→consumer binding field the gate reads.
- `.claude/skills/test-audit-technical-seo/SKILL.md` — add the producer's **first** `produces:` block (today it exposes its deliverables only through `kit:` at `:104`), declaring the two development-feeding deliverables and their consumer bindings.
- `.claude/hooks/validation/` — a new cross-file binding validator module that performs the assertion. Follow the existing hook authoring pattern (TypeScript under `.claude/hooks/`, run by Bun, type-checked via `bun run hooks:typecheck`).
- `.claude/hooks/tests/` — fixtures for the gate (synthetic *unbound*, *bound*, and *prose-only* blueprints) plus the test that drives them, mirroring the established fixture-runner precedent (`reference-index.md:45-48`).
- `.claude/docs/validation.md` — register/document the new gate alongside the existing validators (`:33-42`).

## Non-Goals

- No auto-wiring of bindings and no skill mutation — detection only.
- No edit to the actual `dev-build-astro` input or blueprint edges — that is leaf `01p-consumer-input-binding`.
- The gate does not validate schema *content* conformance — that is leaf `04s-multi-scope-conformance`.
- No blocking live-repo scan wired into `framework:verify` in this leaf — the live FIRE/PASS proof belongs to integration leaf `05s`.
- Framework-only; no real website rebuild.

## Deliverables

- A machine-readable producer→consumer binding declaration carried on the existing `produces[]` contract surface (binding-presence is the development-feeding marker — no separate boolean flag).
- A pure, data-driven cross-file validation module asserting every declared binding two ways: the named input key exists on the consumer skill manifest **and** is carried as a typed handoff key by each blueprint routing that consumer.
- Synthetic fixtures proving the gate fires on an unbound case, fires on a prose-only case, and passes on a bound case, wired into the existing self-test chain.
- An exported live-scan entry point for integration leaf `05s` to wire (not registered as blocking here).
- Documentation of the gate in `.claude/docs/validation.md`.

## Inputs Reviewed

- Parent seed `issues/open/fix-upgrade-schema.md`.
- Sibling leaf `01p-consumer-input-binding` planning brief (lands the typed `schema_recommendations_path` edge this gate asserts).
- Both consultant positions plus both rebuttal addendums and the operator-requested second-pass rounds (`planning/claude.md`, `planning/codex.md`).
- Operator-locked decisions: gate retained and backed by a machine-readable binding; gate anchor = consumer input + producer deliverable map; framework-only; the "passes once live-bound" proof is deferred to the integration leaf so this leaf is acceptance-independent of leaf 01.
- Grounded live surfaces under Grounding Anchors.

## Findings

- The advertisement is prose only today (`test-audit-technical-seo/SKILL.md:6`); there is no machine-readable signal a gate could read, so this leaf must introduce the smallest such signal.
- The obvious candidate registry is the wrong home: `skill-dependencies.yaml` is **generated** and silently drops hand-written fields on the next `bun run generate:deps`, preserving only a fixed manual-field whitelist (`generate-skill-deps.ts:75-85`). The producer signal must live on a *source* surface the skill registry reads.
- The host primitive for "what a producer emits" is `produces[]`, typed as `ProducesEntry` (`contracts.ts:29-34`) and surfaced in-memory via `getSkillContract().produces` (`skill-registry.ts:152`). It is the correct home for the binding — no parallel registry is needed. The producer declares **no `produces:` block today** (only `kit:`, `test-audit-technical-seo/SKILL.md:104`), so this leaf adds the first one.
- The typed surface the gate must match is the blueprint phase `inputs:` mapping copied into `handoff.inputs` (`input-manifest.md:16`), plus the consumer skill's own input manifest — two distinct typed surfaces. A name-grep against blueprint prose would FALSE-PASS today (`local-business-website.md:1094` mentions the deliverable in prose).
- The gate is a cross-file framework invariant — producer `produces[]` × each routing blueprint's typed inputs × the consumer manifest — not a single-file-write validation. The host shape for exactly that is the standalone fixture-runner wired into `framework:verify` (the `verify-section-traceability-fixtures.ts` precedent, `reference-index.md:45-48`), not a per-write `validate-*.ts` trigger.
- The `meta-mapping` positive control has a real, grounded consumer: the already-wired typed input `meta_mapping_path` on `dev-build-astro` (`dev-build-astro/SKILL.md:49`, consumed in `phases/content-extraction` at `:213`) — the reference edge the seed protects from regression (`fix-upgrade-schema.md:159`). No consumer needs to be invented.

## Judge Synthesis

Both consultants ran independent grounding passes and converged on the same spine before any rebuttal: approve the gate; carry the producer signal on `produces[]`/`ProducesEntry`; do **not** overload `validate-skill-deps.ts`; blocking semantics; match a typed key, never prose; fixtures-only in this leaf with the live proof deferred to `05s`; document in `validation.md`. The rebuttal round and the operator-requested second-pass round resolved the three refinements that remained, with each side conceding to the other on evidence:

- **Marker shape.** Claude initially proposed a separate `feeds_development?: boolean` plus scalar `consumer_input`/`consumer_skill`; Codex proposed a per-deliverable consumer-binding list. Both converged on a `consumers` array of `{skill, input}` on `ProducesEntry`, where the *presence* of a binding entry is the development-feeding marker. This makes the illegal state "marked development-feeding but no consumer named" unrepresentable (global rule: make illegal states unrepresentable) and gives multi-consumer headroom for free at no extra cost over the 1:1 known bindings.
- **One check or two.** Codex argued the validator must prove two things; Claude initially checked only the blueprint key. Grounding both against `input-manifest.md:16,10` confirmed the consumer skill manifest and the blueprint `handoff.inputs` surface are two distinct typed surfaces guarding two different drop directions: the **blueprint-key** check catches the current `schema-recommendations` drop (live blueprint carries no typed key, only prose); the **consumer-manifest** check catches the inverse **dead-key** drop (a blueprint hands over a key the consumer never declares). Merged: keep both, described as guarding different directions.
- **Execution model and naming.** Both agree the module's home is `.claude/hooks/validation/`. Claude pinned the *trigger* model (a cross-file fixture-runner, not a per-write hook, because there is no single triggering write); Codex pinned the *naming* (a producer-deliverable binding validator *within* the validation layer, with staged registration — fixture-enforced now, live-enforced at `05s`). These are compatible and both adopted.

The two open questions the brief carried are now resolved by this convergence, not by a user call:
- **Producer-declaration placement** → extend `ProducesEntry` with a `consumers` array and add the first `produces:` block to the producer skill. Absence-of-primitive reason is explicit: no development-feeding marker exists anywhere today, and `produces[]` is the existing producer-deliverable contract surface.
- **Blocking vs advisory** → **blocking** on fixtures in this leaf; live enforcement (also blocking) added at `05s`. No advisory/warn live scan in leaf 02, because a standing warning in `framework:verify` would read as an unexplained regression at every leaf boundary between 02 and 05s, and the seed already routes the live proof to `05s`.

Weighed through the six planning lenses: **QA** — three fixtures (fire/pass/prose-only) close the false-pass hole and the positive control; **Systems** — reuses `produces[]`, the registry parse path, and the fixture-runner precedent, adding no parallel framework; **Security** — no new external input surface; the gate reads in-repo contracts only; **Scale** — data-driven enumeration over all `produces[]` entries scales to the next deliverable with no code change; **Intent** — the gate enforces the exact prose-only promise that failed silently, and the enumeration (not a hardcoded `schema-recommendations` check) delivers the systemic intent; **DRY** — one module, one type extension, one self-test entry, no generated-registry edit and no new top-level package.json script.

## Decision

Build the gate as a **data-driven, fixture-proven, cross-file binding validator** in the validation layer, with the producer signal carried on the existing `produces[]` contract. Concretely:

1. **Producer signal.** Extend `ProducesEntry` (`contracts.ts:29`) with an optional `consumers` array, each entry `{skill: string, input: string}`. Presence of a `consumers` entry is the development-feeding marker; there is no separate boolean. Add the first `produces:` block to `test-audit-technical-seo/SKILL.md` declaring `schema-recommendations` (consumer `dev-build-astro`, input `schema_recommendations_path` — the negative control, fires until leaf 01 lands the edge) and `meta-mapping` (consumer `dev-build-astro`, input `meta_mapping_path` — the positive control, already wired at `dev-build-astro/SKILL.md:49`). Leave the generated `skill-dependencies.yaml` untouched; surfacing the field there is deferred follow-up (would also require extending the generator preserve-list, `generate-skill-deps.ts:76-84`).
2. **Validator.** Author a pure module under `.claude/hooks/validation/` that enumerates every skill's `produces[]` entries carrying a `consumers` binding and, for each `{skill, input}`, asserts two things: (a) the consumer skill's input manifest declares `input`; (b) `input` is present as a **typed handoff key** (not a prose/name substring) in the development handoff of each blueprint routing that consumer. Emit a structured violation naming producer skill + deliverable + consumer skill + expected input key + blueprint/phase. Export a separate live-scan entry point for `05s`; do not invoke it from `framework:verify` in this leaf. Resolve "active blueprint" to "each blueprint routing the declared consumer skill" in the static verification context.
3. **Proof.** Synthetic fixtures under `.claude/hooks/tests/` plus a test driving them: an *unbound* blueprint (omits the typed key) → FIRES; a *bound* blueprint (carries the typed key) → PASSES; a *prose-only* blueprint (deliverable name present in prose, typed key absent) → still FIRES (guards the false-pass regression). The bound and unbound fixtures differ *only* by the typed key, with the deliverable-name prose present in both, so a name-grep implementation fails the unbound fixture. Wire the test into the `hooks:selftest` chain so it runs under `hooks:verify` → `framework:verify`.
4. **Acceptance-independence.** Fixtures-only in leaf 02. No edit to any leaf-01-owned file (`dev-build-astro/SKILL.md`, the three website blueprints, `seo-structured-data.md`). The live FIRE/PASS scan is deferred to integration leaf `05s-cross-scope-build-verify`.

No decision fork remains for the user; this brief is ready to approve.

## Dependencies

- **Leaf 01 (`01p-consumer-input-binding`)** lands `schema_recommendations_path` as a typed input on `dev-build-astro` and on the blueprint `inputs:`→`handoff.inputs` surface (`input-manifest.md:16`). This is a coordination point on the exact key string, **not** a blocking dependency: leaf 02's fixtures are self-contained and prove gate behavior without leaf 01.
- **Integration leaf 05s (`05s-cross-scope-build-verify`)** wires the exported live-scan entry point and owns the live-repo FIRE (on a deliberately-unbound artifact) / PASS (on the now-bound live repo) proof (`fix-upgrade-schema.md:143`).

## Detailed Checklist

### A. Producer→consumer binding declaration
- [ ] Extend `ProducesEntry` in `.claude/hooks/types/contracts.ts:29-34` with an optional `consumers?: { skill: string; input: string }[]`. Keep types strict; no untyped maps. Binding-presence is the marker — do not add a `feeds_development` boolean.
- [ ] Add the first `produces:` block to `.claude/skills/test-audit-technical-seo/SKILL.md` (today only `kit:` at `:104`) declaring:
  - `schema-recommendations` → `consumers: [{ skill: dev-build-astro, input: schema_recommendations_path }]` (negative control; fires until leaf 01 lands the edge).
  - `meta-mapping` → `consumers: [{ skill: dev-build-astro, input: meta_mapping_path }]` (positive control; already wired at `dev-build-astro/SKILL.md:49`).
- [ ] Confirm `getSkillContract('test-audit-technical-seo').produces` surfaces the new entries and `consumers` field (`skill-registry.ts:152`); add an assertion that the parse preserves the new field.
- [ ] Record in the plan that the generated `skill-dependencies.yaml` is intentionally untouched and surfacing the field there is deferred follow-up (`generate-skill-deps.ts:76-84`).

### B. Gate logic (pure, data-driven cross-file validator)
- [ ] Author the validator module under `.claude/hooks/validation/` exporting a pure assertion over `(producerContracts, consumerManifests, blueprintHandoffKeys)`.
- [ ] Enumerate every skill's `produces[]` entries carrying a `consumers` binding; for each `{skill, input}` resolve the consumer manifest and the routing blueprints.
- [ ] Assert (a) the consumer skill's input manifest declares `input` (catches the inverse dead-key drop), and (b) `input` is present as a **typed handoff key** in the development handoff of each blueprint routing `skill` (catches the current schema-recommendations drop).
- [ ] Match a typed `handoff.inputs` key, never a deliverable-name substring (`input-manifest.md:16`).
- [ ] Emit a structured violation naming producer skill + deliverable + consumer skill + expected input key + blueprint/phase on failure.
- [ ] Export a separate live-scan entry point (over real `produces[]` × real consumer manifests × real website blueprints) for integration leaf `05s` to wire — do not invoke it from `framework:verify` in this leaf.
- [ ] `bun run hooks:typecheck` passes.

### C. Fixtures and self-test wiring
- [ ] Add fixtures under `.claude/hooks/tests/` (beside the existing hook tests, not in an issue fixture tree): an *unbound* blueprint (omits the typed key, keeps the deliverable-name prose), a *bound* blueprint (carries the typed key), and a *prose-only* blueprint (name in prose, no typed key).
- [ ] Add the driving test: unbound → FIRES with the named violation; bound → PASSES; prose-only → still FIRES (false-pass regression guard).
- [ ] Confirm the `meta-mapping` declaration PASSES against the bound fixture (positive control intact).
- [ ] Wire the test into the `hooks:selftest` chain (`package.json:8`); confirm it runs under `bun run hooks:verify` and therefore `framework:verify` (`package.json:67,49`). No new top-level `test:*` script.

### D. Documentation
- [ ] Register the gate in `.claude/docs/validation.md` alongside the existing validators and gate types (`:33-42`) as a producer-deliverable binding validator, noting staged registration: fixture-enforced in this leaf, live-enforced at `05s`.

### E. Verification and series-boundary preservation
- [ ] Confirm no file owned by leaf 01 is touched (`dev-build-astro/SKILL.md`, the three website blueprints, `seo-structured-data.md`) — preserves `files_disjoint` (`SERIES.md:15`).
- [ ] Confirm `bun run framework:verify` is green at leaf-02 land (no live blueprint scan firing).

## Acceptance Criteria

Gate fires on the current unbound schema-recommendations case (as a fixture) and passes once a typed binding exists (as a fixture).

Individually checkable (this leaf):
- [ ] `ProducesEntry` carries a typed `consumers` binding and `test-audit-technical-seo` declares its first `produces:` block naming the `schema-recommendations` → `dev-build-astro:schema_recommendations_path` and `meta-mapping` → `dev-build-astro:meta_mapping_path` bindings.
- [ ] The validator fires on the fixtured unbound blueprint, naming the deliverable and missing consumer.
- [ ] The validator still fires on the fixtured prose-only blueprint (no false pass on a deliverable-name mention).
- [ ] The validator passes on the fixtured bound blueprint, including the `meta-mapping` positive control.
- [ ] The validator checks both the consumer skill manifest and the blueprint typed input surface.
- [ ] `bun run hooks:typecheck` and the hook self-test chain pass; `bun run framework:verify` is green.
- [ ] A live-scan entry point is exported for `05s` but not registered as blocking in this leaf.
- [ ] (Live-repo proof that the gate fires-then-passes once leaf 01 has landed is verified in integration leaf `05s`.)

## Constraints And Exclusions

Detection only; the gate does not auto-wire bindings or mutate skills. Inherited operator-locked decisions: framework-only; the gate is backed by a machine-readable consumer-input + producer-deliverable map; this leaf proves FIRE/PASS against synthetic fixtures so it remains acceptance-independent of leaf 01. The generated `skill-dependencies.yaml` is out of scope. No edit to leaf-01-owned files. No advisory/warn live scan; blocking semantics only.

## Done Means

A planning deliverable advertised as development-feeding can no longer be produced-but-never-consumed without the binding validator firing; the schema-recommendations case is the proof fixture, the meta-mapping edge is the passing positive control, and the live-repo enforcement is staged to `05s`.

## Grounding Anchors

- .claude/hooks/types/contracts.ts
- .claude/hooks/infrastructure/skill-registry.ts
- .claude/hooks/validation/validate-skill-deps.ts
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/validation/validate-skill-invocation.ts
- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/dev-build-astro/SKILL.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/workflow/orchestrator/input-manifest.md
- .claude/workflow/skill-dependencies.yaml
- .claude/workflow/scripts/generate-skill-deps.ts
- .claude/docs/validation.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `test-audit-technical-seo/SKILL.md:6` advertises a universal "feeds development skills" contract that no validator enforces — confirmed; this leaf adds the enforcement.
- `.claude/hooks/validation/` has dependency/handoff validators but none asserts producer→consumer deliverable binding — confirmed; the new module fills the gap without a parallel framework.
- The binding is unrepresentable today: `skill-dependencies.yaml` is generated (`generate-skill-deps.ts:75-85`) and `test-audit-technical-seo` declares no `produces[]` block (only `kit:` at `:104`) — confirmed; the producer signal must be added on `produces[]` as the first `produces:` block, not in the generated registry.
- "Consumer reference" must mean a typed `handoff.inputs` key, not the deliverable name; the blueprint mentions `schema-recommendations` only in prose (`local-business-website.md:1094`), so a name match would false-pass — confirmed; the gate matches the typed key (`input-manifest.md:16`) and the prose-only fixture guards the regression.
- "Active blueprint" has no single referent in the static `framework:verify` context — resolved to "each blueprint routing the declared consumer skill."
- The gate reads two distinct typed surfaces — the consumer skill input manifest and the blueprint phase `inputs:`→`handoff.inputs` mapping (`input-manifest.md:10,16`) — guarding two different drop directions (missing blueprint key vs dead consumer key).
- `meta-mapping`'s positive-control consumer is the already-wired typed input `meta_mapping_path` on `dev-build-astro` (`dev-build-astro/SKILL.md:49`, consumed at `:213`) — confirmed; no consumer is invented for symmetry.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (gate retained with a machine-readable consumer-input + producer-deliverable map anchor; gate proves FIRE against a fixture; live-bound proof deferred to integration leaf 05s).
- Planning synthesis merged both consultant positions plus both rebuttal addendums and the operator-requested second-pass rounds into this decision brief. Both consultants converged independently and through the deeper round with no surviving fork. Resolved the two open questions: producer-declaration placement → extend `ProducesEntry` with a binding-presence `consumers` array and add the producer's first `produces:` block; blocking vs advisory → blocking on fixtures now, blocking live enforcement deferred to `05s` (no advisory/warn). Adopted the two-sided check (consumer manifest + blueprint typed input, guarding different drop directions), the cross-file fixture-runner execution model, and the validation-layer naming with staged registration. Confirmed the load-bearing contracts against live surfaces (`contracts.ts:29-34`, `test-audit-technical-seo/SKILL.md:104`, `dev-build-astro/SKILL.md:49`, `input-manifest.md:16`, `validation.md:33-42`, `reference-index.md:45-48`).

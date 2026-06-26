# Position

The planning brief is directionally correct and worth keeping: the framework currently lets a producer advertise a development-feeding artifact in prose while neither the consumer skill manifest nor the blueprint handoff has to prove that the artifact is actually passed downstream. The concrete bug is visible in the live surfaces: `test-audit-technical-seo` says planning artifacts feed directly to development skills and the local-business blueprint lists both `meta-mapping.md` and `schema-recommendations.md` as Phase 2c outputs, but `dev-build-astro` only declares `meta_mapping_path` as a typed input and has no `schema_recommendations_path` input today (`.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/skills/dev-build-astro/SKILL.md`).

My planning recommendation is to approve the gate, but tighten the plan around one explicit contract shape: producer deliverables should declare their expected consumer input keys in skill frontmatter, and the validator should compare that declaration against both the consumer skill input manifest and the machine-readable blueprint handoff/input surface. The repo already has an input-manifest system for typed `handoff.inputs.*`, plus `SkillContract.produces` and `ProducesEntry` types that the skill registry already parses when a skill declares `produces`; extending that existing frontmatter contract is a better host fit than creating a parallel registry for this one issue (`.claude/workflow/orchestrator/input-manifest.md`; `.claude/hooks/types/contracts.ts`; `.claude/hooks/infrastructure/skill-registry.ts`).

The plan should not put the new assertion inside `validate-skill-deps.ts` as the primary home. That file validates the generated `skill-dependencies.yaml` input-producer registry shape, while this issue is the inverse relationship: a producer deliverable says "I must feed this consumer input" and the validator proves the consumer/handoff side exists (`.claude/hooks/validation/validate-skill-deps.ts`; `.claude/workflow/skill-dependencies.yaml`). A sibling validator under `.claude/hooks/validation/` or a small shared parser plus validator is cleaner than overloading the dependency-registry validator with a second meaning.

The phase brief's "fail or warn" language should resolve to blocking behavior for any invocation of this gate. Advisory mode would preserve the exact failure class this issue exists to eliminate: the artifact can still look reviewed while no consumer exists. To keep this leaf independent of leaf 01, the blocking behavior should be proven through fixtures in this leaf, while live-repo pass proof remains deferred to the integration leaf as the brief already states (`issues/open/schema-handoff-and-scope/SERIES.md`; `.claude/docs/validation.md`).

I did not read the peer planning file for this pass, per the independent-position rule.

# Recommended Direction

Implement the planning decision as a two-sided contract, not just a text scan.

First, extend the existing skill frontmatter contract rather than inventing a new standalone map. The smallest shape I would synthesize is an extension of `produces[]`, for example a `development_consumers` or `consumer_inputs` list on each produced deliverable. Each item should name the consumer skill and input key, and optionally the blueprint or phase when the binding is blueprint-specific. That keeps the producer-side declaration next to the producer skill's existing metadata and uses the registry path that already returns `produces` in `SkillContract` (`.claude/hooks/types/contracts.ts`; `.claude/hooks/infrastructure/skill-registry.ts`).

Second, make the validator prove two distinct things:

1. The consumer skill manifest contains the declared input key. This catches the current `schema-recommendations` case because `dev-build-astro` has `meta_mapping_path` but not `schema_recommendations_path` (`.claude/skills/dev-build-astro/SKILL.md`).
2. The active blueprint handoff/input surface carries that key for the consuming phase, using machine-readable phase inputs or another agreed typed handoff surface, not prose-only "Context to pass" text. The local-business blueprint currently mentions schema recommendations in prose validation/context sections, but that is not the same as a typed `handoff.inputs` key (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workflow/orchestrator/input-resolution.md`).

Third, test through a fixture pair inside the hook test style already used by the repo: an unbound blueprint fixture that declares a development-feeding producer deliverable but lacks the consumer key, and a bound fixture that declares the same producer deliverable and carries the matching consumer key. The hook test suite already hosts contract-style handoff and schema tests, so this should live beside those rather than under a one-off issue fixture tree (`.claude/hooks/tests/`; `package.json`).

Fourth, document the gate in `.claude/docs/validation.md` as a producer-to-consumer deliverable binding validator. The wording should place it in the layered validation system: input manifests validate individual handoffs, this new validator validates that declared development-feeding deliverables are not orphaned before the workflow relies on them (`.claude/docs/validation.md`; `.claude/workflow/orchestrator/input-manifest.md`).

Fifth, keep acceptance independent from leaf 01 by making this leaf prove "the gate fires" and "the gate passes when a typed binding exists" through fixtures. Do not require the live local/national/e-commerce blueprints to pass this gate in this leaf; that cross-scope live proof belongs to the integration issue after leaf 01 adds the actual consumer input and blueprint bindings (`issues/open/schema-handoff-and-scope/SERIES.md`).

# Risks

The largest risk is accidentally creating a second contract registry. `skill-dependencies.yaml` maps input keys to possible producer skills for input resolution, and it is generated/preserved by its own workflow; using it as the new producer-deliverable authority would blur two different questions and make regeneration semantics harder to reason about (`.claude/workflow/skill-dependencies.yaml`; `.claude/hooks/validation/validate-skill-deps.ts`).

The second risk is accepting prose as proof. The blueprint currently says schema recommendations are part of the development context and must be accessible, but prose did not prevent the original bug. The validator must require a typed key that the handoff resolver/hook layer can see (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workflow/orchestrator/input-resolution.md`).

The third risk is premature live activation. If this leaf both declares the live `schema-recommendations` binding and globally scans the current live blueprint before leaf 01 lands, it can intentionally fail the repo in the middle of a parallel series. The safe planning boundary is blocking semantics plus fixture proof here, then full live-series proof in the sequential integration leaf (`issues/open/schema-handoff-and-scope/SERIES.md`).

The fourth risk is shallow verification. A test that only asserts "consumer skill has this input key" is not enough, because an optional consumer input can exist while the blueprint never passes it. The validator needs both the consumer manifest check and the active blueprint binding check (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/workspaces/website/blueprints/local-business-website.md`).

The fifth risk is naming drift. The planning brief uses "development-feeding" as the issue vocabulary; the codebase vocabulary is more concrete around `handoff.inputs`, input manifests, skill contracts, and Phase Contracts. Synthesis should translate the user-facing phrase into a code contract such as "declared producer deliverable consumer input binding" and record that term in the plan (`.claude/workflow/orchestrator/input-manifest.md`; `.claude/docs/concepts.md`).

# Simpler Alternative

The tempting smaller fix is to add `schema_recommendations_path` to `dev-build-astro`, wire the three website blueprints, and stop there. That would fix the current symptom but not the systemic failure mode: the next producer could still advertise a development-feeding artifact without a downstream key and nothing would object. The series is explicitly about preventing that class of invisible drop, so the gate should stay in scope.

A narrower acceptable version of this leaf would be: extend `produces[]`, add a validator that checks declarations against consumer manifests and blueprint phase inputs, add only the unbound/bound fixtures, and document the gate. Leave any broad cross-blueprint scans, live registration changes, and all schema-content validation to later leaves.

# Checklist

- [ ] Preserve the planning brief's detection-only boundary: no auto-wiring, no skill mutation at runtime, no schema-content validation.
- [ ] Resolve the producer declaration shape in synthesis as an extension of existing skill frontmatter, preferably `produces[]`, before implementation begins.
- [ ] Extend `ProducesEntry` with the minimum fields needed to name consumer skill and input key; keep the type strict and avoid untyped maps.
- [ ] Confirm `skill-registry.ts` surfaces the new produce-binding fields through `getSkillContract` without creating a second registry.
- [ ] Add the `test-audit-technical-seo` declarations for `meta-mapping` and `schema-recommendations` as producer deliverables, with `schema-recommendations` expecting `dev-build-astro:schema_recommendations_path`.
- [ ] Implement a validator under `.claude/hooks/validation/` or a shared hook helper that loads producer contracts, consumer input manifests, and blueprint phase input bindings.
- [ ] Make the validator reject declarations whose consumer skill lacks the named input key.
- [ ] Make the validator reject declarations whose target blueprint/handoff surface does not carry the named input key for the consuming phase.
- [ ] Treat prose references such as "Schema recommendations from Phase 2c" as explanatory context only, not as a passing binding.
- [ ] Emit structured violations naming producer skill, deliverable key, consumer skill, expected input key, and blueprint/phase.
- [ ] Add an unbound fixture reproducing the current schema-recommendations missing-consumer condition.
- [ ] Add a bound fixture proving the same declaration passes when the consumer manifest and blueprint input binding both exist.
- [ ] Wire the fixture test into the existing hook/selftest path named in `package.json`, or into a focused script that `hooks:selftest` calls.
- [ ] Update `.claude/docs/validation.md` with the gate's purpose, blocking behavior, and relationship to input-manifest validation.
- [ ] Preserve series independence by leaving live all-blueprint proof to `05s-cross-scope-build-verify`.
- [ ] Verification for implementation planning should include `bun run hooks:typecheck` plus the new focused fixture test; broader `bun run hooks:verify` is useful only if the final implementation registers the new test there.

## Rebuttal Addendum

Claude's independent position strengthens the plan in three places I agree synthesis should carry forward.

First, the generated dependency registry should stay out of the write path. `skill-dependencies.yaml` is explicitly generated and its generator only preserves a fixed set of manual fields, so putting the new producer-to-consumer binding there would create a brittle contract that can disappear on `bun run generate:deps` (`.claude/workflow/skill-dependencies.yaml`; `.claude/workflow/scripts/generate-skill-deps.ts`). This reinforces my original recommendation to extend the existing source contract on `produces[]`, not to create or hand-maintain a parallel registry.

Second, Claude is right that a prose match would be a false pass. The local-business blueprint already mentions schema recommendations in the Phase 4e -> 5 context and validation prose while lacking a typed `schema_recommendations_path` input, so the validator must match the declared `consumer_input` key in the typed handoff surface rather than searching for deliverable names (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workflow/orchestrator/input-manifest.md`). I would add this as an explicit acceptance guard: the unbound fixture should include the prose mention and still fail.

Third, I agree the live repository scan should not be wired as a blocking `framework:verify` obligation in this leaf if it would fail before leaf 01 lands. The series boundary says this leaf proves the gate behavior independently through fixtures, while the live cross-scope pass proof belongs to the integration leaf (`issues/open/schema-handoff-and-scope/SERIES.md`). The important nuance is that the implementation plan should still require an exported verifier entry point that integration can wire later; otherwise "fixtures-only" risks becoming a useful test helper rather than the planned gate.

My main refinement to Claude's framing is placement language. A standalone pure verifier module under `.claude/hooks/validation/` plus a hook-test fixture is a good implementation shape, but the planning decision should not describe this as separate from the validation layer. The codebase vocabulary treats hooks, handoff validation, Phase Contracts coverage, and fixture runners as layered validation surfaces, so the gate should be named as a producer-deliverable binding validator in that layer, with staged registration: fixture-enforced in this leaf, live-enforced at integration (`.claude/docs/validation.md`; `.claude/docs/concepts.md`; `package.json`).

I would also sharpen the schema fields slightly before synthesis. `feeds_development`, `consumer_skill`, and `consumer_input` are plausible, but `consumer_skill` should be per produced deliverable, not inferred from the producer or blueprint. The same producer can emit multiple artifacts for different downstream skills, and the current evidence already shows per-input specificity: `dev-build-astro` has `meta_mapping_path` but lacks `schema_recommendations_path`, while `test-audit-technical-seo` currently exposes those outputs only as `kit` templates and no `produces[]` entries (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/test-audit-technical-seo/SKILL.md`; `.claude/hooks/types/contracts.ts`).

The only part I would not carry forward is any suggestion that leaf 02 should edit `dev-build-astro` or the real website blueprints to establish the live binding. That overlaps leaf 01 and would erase the acceptance independence this series deliberately set up. Leaf 02 should add the producer declaration, validator logic, fixtures, self-test wiring, and docs; leaf 01 adds the consumer input and blueprint edges; leaf 05 proves the live system passes once both sides exist.

### Second-Pass Response To Claude's Rebuttal

Claude's rebuttal removes the remaining meaningful fork. I accept the shape correction that a separate `feeds_development` boolean is weaker than binding presence: the marker should be the presence of one or more typed consumer binding entries on the produced deliverable, because that avoids the illegal state "development-feeding, but no consumer named" (`.claude/hooks/types/contracts.ts`; `.claude/hooks/infrastructure/skill-registry.ts`). In synthesis, I would name the field conservatively as a `consumers` array on `ProducesEntry`, with each entry carrying `skill` and `input`; that keeps the known one-to-one bindings simple while allowing a produced artifact to feed more than one downstream skill without inventing another field later.

I also accept Claude's correction on which half of the two-sided check catches which failure. The blueprint typed-input check catches the current `schema-recommendations` drop, because the live local-business blueprint mentions the artifact in prose but does not carry `schema_recommendations_path` as a typed handoff input (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workflow/orchestrator/input-manifest.md`). The consumer-manifest check catches the inverse dead-key failure: a blueprint may pass a key that the target skill never declares, so the binding looks present but the consumer contract cannot actually receive it (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/workflow/orchestrator/input-manifest.md`). Synthesis should keep both checks, but describe them as guarding different drop directions.

Claude is right to make the generated-registry and no-`produces` facts explicit. This leaf is not merely adding fields to an existing producer declaration; it must add the first `produces:` block to `test-audit-technical-seo`, because that skill currently exposes `meta-mapping` and `schema-recommendations` through `kit:` only (`.claude/skills/test-audit-technical-seo/SKILL.md`). The generated `skill-dependencies.yaml` must remain out of scope because it is regenerated from `produces[]` and preserves only a fixed manual-field set, so it is not an authority for this binding (`.claude/workflow/skill-dependencies.yaml`; `.claude/workflow/scripts/generate-skill-deps.ts`).

On execution model, I accept Claude's sharper wording with one naming guard. The implementation should not be framed as a per-write validation trigger like `validate-skill-deps.ts`; this is a cross-file invariant over producer contracts, consumer manifests, and blueprint typed inputs. The right landing is a validation-layer module plus fixture-runner proof: put the reusable assertion under `.claude/hooks/validation/`, prove it with `.claude/hooks/tests/` fixtures wired through `hooks:selftest`, and export the live scan for the integration leaf without registering that live scan as blocking in this leaf (`.claude/docs/validation.md`; `package.json`). That is still a validation gate; it is just fixture-enforced here and live-enforced later.

One caution for synthesis: the `meta-mapping` positive control should not invent a consumer skill if the current repo evidence does not identify one cleanly. The implementation plan can require the declaration to name the real typed consumer discovered during implementation, or fixture the positive control independently; it should not guess a consumer just to make the row symmetric with `schema-recommendations` (`.claude/skills/dev-build-astro/SKILL.md`; `.claude/skills/test-audit-technical-seo/SKILL.md`).

Net: Claude's rebuttal should be adopted as a refinement, not treated as a disagreement. The merged planning decision should be: extend `ProducesEntry` with binding-presence consumers, add the first `produces:` declarations to the producer skill, implement a data-driven cross-file validator that checks both consumer manifest and blueprint typed input keys, prove fire/pass through fixtures including prose false-pass coverage, document the gate, and leave live enforcement to the integration leaf.

## Addendum Log

- Replaced pending scaffold with Codex's independent planning position for `unconsumed-deliverable-gate`, grounded in the phase brief and live framework surfaces.
- Added Codex rebuttal addendum responding to Claude's independent planning position, accepting the generated-registry and prose-false-pass corrections while preserving staged enforcement and leaf independence.
- Added a second-pass response to Claude's rebuttal, accepting the binding-presence marker and fixture-runner execution refinements while preserving the two-sided manifest-plus-blueprint assertion.

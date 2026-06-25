# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `01-handoff-binding`
Issue root: `issues/open/schema-handoff-and-scope/01-handoff-binding/02p-unconsumed-deliverable-gate/`

## User Intent Snapshot

Add a validation gate that fails or warns when a planning artifact advertised as development-feeding is not referenced by any consumer input in the active blueprint.

- **Requested change:** Introduce a machine-readable producer→consumer binding declaration and a validation hook that asserts every planning deliverable marked development-feeding has a matching typed consumer input key in the blueprint handoff.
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
- A validation hook enumerates those declared development-feeding deliverables and asserts each is referenced by some typed consumer input key in the active blueprint's handoff chain.
- On a blueprint where a declared development-feeding deliverable has no consumer input key, the gate raises a structured contract violation naming the deliverable and the missing consumer.
- On a correctly bound blueprint, the gate passes.

## Scope Of The Leaf

A new validation/gate surface in the framework's validation layer, plus the small producer-side declaration the gate reads.

Named-surface inventory:
- `.claude/hooks/validation/` — a new validation hook (or a scoped extension of `validate-skill-deps.ts`) that performs the binding assertion. Follow the existing hook authoring pattern (TypeScript under `.claude/hooks/`, run by Bun, type-checked via `bun run hooks:typecheck`).
- **Producer-side declaration anchor (operator-locked: "consumer input + producer deliverable map"):** a small declarative marker on the producer skill (`test-audit-technical-seo`) naming which `kit`/deliverable outputs are development-feeding and the consumer input key each is expected to land in. Prefer reusing existing skill-frontmatter / deliverable structures over inventing a parallel registry.
- `.claude/hooks/tests/` — fixtures for the gate: a fixtured *unbound* blueprint (gate fires) and a fixtured *bound* blueprint (gate passes).
- `.claude/docs/validation.md` — register/document the new gate alongside the existing validators.

## Non-Goals

- No auto-wiring of bindings and no skill mutation — detection only.
- No edit to the actual `dev-build-astro` input or blueprint edges — that is leaf `01p-consumer-input-binding`.
- The gate does not validate schema *content* conformance — that is leaf `04s-multi-scope-conformance`.
- Framework-only; no real website rebuild.

## Deliverables

- A machine-readable producer→consumer binding declaration mechanism (consumer input + producer deliverable map).
- A validation hook asserting every declared development-feeding deliverable has a matching typed consumer input key in the blueprint handoff.
- Fixtures proving the gate fires on an unbound case and passes on a bound case.
- Documentation of the gate in `validation.md`.

## Inputs Reviewed

- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: gate retained and backed by a machine-readable binding; gate anchor = consumer input + producer deliverable map; framework-only; the "passes once live-bound" proof is deferred to the integration leaf so this leaf is acceptance-independent of leaf 01.
- Grounded live surfaces under Grounding Anchors.

## Findings

- The advertisement is prose only today (`test-audit-technical-seo/SKILL.md:6`); there is no machine-readable signal a gate could read, so this leaf must introduce the smallest such signal.
- The validation layer already exists and is hook-based (`.claude/hooks/validation/*`), with a close neighbor in `validate-skill-deps.ts` — a natural home or sibling for the new assertion. No parallel validation framework is needed.
- The blueprint handoff is the surface where consumer inputs are typed (`local-business-website.md` Phase 4e→5 handoff); the gate's "consumer reference" check resolves against typed handoff keys, which is exactly what leaf 01 lands.

## Decision Framing

- **Settled (operator-locked):** Build the gate backed by a machine-readable binding; the gate asserts each producer deliverable marked development-feeding has a matching typed consumer input key in the blueprint handoff.
- **Open:** Exact placement of the producer-side declaration (a new frontmatter field on the producer skill vs an entry in an existing deliverable-mapping structure). Resolve during implementation by reusing the closest existing structure; record the absence-of-primitive reason if a new field is introduced.
- **Open:** Whether the gate is blocking (fail) or advisory (warn) on first landing. Default: fail in fixtures; decide blocking-vs-warn for the live framework in synthesis, considering rollout risk to existing blueprints.

## Detailed Checklist

### A. Producer→consumer binding declaration
- [ ] Choose the smallest machine-readable anchor for "this deliverable feeds development," reusing existing skill/deliverable structures where possible.
- [ ] Declare the `schema-recommendations` → `dev-build-astro:schema_recommendations_path` binding (and `meta-mapping` → `meta_mapping_path` as the already-true reference) on the producer side.

### B. Validation hook
- [ ] Author the hook under `.claude/hooks/validation/` (or extend `validate-skill-deps.ts`) following the existing hook pattern.
- [ ] Enumerate declared development-feeding deliverables; for each, assert a matching typed consumer input key exists in the active blueprint handoff chain.
- [ ] Emit a structured contract violation naming the deliverable and the missing consumer when the assertion fails.
- [ ] `bun run hooks:typecheck` passes; integrate into the existing hook verification entrypoint.

### C. Fixtures and tests
- [ ] Add a fixtured *unbound* blueprint case → gate fires with the structured violation.
- [ ] Add a fixtured *bound* blueprint case → gate passes.
- [ ] Wire the fixtures into the existing hook test harness under `.claude/hooks/tests/`.

### D. Documentation
- [ ] Document the new gate in `.claude/docs/validation.md` next to the existing validators.

## Acceptance Criteria

Gate fires on the current unbound schema-recommendations case and passes once the binding from leaf 1 exists.

Individually checkable (this leaf):
- [ ] A machine-readable development-feeding declaration exists and names the `schema-recommendations` → consumer-input binding.
- [ ] The validation hook fires on the fixtured unbound blueprint, naming the deliverable and missing consumer.
- [ ] The validation hook passes on the fixtured bound blueprint.
- [ ] `bun run hooks:typecheck` and the hook test harness pass.
- [ ] (Live-repo proof that the gate passes once leaf 01 has landed is verified in the integration leaf `05s`.)

## Constraints And Exclusions

Detection only; the gate does not auto-wire bindings or mutate skills. Inherited operator-locked decisions: framework-only; the gate is backed by a machine-readable consumer-input + producer-deliverable map; this leaf proves FIRE against a fixture so it remains acceptance-independent of leaf 01.

## Done Means

A planning deliverable advertised as development-feeding can no longer be produced-but-never-consumed without a validator firing; the schema-recommendations case is the proof fixture.

## Grounding Anchors

- .claude/hooks/validation/validate-skill-deps.ts
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/validation/validate-skill-invocation.ts
- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/dev-build-astro/SKILL.md
- .claude/workspaces/website/blueprints/local-business-website.md
- .claude/docs/validation.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `test-audit-technical-seo/SKILL.md:6` advertises a universal "feeds development skills" contract that no validator enforces — confirmed; this leaf adds the enforcement.
- `.claude/hooks/validation/` has dependency/handoff validators but none asserts producer→consumer deliverable binding — confirmed; the new hook fills the gap without a parallel framework.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (gate retained with a machine-readable consumer-input + producer-deliverable map anchor; gate proves FIRE against a fixture; live-bound proof deferred to integration leaf 05s).

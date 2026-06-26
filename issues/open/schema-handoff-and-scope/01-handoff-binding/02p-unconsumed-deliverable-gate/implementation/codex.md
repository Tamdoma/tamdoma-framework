# Position

Codex recommends implementing this leaf as a small source-contract extension plus one pure validation module and one hook self-test. The execution should not touch the live consumer skill or website blueprints owned by sibling leaf 01; this leaf can safely add the producer declaration and prove the validator with synthetic fixture blueprints while exporting, but not wiring, the live scan for leaf 05s.

The live framework already has the right producer-contract surface: `ProducesEntry` is the type for skill-produced deliverables and currently carries only `key`, `output_path_pattern`, `format`, and `description`; `SkillContract.produces` exposes that array to validation code. `.claude/hooks/types/contracts.ts`

The registry already reads `produces` directly from skill frontmatter and returns it through `getSkillContract`, so implementation does not need a parallel registry or new discovery layer. Extending the typed entry and adding source frontmatter is enough for the data path. `.claude/hooks/infrastructure/skill-registry.ts`

The binding should be represented as a real list of consumer bindings on the produced deliverable:

```ts
export interface ProducesConsumerBinding {
  skill: string;
  input: string;
}

export interface ProducesEntry {
  key: string;
  output_path_pattern?: string;
  format?: string;
  description?: string;
  consumers?: ProducesConsumerBinding[];
}
```

This keeps the marker unambiguous: a produced artifact with `consumers` is development-feeding and must be checked. No `feeds_development` flag is needed.

# Recommended Direction

Implement the gate in five narrow steps.

First, extend the contract type and producer frontmatter. Add `ProducesConsumerBinding` and `consumers?: ProducesConsumerBinding[]` to `ProducesEntry`. Then add the first `produces:` block to `test-audit-technical-seo/SKILL.md` for `schema-recommendations` and `meta-mapping`. The skill currently advertises the development-feeding promise in prose and exposes the templates through `kit`, but declares no `produces:` block. `.claude/skills/test-audit-technical-seo/SKILL.md`

Second, create a validator module under `.claude/hooks/validation/`, named for the invariant rather than the seed symptom, for example `validate-producer-consumer-bindings.ts`. Keep the core assertion pure: it should accept producer contracts, consumer manifests, and parsed blueprint phase records, then return structured violations. The module can also export a live-scan wrapper that loads real skills and real blueprints, but that wrapper must not be registered in `framework:verify` during this leaf.

Third, make the assertion two-sided. For every produced entry with `consumers`, require the declared consumer skill manifest to contain the declared input key, and require every parsed blueprint phase that routes to that consumer skill to carry that key in phase `inputs`. The handoff manifest docs say skill frontmatter defines `handoff.inputs`, and blueprint phase `inputs:` are copied into `handoff.inputs`; those are the typed surfaces this gate should check. `.claude/workflow/orchestrator/input-manifest.md`

Fourth, reuse the existing blueprint parser where it fits. `parseBlueprintPhases` already returns phase `skill`, `scope`, and optional `inputs`, so the live-scan wrapper should prefer that path for blueprint frontmatter instead of string-grepping markdown body prose. `.claude/hooks/infrastructure/phase-actor.ts`

Fifth, add fixtures and self-test wiring. Put the fixture runner in `.claude/hooks/tests/test-producer-consumer-bindings.ts`, with fixture data under `.claude/hooks/tests/fixtures/producer-consumer-bindings/` or a small temp-tree builder if that matches the nearby test style. The important fixture property is that unbound, bound, and prose-only cases differ by typed phase input keys, not by whether the prose mentions `schema-recommendations`. Wire the test into `hooks:selftest`, since `hooks:verify` and `framework:verify` already include that chain. `package.json`

I would not edit `skill-dependencies.yaml` in this leaf. It is generated from the skill registry and preserves only a fixed manual field set on regeneration, so hand-written binding metadata there would be temporary and misleading. `.claude/workflow/scripts/generate-skill-deps.ts`

# Risks

The main risk is accidentally building a name-grep validator. The current local business blueprint mentions `schema-recommendations.md` in prose while lacking a typed `schema_recommendations_path` input, so a text search would reproduce the false pass this issue exists to prevent. `.claude/workspaces/website/blueprints/local-business-website.md`

The second risk is registering the live scan too early. The approved plan intentionally defers live FIRE/PASS proof to leaf 05s, so this leaf should export a live-scan entry point but keep `framework:verify` fixture-only for this new invariant. `.claude/docs/framework-overview.md`

The third risk is overloading `validate-skill-deps.ts`. That validator only checks the generated dependency YAML shape, not cross-file producer-to-consumer handoff invariants. Adding this behavior there would confuse ownership and tie the new gate to a generated artifact rather than the source contracts. `.claude/hooks/validation/validate-skill-deps.ts`

The fourth risk is widening scope into leaf 01. `dev-build-astro` has the already-existing `meta_mapping_path` input but no `schema_recommendations_path` input yet, and the website blueprints currently carry SEO schema recommendations as prose, not typed development phase inputs. Those live consumer-edge edits belong to the sibling consumer-input leaf, not this implementation. `.claude/skills/dev-build-astro/SKILL.md`

# Simpler Alternative

The only acceptable simplification is to keep the first implementation entirely fixture-driven: add the type, producer `produces:` block, pure validator, fixture runner, documentation, and exported live-scan function, but do not attempt to make the live scan runnable from package scripts yet. That still satisfies this leaf because the approved planning brief explicitly stages live enforcement to 05s.

I would not simplify by checking only `schema-recommendations`, checking only blueprint keys, or checking only the consumer manifest. Those would turn a systemic contract into a one-off bug test.

# Checklist

- [ ] Extend `.claude/hooks/types/contracts.ts` with a named `ProducesConsumerBinding` interface and `ProducesEntry.consumers?: ProducesConsumerBinding[]`.
- [ ] Add `produces:` frontmatter to `.claude/skills/test-audit-technical-seo/SKILL.md` for `schema-recommendations` and `meta-mapping`, using `dev-build-astro:schema_recommendations_path` and `dev-build-astro:meta_mapping_path` respectively.
- [ ] Add a registry preservation assertion through the new fixture test, proving `getSkillContract('test-audit-technical-seo').produces` exposes the `consumers` field.
- [ ] Create `.claude/hooks/validation/validate-producer-consumer-bindings.ts` with a pure validation core and a separate exported live-scan wrapper.
- [ ] Model violations as structured records with producer skill, produced key, consumer skill, input key, blueprint path or fixture id, and failure kind.
- [ ] Check both consumer manifest keys and parsed blueprint phase `inputs` keys.
- [ ] Treat blueprint body mentions as irrelevant; fixture the prose-only false-pass case explicitly.
- [ ] Keep `.claude/workflow/skill-dependencies.yaml` untouched.
- [ ] Add `.claude/hooks/tests/test-producer-consumer-bindings.ts` plus fixtures for unbound, bound, and prose-only cases.
- [ ] Wire the new test into `hooks:selftest`, not as a new top-level package script.
- [ ] Update `.claude/docs/validation.md` with the new gate and the staged registration rule.
- [ ] Run `bun run hooks:typecheck`, `bun run hooks:selftest`, `bun run hooks:verify`, and `bun run framework:verify`.
- [ ] Confirm the diff does not touch leaf-01-owned live consumer edges: `dev-build-astro` schema input wiring, website blueprint schema input wiring, or `seo-structured-data.md`.

## Rebuttal Addendum

Claude's implementation position is mostly compatible with mine and improves the execution framing in three useful ways.

First, Claude is right that the registry path needs no parser work. `parseSkillFile` already loads `produces` from frontmatter and casts it through to `ProducesEntry[]`, so adding `consumers` to the type plus source frontmatter is enough for `getSkillContract(...).produces` to expose the new nested field. `.claude/hooks/infrastructure/skill-registry.ts`

Second, Claude is right to keep the fixture and live-scan paths behind the same pure-core shape. The live data source already exposes blueprint phase `inputs` through `parseBlueprintPhases`, so the fixture input shape should look like `ParsedPhase.inputs` instead of inventing a separate fixture DSL. `.claude/hooks/infrastructure/phase-actor.ts`

Third, Claude's test-placement argument is stronger than my initial wording. The section-traceability runner is a useful fixture-runner precedent, but this gate is hooks-layer code, so the driver and fixtures should live under `.claude/hooks/tests/` and be appended to `hooks:selftest`; the section-traceability package-script wiring should not be copied just because the scenario style is useful. `package.json`

I would keep two small corrections for synthesis.

One: use a named `ProducesConsumerBinding` interface rather than an inline `{ skill: string; input: string }[]` type. The behavior is the same, but a named type keeps the source contract readable and gives the validator, fixtures, and future docs one stable vocabulary for the binding object. `.claude/hooks/types/contracts.ts`

Two: avoid modeling the pure core too closely after `validate-handoff-schema.ts`. Its imports and data path are relevant, but its validation result shape mixes handoff-time `errors` and `warnings` for one runtime payload. This gate is a static contract scan and should return domain violations with explicit codes such as `CONSUMER_INPUT_UNDECLARED` and `BLUEPRINT_KEY_MISSING`. Claude's proposed codes are right; the result type should be purpose-built around those violations, not copied from handoff validation. `.claude/hooks/validation/validate-handoff-schema.ts`

The only naming disagreement is not material. I still prefer `validate-producer-consumer-bindings.ts` because it names the invariant in the planning brief: a producer deliverable declares consumer input bindings. Claude's `validate-deliverable-binding.ts` is acceptable if the final plan uses it consistently, but the plural producer-consumer name better avoids implying a generic deliverable-existence validator.

No scope change follows from Claude's response. We should still leave `dev-build-astro`, the website blueprints, and `skill-dependencies.yaml` alone in this leaf. The live consumer edge belongs to leaf 01, the live scan wiring belongs to 05s, and the generated dependency YAML remains the wrong source surface for the new binding. `.claude/workflow/scripts/generate-skill-deps.ts`

## Addendum Log

- Added Codex's independent implementation position from the approved planning brief, grounded in the live producer contract, registry, manifest, blueprint parsing, validation, fixture, and package-script surfaces.
- Added Codex's implementation rebuttal, accepting Claude's registry/no-parser, pure-core fixture shape, and hooks-selftest placement refinements while retaining a named binding type and a producer-consumer validator name.

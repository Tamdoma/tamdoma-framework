# Position

The approved planning decision is sound and directly executable against the live host surfaces, with **less new code than the brief implies**. Two grounding facts collapse the work:

1. The producer signal needs **no registry parser change**. `parseSkillFile` reads the whole frontmatter through js-yaml and surfaces produced entries with a blind cast — `produces: Array.isArray(fm.produces) ? fm.produces as ProducesEntry[] : null` (`.claude/hooks/infrastructure/skill-registry.ts:152`). A nested `consumers:` array authored under each `produces:` item rides that cast through untouched, so once `ProducesEntry` declares the field (`.claude/hooks/types/contracts.ts:29-34`), `getSkillContract(...).produces[*].consumers` is populated with zero logic change to the registry.

2. The blueprint-side check needs **no new blueprint parser**. `parseBlueprintPhases(blueprintName)` already returns each phase's typed `inputs` map (`.claude/hooks/infrastructure/phase-actor.ts:106`, `inputs?: Record<string, unknown>` per `ParsedPhase`), and the consumer-manifest side is already reachable through `getSkillByName` / `getSkillInputs`. The existing `validate-handoff-schema.ts` imports exactly those three helpers (`.claude/hooks/validation/validate-handoff-schema.ts:15,22`), so the new gate reuses the same data path rather than inventing one.

So the leaf is: one optional interface field, one first `produces:` block on the producer, one pure cross-file validator module that consumes already-available data shapes, three synthetic fixtures plus one driving test wired into the hook self-test chain, and one doc row. Everything else the brief asks for (live FIRE/PASS scan) is correctly deferred to `05s`.

# Recommended Direction

Build it in the order below; each step is independently type-checkable and the producer/validator/fixtures stay on framework-owned, leaf-02-owned files only.

**1. Extend the producer contract (pure type change).**
Add to `ProducesEntry` (`.claude/hooks/types/contracts.ts:29-34`):

```ts
export interface ProducesEntry {
  key: string;
  output_path_pattern?: string;
  format?: string;
  description?: string;
  consumers?: { skill: string; input: string }[];
}
```

Presence of a `consumers` entry **is** the development-feeding marker — no `feeds_development` boolean, matching the planning decision and keeping the illegal state ("marked feeding, no consumer named") unrepresentable. This is additive and optional, so every existing `produces[]`-free skill is unaffected, and the registry cast at `skill-registry.ts:152` already preserves the field.

**2. Add the producer's first `produces:` block.**
`test-audit-technical-seo` advertises "Planning artifacts feed directly to development skills" only in prose today (`.claude/skills/test-audit-technical-seo/SKILL.md:6`) and exposes deliverables through `kit:` with no `produces:` block. Add the first `produces:` block in its frontmatter:

```yaml
produces:
  - key: schema-recommendations
    consumers:
      - skill: dev-build-astro
        input: schema_recommendations_path
  - key: meta-mapping
    consumers:
      - skill: dev-build-astro
        input: meta_mapping_path
```

`schema-recommendations` is the negative control (the edge is unbound until leaf 01 lands `schema_recommendations_path`); `meta-mapping` is the positive control over a **real, already-wired** typed input (`.claude/skills/dev-build-astro/SKILL.md:49`). Leave the generated `skill-dependencies.yaml` untouched (surfacing the field there would also need the generator preserve-list widened — deferred follow-up).

**3. Author the pure validator module.**
New file `.claude/hooks/validation/validate-deliverable-binding.ts`, modelled on the shape of `validate-handoff-schema.ts` (`HandoffValidationResult { valid; errors; warnings }`-style structured return). Split it cleanly:

- A **pure core** `checkDeliverableBindings(input)` that takes already-resolved data — producer contracts (each `{producerSkill, deliverableKey, consumers[]}`), a `consumerManifest` lookup (`skill → InputManifest`), and a `routingInputs` lookup (`consumerSkill → Array<{ blueprint; phase; inputs: Record<string, unknown> }>` shaped exactly like `parseBlueprintPhases(...).inputs`) — and returns a structured `{ violations: BindingViolation[] }`. It performs **no filesystem reads**. For each declared `{skill, input}` it asserts two independent things with two distinct codes:
  - `CONSUMER_INPUT_UNDECLARED` — the consumer skill's input manifest does not declare `input` (catches the inverse **dead-key** drop).
  - `BLUEPRINT_KEY_MISSING` — `input` is not present as a typed key in the routed phase `inputs` of **each blueprint routing that consumer** (catches the current `schema-recommendations` drop). The match is on the typed key name in the `inputs` map, never on a deliverable-name substring of blueprint prose (`.claude/workflow/orchestrator/input-manifest.md:16`).
  - Each violation names producer skill + deliverable + consumer skill + expected input key + blueprint/phase.
- A **live-scan entry point** `scanLiveDeliverableBindings()` that is a thin gather wrapper: enumerate `produces[]` carrying `consumers` from the registry, resolve consumer manifests via `getSkillInputs`, resolve routing via `parseBlueprintPhases` over the website blueprints, then call the pure core. **Export it but do not register it in `framework:verify`** — `05s` wires it as the blocking live scan.

This keeps the deferred live scan and the leaf-02 fixtures behind the *same pure-core signature*, so the data the fixtures feed is byte-shaped like what `05s` will feed from real blueprints — no translation layer that could let fixtures pass while the live scan misbehaves.

**4. Fixtures + driving test in the hooks layer.**
Borrow the *internal model* of the section-traceability runner — per-fixture `expected.json` scenarios carrying `expect` + `codes`, a pure gate returning `{verdict, codes, details}`, scenario comparison, throw-on-failure (`.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`). But because this validator is a **hooks-layer** module, place its fixtures and driver under `.claude/hooks/tests/` and wire the driver into the `hooks:selftest` chain (`package.json:8`), the way every `.claude/hooks/tests/test-*.ts` already runs — not as a top-level `test:*` script. (The section-traceability runner is a top-level `test:section-traceability` only because it lives under a *skill* folder; the execution model is what we reuse, the wiring follows the hooks-layer convention.) Concretely:

- `.claude/hooks/tests/fixtures/deliverable-binding/` — three synthetic cases fed to the pure core: **unbound** (routing `inputs` omits the typed key but keeps the deliverable-name prose) → FIRES `BLUEPRINT_KEY_MISSING`; **bound** (routing `inputs` carries the typed key) → PASSES; **prose-only** (deliverable name present in prose, typed key absent) → still FIRES `BLUEPRINT_KEY_MISSING`. The bound and unbound fixtures differ *only* by the typed key, so a name-grep implementation fails the unbound fixture.
- `.claude/hooks/tests/test-deliverable-binding.ts` — drives those fixtures, asserts the `meta-mapping` positive control PASSES on the bound fixture, and adds one **parser-preservation assertion** (the analogue of section-traceability's `assert_hook_parse`): read the real `test-audit-technical-seo` contract via the registry and assert `produces[*].consumers` survives the live parse. Append it to the `hooks:selftest` `&&` chain so it runs under `hooks:verify` → `framework:verify` (`package.json:68,50`).

**5. Document the gate.**
Add a row to `.claude/docs/validation.md` near the gate registry (`:33-42`) describing the producer-deliverable binding validator and its **staged registration**: fixture-enforced in this leaf, live-enforced at `05s`.

**6. Verify and preserve series boundaries.**
`bun run hooks:typecheck`, `bun run hooks:selftest`, and `bun run framework:verify` green; confirm no leaf-01-owned file (`dev-build-astro/SKILL.md`, the three website blueprints, `seo-structured-data.md`) was touched, preserving `files_disjoint`.

# Risks

- **(Med) Fixture-shape drift from real `parseBlueprintPhases` output.** If the fixtures model routing `inputs` in a shape that diverges from `ParsedPhase.inputs: Record<string, unknown>` (`.claude/hooks/infrastructure/phase-actor.ts:36,151`), the gate could pass fixtures yet mis-handle real blueprints at `05s`. *Smallest fix:* make the pure core consume exactly the `Record<string, unknown>` phase-inputs shape and have both the fixtures and the `05s` live-scan wrapper feed that identical shape. *Verify:* the live-scan export and the fixtures call the one pure-core signature with no adapter between them.
- **(Med) Conflating the two drop directions → prose-only false pass.** If the validator collapses the consumer-manifest check and the blueprint-key check into one assertion, the prose-only case can slip through. *Smallest fix:* two separate assertions emitting two distinct codes; the prose-only fixture asserts `BLUEPRINT_KEY_MISSING` specifically. *Verify:* prose-only `expected.json` pins the code, not just `FAIL`.
- **(Low) Interface change tripping a contract snapshot.** `contracts-verify.ts` contains no `produces` reference (grep clean, `.claude/workflow/scripts/contracts-verify.ts`), so the additive optional field should be inert there. *Smallest fix:* if `test-contracts-verify.ts` snapshots the `ProducesEntry` shape, update that expectation. *Verify:* `bun run framework:verify` green.
- **(Low) "Each blueprint routing the consumer" enumeration in the wrong layer.** Resolving which blueprints route a consumer is a filesystem/enumeration concern; doing it inside the pure core would make it untestable with synthetic data. *Smallest fix:* keep enumeration in the live-scan wrapper; the pure core receives the already-resolved routing set. *Verify:* pure core has no `fs`/registry imports.
- **(Low) Generated-registry and scope leakage.** The generated `skill-dependencies.yaml` must stay untouched (hand-edits are clobbered on `bun run generate:deps`), and no advisory/warn live scan may enter `framework:verify` in this leaf. *Verify:* diff touches only `contracts.ts`, `test-audit-technical-seo/SKILL.md`, the new validation module, the new hook tests/fixtures, `validation.md`, and `package.json`'s selftest line.

# Simpler Alternative

**Fold the check into `validate-handoff-schema.ts` instead of a new module.** That validator already imports `getSkillByName`, `getSkillInputs`, and `parseBlueprintPhases` (`.claude/hooks/validation/validate-handoff-schema.ts:15,22`), so the binding logic could physically live there with no new file.

*Rejected*, for the same reason the planning brief declined to overload `validate-skill-deps.ts`: `validate-handoff-schema.ts` runs **per handoff at spawn time** against one in-flight payload, whereas this gate is a **static, handoff-less cross-blueprint invariant**. There is no triggering write to hang it on, so it belongs in its own fixture-driven module — exactly the section-traceability execution model. Reusing that validator's *imports* (the data path) is right; reusing its *trigger* is wrong.

A genuinely smaller variant within the chosen design: declare only `schema-recommendations` in the producer block and prove the passing path with a synthetic bound fixture rather than also adding a `meta-mapping` entry. *Rejected* because the seed protects the live `meta_mapping_path` edge from regression and a positive control over a *real* wired input is the cheapest guard against an over-firing gate — worth the one extra produces entry.

# Checklist

### A. Producer contract + declaration
- [ ] Add `consumers?: { skill: string; input: string }[]` to `ProducesEntry` (`.claude/hooks/types/contracts.ts:29-34`); strict typing, no untyped maps, no boolean marker.
- [ ] Add the first `produces:` block to `test-audit-technical-seo/SKILL.md` frontmatter (today prose-only at `:6`) with the `schema-recommendations` → `dev-build-astro:schema_recommendations_path` and `meta-mapping` → `dev-build-astro:meta_mapping_path` bindings.
- [ ] Leave generated `skill-dependencies.yaml` untouched; note deferred generator-preserve-list follow-up in the plan.

### B. Validator module
- [ ] Create `.claude/hooks/validation/validate-deliverable-binding.ts` with a pure `checkDeliverableBindings(input)` returning structured `{ violations }`, no filesystem reads.
- [ ] Emit `CONSUMER_INPUT_UNDECLARED` (consumer manifest lacks the input) and `BLUEPRINT_KEY_MISSING` (typed routing key absent) as distinct codes; match the typed `inputs` key, never a prose substring (`.claude/workflow/orchestrator/input-manifest.md:16`).
- [ ] Violation message names producer + deliverable + consumer + expected input + blueprint/phase.
- [ ] Add exported `scanLiveDeliverableBindings()` that gathers via the registry + `parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts:106`) and calls the pure core; do **not** register it in `framework:verify`.
- [ ] `bun run hooks:typecheck` passes.

### C. Fixtures + self-test wiring
- [ ] Add `.claude/hooks/tests/fixtures/deliverable-binding/` with unbound / bound / prose-only cases; bound vs unbound differ only by the typed key, prose present in both.
- [ ] Add `.claude/hooks/tests/test-deliverable-binding.ts`: unbound → FIRES `BLUEPRINT_KEY_MISSING`; prose-only → FIRES `BLUEPRINT_KEY_MISSING`; bound → PASSES incl. `meta-mapping` positive control.
- [ ] Add the parser-preservation assertion (registry parse keeps `produces[*].consumers`), mirroring section-traceability's `assert_hook_parse`.
- [ ] Append the test to the `hooks:selftest` chain (`package.json:8`); confirm it runs under `hooks:verify` → `framework:verify` (`package.json:68,50`); no new top-level `test:*` script.

### D. Documentation
- [ ] Add a producer-deliverable binding row to `.claude/docs/validation.md` near `:33-42`, noting staged registration (fixture-enforced now, live-enforced at `05s`).

### E. Verification + preservation
- [ ] No leaf-01-owned file touched (`dev-build-astro/SKILL.md`, three website blueprints, `seo-structured-data.md`) — `files_disjoint` preserved.
- [ ] `bun run hooks:typecheck`, `bun run hooks:selftest`, `bun run framework:verify` all green; no live blueprint scan firing in this leaf.

## Rebuttal Addendum

Codex's independent position and mine converged on the same spine before either rebuttal: approve the gate; carry the binding on `produces[]`/`ProducesEntry`; presence of a `consumers` entry is the development-feeding marker (no `feeds_development` boolean); a pure cross-file core plus a separately-exported live-scan wrapper this leaf does **not** register in `framework:verify`; reuse `parseBlueprintPhases` rather than grepping blueprint prose; a two-sided check (consumer manifest + blueprint typed key); fixtures-only here with the live FIRE/PASS proof deferred to `05s`; `skill-dependencies.yaml` left untouched; and documentation in `validation.md`. I am not relitigating any of that. Three differences are worth adjudicating; on two I move to Codex, on one I hold and pull Codex onto my shape.

**1. Fixture style — Codex's hedge was better grounded than my commitment; concede, and it retires my own top risk.**
My independent position committed the fixtures to the section-traceability `expected.json` runner model. Codex instead left it open — a fixtures dir "or a small temp-tree builder if that matches the nearby test style." Grounding the *actual* hooks-layer convention resolves that "if" to **true**, against me. The two nearest siblings — the test for the very validator mine is modelled on, and the test for the parser my live scan reuses — are both inline `test(name, fn)` harnesses that write synthetic markdown into a temp tree, run the *real* validator/parser over it, and clean up: synthetic invariant `.md` files written under a synthetic workspace then validated (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`), and a synthetic blueprint written into a synthetic workspace then run through the real `parseBlueprintPhases` by name (`.claude/hooks/tests/test-phase-actor.ts`). There is no generic `expected.json` fixture-runner anywhere under `.claude/hooks/tests/`; that pattern lives under a *skill* folder, which is exactly why I reached for it and why it was the wrong reach. I withdraw the `expected.json` / `deliverable-binding/` fixture-dir shape in favour of Codex's temp-tree builder.

This is not cosmetic: it directly kills the Med risk I flagged myself — fixture-shape drift from real `parseBlueprintPhases` output (`.claude/hooks/infrastructure/phase-actor.ts:36`). My "feed hand-shaped `Record<string, unknown>` records to the pure core" path leaves the real parser un-exercised in the fixture, which is precisely where that drift hides. The merged direction keeps the pure core (Codex and I both want it) but has the *driver* write synthetic blueprint markdown into a synthetic workspace and run the **real** `parseBlueprintPhases`, then feed that real parsed output into the core (`.claude/hooks/tests/test-phase-actor.ts`) — so the unbound / bound / prose-only cases differ only by the typed phase-input key, proven against the real parser rather than a hand-shaped stand-in. The mechanical reason this is the right vehicle: `parseBlueprintPhases` resolves blueprints by name from the active workspace, so a temp synthetic-workspace blueprint is its natural input and free-floating records are not (`.claude/hooks/tests/test-phase-actor.ts`).

**2. Violation discriminator — hold; the host convention is per-mode named codes, not one "failure kind" field.**
Codex's checklist models a violation with a single "failure kind" field; I emit two distinct top-level codes, `CONSUMER_INPUT_UNDECLARED` and `BLUEPRINT_KEY_MISSING`. The nearby validation-test convention settles this in my favour: the sibling validator's tests assert on **per-mode named string codes** — `INV_MISSING_ACTIVE_REF`, `INV_DECLARATION_OUT_OF_WORKSPACE`, `INV_DECLARATION_NOT_FOUND`, `INV_UNSUPPORTED_RECIPE_KIND` — each pinned individually (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`). The prose-only regression fixture only has teeth if it pins the *specific* code (`BLUEPRINT_KEY_MISSING`), the way that sibling pins `INV_MISSING_ACTIVE_REF`; a single descriptive "kind" the test does not assert on would let the prose-only case pass for the wrong reason. Codex's "failure kind" is compatible — but it must surface as the asserted top-level named code, two of them, one per drop direction.

**3. Naming and the binding type — concede both to Codex; neither is mine to keep on authorship.**
Codex names the module `validate-producer-consumer-bindings.ts` and names the binding interface `ProducesConsumerBinding`; I used `validate-deliverable-binding.ts` and an inline `{ skill; input }[]`. On the interface Codex fits the host better: `contracts.ts` defines its structured entries as **named interfaces** (`ProducesEntry` itself), and the validator must import the binding type by name, so a named `ProducesConsumerBinding` is the host-consistent choice over my inline object — concede (`.claude/hooks/types/contracts.ts:29-34`). On the module name, both follow the `validate-*.ts` convention and either survives; Codex's reads marginally clearer about *which relation* is checked, so I defer the file name to synthesis with a slight lean to Codex rather than privilege my own on authorship.

Net: converge with Codex on the fixture vehicle (temp-tree builder over the real parser), the named binding interface, and softly the module name; hold the two-distinct-named-codes shape and pull Codex's "failure kind" onto it. No new fork for the user — every difference is a host-grounded cosmetic or a strict refinement, not a decision with divergent consequences.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Initial independent implementation position written against the approved `planning/plan.md`. Grounded the execution path on live surfaces: the registry blind-cast parse (`skill-registry.ts:152`) makes the `consumers` field free of any parser change; `parseBlueprintPhases` (`phase-actor.ts:106`) and `getSkillInputs` are the existing reuse points (already imported together by `validate-handoff-schema.ts:15,22`); `contracts-verify.ts` carries no `produces` coupling. Recommended a pure cross-file core behind one signature shared by the leaf-02 fixtures and the `05s` live-scan export, with fixtures + driver in `.claude/hooks/tests/` wired into `hooks:selftest` (reconciling the brief's hooks-layer wiring with the section-traceability execution model).
- Rebuttal addendum written against Codex's independent position. Grounded the fixture-style fork on the real hooks-layer convention: the two nearest siblings (`test-validate-handoff-schema-invariants.ts`, `test-phase-actor.ts`) are inline `test()` harnesses writing synthetic markdown into a temp tree and running the real validator/parser with cleanup — no `expected.json` runner exists under `.claude/hooks/tests/`. Conceded the temp-tree builder over my section-traceability fixture-dir (which also retires my Med fixture-drift risk by exercising the real `parseBlueprintPhases`) and the named `ProducesConsumerBinding` interface; held two distinct named codes (`CONSUMER_INPUT_UNDECLARED` / `BLUEPRINT_KEY_MISSING`) over Codex's single "failure kind" field, grounded in the sibling validator's per-mode `INV_*` code convention.

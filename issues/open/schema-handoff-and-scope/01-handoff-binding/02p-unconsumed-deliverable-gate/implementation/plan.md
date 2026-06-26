# Implementation Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `01-handoff-binding`
Issue root: `issues/open/schema-handoff-and-scope/01-handoff-binding/02p-unconsumed-deliverable-gate/`

## Inherited Intent Snapshot

Requested change: Build the producer→consumer deliverable-binding gate decided in `planning/plan.md` — a machine-readable binding on the producer contract plus a pure cross-file validator that fails when a development-feeding deliverable has no typed consumer input key in the routing blueprint.
Execution outcome sought: The systemic "produced-but-never-consumed" bug becomes catchable. The gate fires on the unbound `schema-recommendations` case (as a fixture) and passes on a bound case, with the live-repo proof staged to leaf `05s`.
Why this implementation matters now: The development-feeding promise is prose only today (`test-audit-technical-seo/SKILL.md:6`); nothing enforces it, which is exactly how the `schema-recommendations` drop passed every gate silently.
Constraints and exclusions: Detection only — no auto-wiring, no skill mutation beyond the producer declaration. Framework-only. Fixtures-only in this leaf; no leaf-01-owned file touched; no blocking live scan in `framework:verify`. Generated `skill-dependencies.yaml` untouched.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf adds exactly one optional contract field, one first `produces:` block, one pure validator module, one hooks-layer test, and one doc row — no parallel registry, no per-write hook, no new top-level package script.
Execution trigger: Implementation synthesis complete and approved; both implementation consultant files carry substantive positions plus rebuttals.

## Implementation Scope

Framework validation-layer surfaces plus the smallest producer-side declaration the gate reads. Named-surface inventory:

- `.claude/hooks/types/contracts.ts` — add a named `ProducesConsumerBinding` interface and an optional `consumers?: ProducesConsumerBinding[]` field on `ProducesEntry` (`:29-34`).
- `.claude/skills/test-audit-technical-seo/SKILL.md` — add the producer's **first** `produces:` block (today only `kit:` at `:104`).
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — new pure cross-file validator module plus a separately-exported, unregistered live-scan wrapper.
- `.claude/hooks/tests/test-producer-consumer-bindings.ts` — new inline-`test()` driver building a temp synthetic-workspace blueprint and running it through the real `parseBlueprintPhases`.
- `package.json` — append the new test to the `hooks:selftest` chain (`:8`).
- `.claude/docs/validation.md` — register the gate (`:33-42`) with its staged-registration note.

## Non-Goals

- No auto-wiring of bindings and no skill mutation beyond adding the producer `produces:` block — detection only.
- No edit to any leaf-01-owned file: `dev-build-astro/SKILL.md`, the three website blueprints, `seo-structured-data.md`. The live `schema_recommendations_path` consumer edge belongs to leaf `01p-consumer-input-binding`.
- No schema-content conformance checking — that is leaf `04s-multi-scope-conformance`.
- No blocking live-repo scan wired into `framework:verify` here — the live FIRE/PASS proof belongs to integration leaf `05s-cross-scope-build-verify`.
- No hand-edit of the generated `skill-dependencies.yaml`; no new top-level `test:*` package script.

## Deliverables

1. A named `ProducesConsumerBinding { skill: string; input: string }` interface and an optional `consumers?: ProducesConsumerBinding[]` field on `ProducesEntry`; binding-presence is the development-feeding marker (no boolean).
2. The first `produces:` block on `test-audit-technical-seo` declaring the `schema-recommendations` (negative control) and `meta-mapping` (positive control) bindings.
3. A pure validator core `checkProducerConsumerBindings(input)` returning structured violations with two distinct codes — `CONSUMER_INPUT_UNDECLARED` and `BLUEPRINT_KEY_MISSING` — and a separately-exported `scanLiveProducerConsumerBindings()` live-scan wrapper that is **not** registered in `framework:verify`.
4. An inline-`test()` driver that builds a temp synthetic-workspace blueprint, parses it through the real `parseBlueprintPhases`, and feeds that real parsed output to the pure core; cases unbound→FIRES, bound→PASSES, prose-only→FIRES, plus a registry parser-preservation assertion. Wired into `hooks:selftest`.
5. A gate row in `.claude/docs/validation.md` documenting staged registration (fixture-enforced now, live-enforced at `05s`).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **(Med) Fixture not exercising the real parser → drift to `05s`.** A hand-shaped `Record<string, unknown>` fixture leaves the real `parseBlueprintPhases` un-exercised, so the gate could pass fixtures yet mis-handle real blueprints at `05s`. *Smallest fix:* the driver writes synthetic blueprint markdown into a temp synthetic workspace and runs the **real** `parseBlueprintPhases(blueprintName)` by name (`.claude/hooks/infrastructure/phase-actor.ts:106`), then feeds that output to the pure core — the `writeSyntheticWorkspaceBlueprint` pattern at `.claude/hooks/tests/test-phase-actor.ts:135`. *Verify:* the test imports and calls the real parser; the pure core's routing-input parameter is typed exactly `Record<string, unknown>` (`phase-actor.ts:36`).
- **(Med) Collapsing the two drop directions → prose-only false pass.** If the validator merges the consumer-manifest check and the blueprint-key check, the prose-only case slips through. *Smallest fix:* two independent assertions emitting two distinct top-level codes; the prose-only case asserts `BLUEPRINT_KEY_MISSING` specifically, mirroring how the sibling test pins a named code (`.claude/hooks/tests/test-validate-handoff-schema-invariants.ts:34-36`). *Verify:* the prose-only case asserts the exact code, not merely "a violation."
- **(Low) Additive interface field tripping a contract snapshot.** `contracts-verify.ts` carries no `produces` reference, so an additive optional field should be inert. *Smallest fix:* if `test-contracts-verify.ts` snapshots `ProducesEntry`, update that expectation. *Verify:* `bun run framework:verify` green.
- **(Low) Blueprint-routing enumeration in the wrong layer.** Resolving which blueprints route a consumer is a filesystem concern; doing it inside the pure core makes it untestable with synthetic input. *Smallest fix:* keep enumeration in the live-scan wrapper; the pure core receives the already-resolved routing set. *Verify:* the pure core has no `fs`/registry imports.
- **(Low) Generated-registry / scope leakage.** `skill-dependencies.yaml` must stay untouched (hand-edits are clobbered on `bun run generate:deps`) and no live scan may enter `framework:verify` this leaf. *Verify:* the diff touches only `contracts.ts`, `test-audit-technical-seo/SKILL.md`, the new validator, the new test, `validation.md`, and `package.json`'s selftest line.

## Ordered Execution Structure

### Step 1 — Extend the producer contract (pure type change)
- In `.claude/hooks/types/contracts.ts`, add a named interface above or beside `ProducesEntry` (matching the file's named-`export interface` convention, `:1-42`):
  ```ts
  export interface ProducesConsumerBinding {
    skill: string;
    input: string;
  }
  ```
- Add `consumers?: ProducesConsumerBinding[];` to `ProducesEntry` (`:29-34`). Presence of a `consumers` entry **is** the development-feeding marker — no `feeds_development` boolean — keeping "marked feeding, no consumer named" unrepresentable.
- The field is additive and optional, so every `produces[]`-free skill is unaffected and the registry blind cast already preserves it (`.claude/hooks/infrastructure/skill-registry.ts:152`). No registry parser change.
- Run `bun run hooks:typecheck`.

### Step 2 — Add the producer's first `produces:` block
- In `.claude/skills/test-audit-technical-seo/SKILL.md` frontmatter (today prose-only at `:6`, deliverables exposed only via `kit:` at `:104`), add:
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
- `schema-recommendations` is the **negative control** (the edge stays unbound until leaf 01 lands `schema_recommendations_path`); `meta-mapping` is the **positive control** over a real, already-wired typed input (`.claude/skills/dev-build-astro/SKILL.md:49`, consumed at `:213`).
- Leave the generated `.claude/workflow/skill-dependencies.yaml` untouched; surfacing the field there is deferred follow-up (would also need the generator preserve-list widened, `.claude/workflow/scripts/generate-skill-deps.ts:76-84`).

### Step 3 — Author the pure validator module
- New file `.claude/hooks/validation/validate-producer-consumer-bindings.ts`.
- **Pure core** `checkProducerConsumerBindings(input)`:
  - Input: producer bindings (each `{ producerSkill, deliverableKey, consumers: ProducesConsumerBinding[] }`), a `consumerManifest` lookup (`skill → InputManifest`), and a `routingInputs` lookup (`consumerSkill → Array<{ blueprint; phase; inputs: Record<string, unknown> }>` — shaped exactly like `parseBlueprintPhases(...).inputs`, `phase-actor.ts:36`).
  - Performs **no filesystem reads**.
  - For each declared `{ skill, input }`, asserts two independent things with two distinct codes:
    - `CONSUMER_INPUT_UNDECLARED` — the consumer skill's input manifest does not declare `input` (the inverse **dead-key** drop).
    - `BLUEPRINT_KEY_MISSING` — `input` is not present as a typed key in the routed phase `inputs` of **each** blueprint routing that consumer (the current `schema-recommendations` drop). Match the typed key name in the `inputs` map, never a deliverable-name substring of blueprint prose (`.claude/workflow/orchestrator/input-manifest.md:16`).
  - Returns a purpose-built `{ violations: BindingViolation[] }`; each violation names producer skill + deliverable + consumer skill + expected input key + blueprint/phase. Do **not** reuse `validate-handoff-schema.ts`'s `{errors, warnings}` payload shape — that mixes handoff-time concerns; this is a static contract scan.
- **Live-scan wrapper** `scanLiveProducerConsumerBindings()`: a thin gather wrapper — enumerate `produces[]` entries carrying `consumers` from the registry, resolve consumer manifests via `getSkillInputs`, resolve routing via `parseBlueprintPhases` over the website blueprints, then call the pure core. **Export it but do not register it in `framework:verify`** — `05s` wires it as the blocking live scan.
- Run `bun run hooks:typecheck`.

### Step 4 — Fixtures + driving test in the hooks layer
- New file `.claude/hooks/tests/test-producer-consumer-bindings.ts`, following the inline-`test(name, fn)` harness convention (`test-phase-actor.ts:28`, `test-validate-handoff-schema-invariants.ts:12`), with `backupState`/`restoreState` and temp-tree cleanup.
- Build synthetic blueprints with a `writeSyntheticWorkspaceBlueprint`-style helper (`test-phase-actor.ts:135`) that writes a real blueprint markdown into a temp synthetic workspace, then resolve it through the **real** `parseBlueprintPhases('<synthetic-blueprint>')` by name (`:216`). Feed that real parsed `inputs` into the pure core. Three cases, differing **only** by the typed phase-input key (deliverable-name prose present in all so a name-grep implementation fails the unbound case):
  - **unbound** — routed phase `inputs` omits the typed key → FIRES `BLUEPRINT_KEY_MISSING`.
  - **bound** — routed phase `inputs` carries the typed key → PASSES (includes the `meta-mapping` positive control).
  - **prose-only** — deliverable name present in body prose, typed key absent → still FIRES `BLUEPRINT_KEY_MISSING` (pin the exact code).
- Add one **parser-preservation assertion**: read the real `test-audit-technical-seo` contract via the registry and assert `getSkillContract('test-audit-technical-seo').produces[*].consumers` survives the live parse (`skill-registry.ts:152`).
- Append `bun .claude/hooks/tests/test-producer-consumer-bindings.ts` to the `hooks:selftest` `&&` chain (`package.json:8`) so it runs under `hooks:verify` → `framework:verify` (`package.json:68,50`). No new top-level `test:*` script.

### Step 5 — Document the gate
- Add a row to `.claude/docs/validation.md` near the gate registry (`:33-42`) describing the producer→consumer binding validator and its **staged registration**: fixture-enforced in this leaf, live-enforced at `05s`.

### Step 6 — Verify and preserve series boundaries
- `bun run hooks:typecheck`, `bun run hooks:selftest`, and `bun run framework:verify` green.
- Confirm no leaf-01-owned file was touched (`dev-build-astro/SKILL.md`, the three website blueprints, `seo-structured-data.md`), preserving `files_disjoint`.

## Review Addendum

QA review completed for the implementation worktree. No blocking findings found.

Verified directly:
- `bun run hooks:typecheck` passed.
- `bun .claude/hooks/tests/test-producer-consumer-bindings.ts` passed 5/5.
- `bun run contracts:verify` passed, with the pre-existing backlink `outputs_written` warnings only.
- `scanLiveProducerConsumerBindings()` is exported but only referenced by its own module export; it is not wired into `framework:verify`.
- No content diff touches `dev-build-astro/SKILL.md`, the website blueprints, or `seo-structured-data.md` (the last path is not tracked in this checkout).

Accepted from implementer evidence:
- `bun run hooks:selftest` passed.
- `bun run framework:verify` passed with the same pre-existing contracts warnings.

Scope note: `.claude/workflow/skill-dependencies.yaml` changed only as generated output from `bun run generate:deps` after the producer `produces:` entries were added. This is legitimate generated-output drift required by `contracts:verify`, not an overscope finding.

## Regression Checklist

- [x] `bun run hooks:typecheck` passes (additive optional field, named interface).
- [x] `bun run hooks:selftest` passes including the new `test-producer-consumer-bindings.ts`.
- [x] `bun run framework:verify` is green; no live blueprint scan fires this leaf.
- [x] unbound fixture FIRES `BLUEPRINT_KEY_MISSING`; bound fixture PASSES; prose-only fixture FIRES `BLUEPRINT_KEY_MISSING` (exact code pinned).
- [x] `meta-mapping` positive control PASSES on the bound fixture.
- [x] Registry parse preserves `produces[*].consumers` (`getSkillContract` assertion).
- [x] Pure core has no `fs`/registry imports; routing enumeration lives only in the live-scan wrapper.
- [x] No leaf-01-owned file touched (`dev-build-astro/SKILL.md`, three website blueprints, `seo-structured-data.md`) — `files_disjoint` preserved (`SERIES.md:15`).
- [x] Generated `skill-dependencies.yaml` refreshed by `bun run generate:deps` because `contracts:verify` requires current producer-output metadata; no new top-level `test:*` package script.
- [x] `scanLiveProducerConsumerBindings()` exported but not invoked from `framework:verify`.

## Rollout Notes

No runtime behavior change for existing skills: the contract field is optional and additive, and the only declaration added is on `test-audit-technical-seo`. Enforcement is fixture-only this leaf; the live scan is dormant (exported, unregistered) until leaf `05s` wires it. Coordination point — not a blocking dependency — is the exact key string `schema_recommendations_path`, which leaf 01 lands on `dev-build-astro` and the blueprint `inputs:`→`handoff.inputs` surface; the fixtures stand alone and prove gate behavior without leaf 01.

## Done Means

The producer→consumer binding validator exists as a pure cross-file module with a dormant exported live-scan entry point; `test-audit-technical-seo` declares its first `produces:` block with the two bindings; the hooks-layer test proves FIRE on unbound and prose-only synthetic blueprints (through the real parser) and PASS on a bound blueprint including the `meta-mapping` positive control; the gate is documented with staged registration; and `bun run framework:verify` is green with no leaf-01-owned file touched.

## Addendum Log

- Scaffold created during series materialization from parent seed `issues/open/fix-upgrade-schema.md`.
- Implementation synthesis merged both consultant independent positions plus both rebuttal addendums into this execution brief. Both consultants converged on the full spine before rebuttal; the three adjudicated differences resolved on host-codebase evidence with no surviving user fork: (1) **fixture vehicle** → temp synthetic-workspace blueprint run through the real `parseBlueprintPhases`, fixtures+driver under `.claude/hooks/tests/` wired to `hooks:selftest` (Claude conceded its `expected.json`/section-traceability model; grounded by `test-phase-actor.ts:135,216` and the absence of any `expected.json` runner under `.claude/hooks/tests/`, with `test:section-traceability` being a skill-folder script at `package.json:38,50`); (2) **violation discriminator** → two distinct top-level named codes `CONSUMER_INPUT_UNDECLARED`/`BLUEPRINT_KEY_MISSING` with a purpose-built result type (both sides converged: Codex conceded the codes, Claude held the two-named-code shape; grounded by `test-validate-handoff-schema-invariants.ts:34-36`); (3) **naming + binding type** → named `ProducesConsumerBinding` interface and module `validate-producer-consumer-bindings.ts` (Claude conceded both, deferring the module name to synthesis; grounded by the named-`export interface` convention at `contracts.ts:1-42`). Re-confirmed the load-bearing contracts on live surfaces: registry blind cast (`skill-registry.ts:152`), `ProducesEntry` shape (`contracts.ts:29-34`), `parseBlueprintPhases` by-name + `inputs: Record<string, unknown>` (`phase-actor.ts:106,36`), and the selftest→verify chain (`package.json:8,68,50`).
- Mandatory QA review completed with no blocking findings; the only plan divergence is generated `skill-dependencies.yaml` refresh required by `contracts:verify` after adding producer outputs.

## Grounding Anchors

- .claude/hooks/types/contracts.ts
- .claude/hooks/infrastructure/skill-registry.ts
- .claude/hooks/infrastructure/phase-actor.ts
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/hooks/tests/test-phase-actor.ts
- .claude/hooks/tests/test-validate-handoff-schema-invariants.ts
- .claude/skills/test-audit-technical-seo/SKILL.md
- .claude/skills/dev-build-astro/SKILL.md
- .claude/workflow/orchestrator/input-manifest.md
- .claude/workflow/scripts/generate-skill-deps.ts
- .claude/docs/validation.md
- package.json

## Doc/Code Tensions

- `ProducesEntry` (`contracts.ts:29-34`) carries no consumer-binding field today — confirmed; this leaf adds the optional named `ProducesConsumerBinding[]` field, matching the file's named-`export interface` convention (`:1-42`).
- The registry reads `produces` via a blind cast (`skill-registry.ts:152`) — confirmed; a nested `consumers:` array rides the cast through with no parser change.
- No `expected.json` fixture-runner exists under `.claude/hooks/tests/`; the nearby hooks-layer convention is an inline `test()` harness writing synthetic markdown into a temp tree and running the real validator/parser with cleanup (`test-phase-actor.ts:28,135,216`, `test-validate-handoff-schema-invariants.ts:12`) — confirmed; `test:section-traceability` is a skill-folder top-level package script (`package.json:38,50`), so the gate's driver appends to `hooks:selftest` instead.
- `parseBlueprintPhases` resolves blueprints **by name** from the active workspace and returns `inputs?: Record<string, unknown>` (`phase-actor.ts:106,36`) — confirmed; the fixture vehicle is a temp synthetic-workspace blueprint run through the real parser, and the pure core consumes that exact shape.
- The host test convention asserts on **specific named codes** (`test-validate-handoff-schema-invariants.ts:34-36`) — confirmed; the prose-only fixture must pin `BLUEPRINT_KEY_MISSING`, so the two-distinct-named-code shape is the host-fitting choice over a single descriptive "failure kind" field.
- The gate must match a typed `handoff.inputs` key, not a deliverable-name prose substring (`input-manifest.md:16`) — confirmed; carried from planning, unchanged.
- The plan said generated `.claude/workflow/skill-dependencies.yaml` should stay untouched, but live `contracts:verify` now requires the generated dependency map to include the new `meta-mapping` and `schema-recommendations` producer entries after the `produces:` block is added. QA accepts the refreshed generated file as legitimate generated-output drift, not a hand-edit or scope leak.

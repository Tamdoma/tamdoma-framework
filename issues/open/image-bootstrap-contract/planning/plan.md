# Planning Brief

Seed: `issues/open/image-bootstrap-contract.md`
Issue root: `issues/open/image-bootstrap-contract/`
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Repair the systemic contract seam between the `satellite-network` blueprint's upstream phases and the `per-site-image-bootstrap` phase (skill `design-bootstrap-image-slots`) so the phase runs on producer outputs without a hand-built bridge.
- Outcome sought: Every future satellite-network run reaches and clears image-bootstrap for all advertised site types; contract mismatches are caught by handoff/phase-input validation, not runtime throws.
- Why this matters now: A live network build is parked at this seam behind a run-local adapter; every future network hits the same wall.
- Constraints and exclusions: No run-local adapter encoded as the fix; image-bootstrap stays deterministic and offline; no silent widening of the slot-rules enum; fix lives at the contract layer, not in per-site deliverable reshaping.
- Decision trigger: The contract's source of truth is operator-locked to the blueprint's wired producers — the consumer adapts to them. Planning is now synthesized against that locked direction; the remaining gate is operator approval.

## Observed Symptom

`per-site-image-bootstrap` cannot consume the outputs of the phases that precede it in the `satellite-network` blueprint. Four concrete failures, in the order the runtime hits them:

1. **Persona fields absent from the wired producer.** `buildImageModel` reads `persona.id`, `persona.niche`, and `persona.geography.slug`, but the wired persona producer (`arch-define-entity`) emits `persona_id`, `business_name`, `brand_archetype`, and five other fields — no `id`, no `niche`, no `geography`. `persona.geography.slug` throws a TypeError before any other failure is reached.
2. **Design tokens wrong type and shape.** `load-model.mjs` reads all inputs with `readJson` and `assertChosenDesignSystemShape` requires `chosen_ds_slug` plus flat `tokens.colors.{primary,secondary,accent,surface}`, halting with `DESIGN_TOKEN_SCHEMA_DRIFT` otherwise. The blueprint's design phase (`design-create-design-system`) emits a YAML token file with none of that top-level shape.
3. **Design tokens not internally uniform.** The design phase has no enforced output schema (no `schemas/` dir, empty `scripts/` dir); its SLIM template nests colors under `primitive.colors.brand.primary.{50..950}` scales, and the seed reports at least three structurally different layouts across skill versions and site types.
4. **Anatomy is the wrong container with out-of-enum page kinds.** `buildImageModel` calls `inputs.anatomy.pages.map(...)` and indexes `slotRules.rules[page.page_kind]`. The schema-discovery producer (`arch-discover-page-schema`) emits `pages` as an object keyed by slug, and its 14-kind `page_kind` enum is a strict superset of the consumer's 11-kind `leaf4PageKinds`: `question_detail`, `topic_cluster`, and `geo_cluster` have no slot rule, so the model builder dereferences `undefined` and throws.

## Expected Behavior

Each phase hands the next phase artifacts satisfying the next skill's declared input contract. The consumer skill's runtime input requirements, the blueprint's phase-input map, and the producer skills' actual output shapes agree. `per-site-image-bootstrap` loads persona, page-schema, and design-token inputs and produces image slots for any site the blueprint legitimately supports, with no per-run manual adapter, and any future drift fails at validation time with a named contract error.

## Scope

- Adapt `design-bootstrap-image-slots` (input manifest, targeted-subroutine manifests, loader, model builder, tests) to natively consume all four wired inputs: the real persona shape, schema-discovery's `schema.json` as the page inventory, the satellite token YAML, and a resolved `geography` scalar. The chosen-ds JSON input is retired; no other blueprint wires this skill.
- Correct `phase-input-map.json`'s `per-site-image-bootstrap` entry and add a typed handoff-input builder that composes the phase's inputs, including the geography scalar.
- Pin the generative design skill's satellite-lane token output with an enforced workspace-owned schema plus a shared parse/validate/project helper, gate-enforced at the producer.
- Establish `arch-discover-page-schema/schema.schema.json`'s 14-kind `page_kind` enum as the single taxonomy authority; extend slot rules and prompt subjects with deliberate entries for `question_detail`, `topic_cluster`, and `geo_cluster`; parity-test every existing mirror against the authority.
- Correct the blueprint contract rows so the image phase's documented dependencies name the real producer artifacts.

## Non-Goals

- The run-local deterministic adapter bridging the current network's sites; it is a workaround, not the durable repair.
- Hand-normalization of any existing network's token or schema deliverables.
- Raster generation, image APIs, external fonts, or model-emitted SVG in image-bootstrap.
- A sanctioned transform phase or standalone projection artifact between design and image-bootstrap (operator-rejected in favor of adapting the consumer).
- Re-wiring the blueprint to `design-pick-from-pool` / `arch-differentiate-satellite-anatomy` (operator-rejected; those skills stay unwired and unchanged).
- Binding the token schema to non-satellite `design-create-design-system` emissions (website workspace and operator-tooling lanes keep SLIM flexibility).
- Tightening `chosen-ds.schema.json`'s loose `tokens` typing — with the chosen-ds input retired from the satellite lane and `design-pick-from-pool` wired by no blueprint, that seam leaves this issue's scope.
- A generic file-content validation feature in `validate-handoff-schema.ts`; artifact shape is enforced at producer gates and the consumer loader, not by widening the handoff validator.
- A new shared page-kind list artifact; the producer enum is the authority and existing mirrors are parity-tested against it.

## Deliverables

- The adapted input contract for `design-bootstrap-image-slots`: `persona_path`, `page_schema_path`, `design_tokens_path`, `geography` (string scalar), `output_path` — encoded in `SKILL.md`, both targeted-subroutine manifests, `run-bootstrap.mjs`, and enforced in `load-model.mjs` / `build-image-model.mjs`.
- A corrected `per-site-image-bootstrap` entry in `phase-input-map.json` (persona, page schema, tokens) plus a typed image-bootstrap handoff-input builder in `orchestrator-wrapper.ts` that projects the site's `target_city` from validated network config into `geography`.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json` — the satellite-lane token contract — and one pure parse/validate/project helper module under `.claude/workspaces/seo/satellite-network/lib/`, imported by both the producer gate and the consumer loader.
- A `design-create-design-system/verification-gates.json` gate scoped to `per-site-design-system` that validates emitted `tokens.yaml` and halts with `SATELLITE_TOKEN_SCHEMA_DRIFT`, with pass/malformed/missing-path/invalid-color fixtures.
- Producer-enum taxonomy authority: full-schema validation of the page-schema artifact at the loader (`PAGE_SCHEMA_DRIFT` halt), slot-rule and prompt-subject entries for the three new kinds, and parity tests comparing every existing mirror to `schema.schema.json`'s enum.
- Corrected blueprint contract rows naming the image phase's real data dependencies; rewritten consumer test fixtures shaped like the wired producers.

## Inputs Reviewed

- Seed report `issues/open/image-bootstrap-contract.md` (imported; also lifecycle `seed_path`).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus two rebuttal rounds each (round 2 operator-requested).
- Live consumer surfaces: `load-model.mjs`, `build-image-model.mjs`, `page-kind-slot-rules.json`, `prompt-components.json`, `design-bootstrap-image-slots/SKILL.md`, targeted subroutines, `pipeline-contract.test.js`.
- Live producer surfaces: `design-create-design-system` (SKILL.md, `kit/pattern-tokens-template.yaml`), `arch-discover-page-schema/schema.schema.json`, `arch-define-entity` (generator, `persona.schema.json`), `design-pick-from-pool/schemas/chosen-ds.schema.json`.
- Wiring and enforcement surfaces: `satellite-network.md` blueprint, `phase-input-map.json`, `orchestrator-wrapper.ts`, `phase-precondition.ts`, `handoff-resolver.ts`, `validate-handoff-schema.ts`, `posttool-skill.ts`, workspace `schemas/` and `lib/` homes.

## Findings

- All four contract breaks reproduce on live code surfaces (see Observed Symptom). The persona break was discovered during Claude's independent grounding pass and confirmed by Codex; it fires first at runtime.
- The blueprint wires **no anatomy phase at all**. The consumer was authored against `arch-differentiate-satellite-anatomy` ("Leaf 4") and `design-pick-from-pool` ("Leaf 7") — both exist in-repo but are absent from the blueprint phase list.
- `assertAnatomyCompatible` compares only `_schema_version` strings; schema-discovery output coincidentally declares `0.1.0`, so the version gate passes for the wrong artifact type. Full-schema validation retires this failure class entirely.
- `phase-input-map.json` is not a validation surface: `orchestrator-wrapper.ts` reads it only to hash canonical paths for rerun decisions in `phase-precondition.ts`. Artifact-shape checks belong to producer gates and the consumer loader.
- `handoff-resolver.ts` can obtain scalar values only from phase inputs, an existing handoff, or an overlay/dependency source; no geography entry exists in `skill-dependencies.yaml`. Geography composition therefore needs an explicit typed builder in `orchestrator-wrapper.ts` (precedent: `buildDevBuildAstroHandoffInputs`).
- `niche` has exactly one consumer read — the seed expression — and the network config carries no persona-niche field (only `niche_stopwords_override`). `persona_id` already hashes niche, geography, site type, seed, archetype, and temperament at generation time, so seeding from `persona_id` preserves determinism inputs without a niche carrier.
- The pinned token paths (`meta.name`, `primitive.colors.brand.{primary,secondary,accent}.500`, `semantic.colors.light.surface.base`) all exist in the current SLIM template; the schema pins an existing shape rather than imposing a new one.
- `ajv` (^8.20.0) plus `ajv-formats` are already project dependencies; full JSON-Schema validation at the loader adds no new machinery. `js-yaml` is likewise an existing dependency with shared-library precedent.
- Cross-skill import precedents confirm the workspace as the satellite contract home: `test-audit-satellite-network/scripts/audit-core.ts` imports `satellite-network/lib/origin.ts`, and `dev-cf-pages-deploy/scripts/libraries/ledger.ts` imports the workspace `ledger.schema.json`. No precedent exists for one skill importing from a peer skill's `schemas/` folder. The workspace `schemas/` home already carries six satellite contract schemas.
- The network config schema requires per-site `target_city` — the authoritative source for the geography scalar, and the same composition source that feeds persona generation.

## Judge Synthesis

Both consultants agreed from their independent positions onward on: adapting all four inputs (persona closure mandatory), renamed honest input keys, retiring chosen-ds, full boundary validation posture, a phase-scoped producer gate for tokens, the three new slot topologies, and the enforcement-lane assignment (handoff validator proves keys/types/paths; producer gates and the loader prove artifact shape; the phase-input map only drives rerun hashing). Rebuttal round 1 converged the remaining substance: producer-enum taxonomy authority (Claude withdrew its shared-list proposal), the single geography scalar with niche dropped (Claude withdrew its whole-config input), the `image-bootstrap:v2` seed respec, sorted page projection, and full-schema page validation over discriminator checks (Claude conceded in round 2).

One fork survived to synthesis, created by the round-2 crossover: **token schema and helper placement**. Claude settled on producer-local `design-create-design-system/schemas/`; Codex settled on workspace-owned schema plus an unconditional helper under `satellite-network/lib/`. Judged on host-codebase fit, Codex's placement wins on verified evidence:

1. The contract binds only the satellite lane of a multi-lane producer. The workspace `schemas/` home is the established location for satellite-lane contracts (six schemas live there today); the chosen-ds precedent Claude cited binds all emissions of its skill, which is not this case.
2. The shared helper must be importable by both the producer's gate script and the consumer's loader. Skill-to-workspace imports have two live precedents (`audit-core.ts` → `lib/origin.ts`; `ledger.ts` → workspace schema). Skill-to-peer-skill imports have none.
3. Claude's colocation argument is symmetric: the gate script can import the workspace schema exactly as the loader does, and the gate registration in the producer's `verification-gates.json` keeps the binding discoverable from the skill. Claude's own DRY press — one shared validation surface, unconditional helper — is satisfied more completely by the workspace module than by consumer-imports-producer-schema.

Accepted tradeoff: the producer's satellite contract lives outside the producer's folder; mitigated by the gate registration pointing at the workspace schema.

## Decision

1. **Facet 1 — adapt the consumer across all four inputs.** Inputs become `persona_path`, `page_schema_path`, `design_tokens_path`, `geography` (string), `output_path`, applied to `SKILL.md`, both targeted subroutines, `run-bootstrap.mjs`, and the loader. The loader validates persona against `arch-define-entity/data/persona.schema.json`, the page schema fully against `arch-discover-page-schema/schema.schema.json` (halt `PAGE_SCHEMA_DRIFT`), and tokens via the shared satellite helper (halt vocabulary retained), then projects each into the existing internal model shapes. The model builder projects `persona_id` → id and `business_name` → brand name, keeps `brand_archetype`, takes geography from the scalar for prompt descriptors, drops niche, seeds from `persona_id | site_id | meta.name | image-bootstrap:v2`, and iterates `Object.entries(schema.pages)` sorted by slug with a named halt on any kind missing a slot rule. `leaf4PageKinds`, `assertLeaf4Coverage`, and `assertAnatomyCompatible` are removed, replaced by full-schema validation plus producer-enum equality checks.
2. **Facet 1 wiring.** `phase-input-map.json` hashes `01-persona/persona.json`, `02-schema/schema.json`, `05-design-system/tokens.yaml` (geography stays out of the rerun map: a geography change re-derives `persona_id` and invalidates through the persona artifact hash). A typed handoff-input builder beside `buildDevBuildAstroHandoffInputs` in `orchestrator-wrapper.ts` composes the three paths plus the `geography` scalar from the site's validated `target_city`. Blueprint contract rows are corrected to name these real dependencies; `PCC-SAT-022` remains a sequencing barrier only.
3. **Facet 2 — workspace-owned token contract, producer-gate enforced.** Schema at `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json` pinning `meta.name`, the three brand `.500` anchors, and `semantic.colors.light.surface.base`, with CSS-color-validity constraints on the four projected values. One pure parse/validate/project module under `.claude/workspaces/seo/satellite-network/lib/`, imported by the new `design-create-design-system` gate (scoped to `per-site-design-system`, halt `SATELLITE_TOKEN_SCHEMA_DRIFT`) and by `load-model.mjs`. Website and operator-tooling lanes stay outside the gate.
4. **Facet 3 — producer-enum taxonomy authority.** `schema.schema.json`'s 14-kind enum is the single authority. Slot rules and prompt subjects gain `question_detail: [hero, inline_1, og_card]`, `topic_cluster: [hero, og_card]`, `geo_cluster: [hero, og_card]` with subjects centered on an expert answer, a related-question topic hub, and a regional question hub. Parity tests in the satellite blueprint fixture lane compare the authority against `page-kind-anatomies.schema.json`, the cross-leaf fixture, slot-rule keys, and prompt-subject keys.

## Dependencies

- Facet 1's adapted loader defines the exact paths facet 2's schema pins and the taxonomy facet 3 covers; plan-internal order is 1 → 2 → 3, landed together as one contract repair.
- The shared token helper must exist before both its importers (producer gate, consumer loader); its module format must be loadable by both (the loader is Node-ESM `.mjs`; resolve the `.ts`-vs-`.mjs` choice for the helper at implementation planning).
- The handoff-input builder depends on the validated network-config read already used by `satellite-ledger.ts`.

## Detailed Checklist

**Workstream A — consumer contract (facet 1):**

- [ ] Rewrite `design-bootstrap-image-slots/SKILL.md` inputs to `persona_path`, `page_schema_path`, `design_tokens_path`, `geography`, `output_path`; retire `anatomy_path` and `chosen_design_system_path`; update frontmatter descriptions to name the real producers.
- [ ] Apply the same input contract to `subroutines/targeted/regenerate-manifest-only.md` and `regenerate-svg-only.md`; update `run-bootstrap.mjs`, CLI argument names, loader signatures, and missing-input error messages.
- [ ] `load-model.mjs`: validate persona against `arch-define-entity/data/persona.schema.json`; validate `page_schema_path` fully against `arch-discover-page-schema/schema.schema.json` with named `PAGE_SCHEMA_DRIFT` halt carrying ajv errors; YAML-load and validate tokens via the shared workspace helper; project all three into the existing internal shapes; remove `assertChosenDesignSystemShape`.
- [ ] `build-image-model.mjs`: project `persona_id`/`business_name`/`brand_archetype`; normalize the `geography` scalar for prompt-descriptor lookup; drop all `niche` reads; seed respec `persona_id | site_id | meta.name | image-bootstrap:v2`; sorted `Object.entries(schema.pages)` iteration with slug from key; named halt on page kind without slot rule; delete `leaf4PageKinds`, `assertLeaf4Coverage`, `assertAnatomyCompatible`.
- [ ] Use `meta.name` as the `design_system_slug` value so the manifest schema and downstream helper-prompt contract are preserved.

**Workstream B — wiring and composition (facet 1):**

- [ ] `phase-input-map.json`: `per-site-image-bootstrap` entry becomes `01-persona/persona.json`, `02-schema/schema.json`, `05-design-system/tokens.yaml`.
- [ ] Add a typed image-bootstrap handoff-input builder in `orchestrator-wrapper.ts` beside `buildDevBuildAstroHandoffInputs`, projecting the selected site's `target_city` from validated network config into `geography`; fixture-test the exact three paths plus scalar.
- [ ] Correct the blueprint contract rows: the image phase's dependency row names persona, page schema, tokens, and the geography scalar's foundation-config source; `PCC-SAT-022` stays sequencing-only.

**Workstream C — token contract (facet 2):**

- [ ] Author `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json`: required `meta.name`, `primitive.colors.brand.{primary,secondary,accent}.500`, `semantic.colors.light.surface.base`; CSS-color-validity constraints on the four projected values.
- [ ] Author the pure parse/validate/project token module under `.claude/workspaces/seo/satellite-network/lib/` (single ajv setup, error normalization, pinned-path projection to `{ colors: { primary, secondary, accent, surface } }` + identity); settle its module format for dual Node-ESM/gate consumption.
- [ ] Add `design-create-design-system/verification-gates.json` with a gate scoped to `per-site-design-system` whose script imports the helper and halts `SATELLITE_TOKEN_SCHEMA_DRIFT`; fixtures: passing, malformed YAML, missing pinned path, invalid CSS color.

**Workstream D — taxonomy (facet 3):**

- [ ] Extend `page-kind-slot-rules.json` and `prompt-components.json` with `question_detail` (`hero`, `inline_1`, `og_card`), `topic_cluster` (`hero`, `og_card`), `geo_cluster` (`hero`, `og_card`) and their prompt subjects.
- [ ] Extend the satellite blueprint fixture test to assert the producer enum equals `page-kind-anatomies.schema.json`'s kinds, the cross-leaf fixture, slot-rule keys, and prompt-subject keys.

**Workstream E — tests and verification:**

- [ ] Replace synthetic persona/chosen-ds/anatomy fixtures in `pipeline-contract.test.js` with wired-shape fixtures (producer-shaped persona, YAML tokens, keyed schema-discovery output) covering all four site types and all 14 page kinds.
- [ ] Negative fixtures: wrong artifact type, malformed YAML, token path drift, invalid color, unknown page kind, missing prompt subject — each halting with its named error before any output write.
- [ ] Determinism fixtures: identical inputs byte-identical; reordered `pages` object keys produce identical output.
- [ ] Regression: existing 11 kinds' slot topologies unchanged; manifest/helper/SVG parity tests pass; website and operator-tooling design runs stay outside the satellite gate; `design-pick-from-pool` and `arch-differentiate-satellite-anatomy` untouched.
- [ ] Run the image-bootstrap test suite, satellite blueprint fixture test, `bun run hooks:typecheck`, `bun run hooks:verify`, and full framework verification.

## Acceptance Criteria

- `per-site-image-bootstrap` runs to completion for every site type the satellite-network blueprint advertises, with no per-run manual input adapter.
- The consumer's declared inputs, the blueprint phase-input map, the handoff-input builder, and the upstream producers' outputs are mutually consistent; a mismatch is caught at a validation surface with a named error, never as an unnamed runtime throw.
- The generative design skill's satellite token output validates against the workspace schema; a structurally divergent or invalid-color token file fails at the producer gate.
- Schema-discovery cannot emit a page kind that image-bootstrap lacks: the producer enum is the single authority and every mirror is parity-tested against it.
- The persona seam is closed: the consumer reads only fields the wired producer emits, and the seed derives from `persona_id | site_id | meta.name | image-bootstrap:v2`.
- Re-running the blueprint on a fresh network reaches and clears image-bootstrap without reintroducing a bridge.

## Constraints And Exclusions

- Do not encode the run-local adapter or any one-network data fix as part of the systemic remedy.
- Preserve the deterministic, offline nature of image-bootstrap (no raster generation, image APIs, external fonts, or model-emitted SVG).
- Do not silently widen the image slot-rules enum; the three new entries are deliberate contract extensions with explicit slot sets and prompt subjects.
- Keep the fix at the contract layer; avoid reshaping individual site deliverables to paper over the seam.
- Keep `validate-handoff-schema.ts` unwidened; artifact shape belongs to producer gates and the consumer loader.

## Done Means

A fresh satellite-network run clears `per-site-image-bootstrap` for every advertised site type with contract agreement enforced at validation surfaces, and contract drift anywhere in the seam fails loudly at the responsible producer gate, handoff validation, or the consumer loader.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for the skill and workflow rows consulted (partial read: Skills section; remaining sections not needed for this seam).
- `.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs` - consumer input assertions (`assertChosenDesignSystemShape`, required input keys).
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs` - `leaf4PageKinds`, `pages.map`, slot-rule dereference, `assertAnatomyCompatible`, persona reads, seed expression.
- `.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json` - consumer slot-rule enum.
- `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json` - prompt-subject mirror requiring entries for every slot-rule page kind.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` - declared input manifest naming Leaf 4 anatomy and Leaf 7 chosen-ds.
- `.claude/skills/design-bootstrap-image-slots/subroutines/targeted/regenerate-manifest-only.md` and `regenerate-svg-only.md` - subroutine manifests carrying the stale input contract.
- `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` - consumer contract fixtures, hard-coded 11-kind coverage, synthetic persona fixture, named-halt tests.
- `.claude/skills/design-bootstrap-image-slots/scripts/generate-og-card-template.mjs` - downstream color consumer grounding the CSS-validity constraint.
- `.claude/skills/design-bootstrap-image-slots/schemas/image-manifest.schema.json` - output manifest contract preserved by the projection approach.
- `.claude/skills/design-pick-from-pool/schemas/chosen-ds.schema.json` - pool-picker output schema the consumer's shape matches; producer-owned-schema precedent (binds all emissions).
- `.claude/skills/arch-discover-page-schema/schema.schema.json` - schema-discovery output: `pages` object keyed by slug, authoritative 14-kind enum, `_schema_version 0.1.0`, required `site_id`.
- `.claude/skills/arch-discover-page-schema/fixtures/cross-leaf/page-kind-enum.json` - existing site-type-to-page-kind parity fixture.
- `.claude/skills/design-create-design-system/SKILL.md` - generative design skill output description (tokens.yaml, SLIM scope).
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` - SLIM layout evidence; pinned paths exist today.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` - wired persona producer's emitted field set; niche/geography consumed at generation, never emitted.
- `.claude/skills/arch-define-entity/data/persona.schema.json` - authoritative wired persona output shape and persona-id derivation contract.
- `.claude/skills/arch-define-entity/SKILL.md` - persona producer input/output and deterministic-core contract.
- `.claude/skills/arch-define-entity/examples/persona.info_or_blog.json` - concrete producer-shaped persona fixture confirming the live field names.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - blueprint phase list (no anatomy phase) and contract-gate table (PCC-SAT-007..009, 021/022, IPW-SAT-001).
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - documented `per-site-image-bootstrap` inputs; rerun-hash-only role.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - sole live consumer of `phase-input-map.json`; `buildDevBuildAstroHandoffInputs` precedent for the typed handoff-input builder.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` - typed network-config reader used by the wrapper.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` - required per-site `target_city`, the geography scalar's composition source; no persona-niche field.
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` - existing workspace-level mirror of all 14 satellite page kinds; workspace-schema-home precedent.
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` - existing workspace-owned helper imported by satellite skills; workspace-lib-home precedent.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` - live skill-to-workspace-lib import (`normalizeOrigin` from `satellite-network/lib/origin`).
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/ledger.ts` - live skill-to-workspace-schema import (`ledger.schema.json`).
- `.claude/skills/arch-create-analytics-config/verification-gates.json` and `scripts/verify-analytics-apply.js` - precedent for a scoped, self-limiting verification gate with fixtures.
- `.claude/hooks/infrastructure/phase-precondition.ts` - canonical phase-input hashing and changed-input decision logic.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - scalar handoff drafting sources and phase-input behavior.
- `.claude/hooks/types/contracts.ts` - manifest scalar input vocabulary (`string` input type).
- `.claude/hooks/validation/validate-handoff-schema.ts` - handoff manifest enforcement for required keys, types, path existence, and `verified_inputs`.
- `.claude/hooks/posttool/posttool-skill.ts` - skill-local `verification-gates.json` runner and phase-scoped blocking behavior.
- `.claude/workflow/orchestrator/verification.md` - boundary between deterministic deliverable existence checks and skill-specific contract gates.
- `.claude/workflow/orchestrator/input-resolution.md` - orchestrator ownership of resolved scalar and path inputs before invocation.
- `.claude/workflow/orchestrator/handoff-drafting.md` - resolver precedence and missing-input behavior.
- `.claude/workflow/skill-dependencies.yaml` - searched dependency registry; contains no geography source entry for automatic scalar resolution.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - satellite blueprint fixture lane extended by the taxonomy parity tests.
- `.claude/docs/validation.md` - layered validation vocabulary and producer-consumer binding contract.
- `.claude/docs/framework-overview.md` - handoff-validation enforcement vocabulary (PreToolUse validation lane).
- `package.json` - `ajv`, `ajv-formats`, `js-yaml` existing dependencies.
- `issues/.scripts/lifecycle.ts` - lifecycle phase resolution and transitions.
- `issues/config.yaml` - grounding configuration for this pass.

## Doc/Code Tensions

- `phase-input-map.json` declares `per-site-image-bootstrap` inputs as `03-ia/site-tree.json` + `05-design-system/tokens.yaml`, but `load-model.mjs` requires `persona_path`, `anatomy_path`, `chosen_design_system_path`, `output_path` and parses JSON shaped like pool-picker output. Confirmed diverged.
- `design-bootstrap-image-slots/SKILL.md` names `chosen_design_system_path` as "Leaf 7 chosen-ds JSON" (matches `design-pick-from-pool`), but the blueprint's design phase is `design-create-design-system` emitting YAML tokens. Confirmed diverged: named producer and wired producer disagree.
- `design-bootstrap-image-slots/SKILL.md` names `anatomy_path` as "Leaf 4 site anatomy JSON", but the blueprint wires no anatomy producer; `arch-differentiate-satellite-anatomy` exists in-repo but is absent from the blueprint phase list. The nearest wired artifact, schema-discovery's `schema.json`, exposes `pages` as an object keyed by slug with page kinds beyond `leaf4PageKinds`. Confirmed diverged.
- `chosen-ds.schema.json` types `tokens` as any JSON value while the consumer runtime asserts `tokens.colors.{primary,secondary,accent,surface}` — the matching producer's schema under-pins the consumer's real requirement. Confirmed; out of scope once the chosen-ds input is retired.
- `assertAnatomyCompatible` gates only on `_schema_version` equality with `0.1.0`; `arch-discover-page-schema` output also declares `_schema_version: "0.1.0"`, so the compatibility gate passes for the wrong artifact type. Confirmed; retired by full-schema validation.
- `phase-input-map.json` is not an artifact-shape validation surface: `orchestrator-wrapper.ts` reads it only to assemble canonical input paths for `phase-precondition.ts` rerun hashing. Schema checks are allocated to producer/consumer contract gates. Confirmed diverged.
- Blueprint contract `PCC-SAT-007` describes an authority-links-to-image-bootstrap handoff with no source or consumer artifact, while the image-bootstrap manifest requires persona, anatomy, and design-system paths and consumes no authority-link input. The row represents phase adjacency, not the consumer's real data dependency contract; the decision corrects it. Confirmed diverged.
- The consumer's persona reads miss the wired producer: `buildImageModel` consumes `persona.id`, `persona.niche`, `persona.geography.slug`, but `arch-define-entity` emits `persona_id` and no `niche`/`geography` fields at all. The fourth contract break; it fires first at runtime. Confirmed.
- No live surface currently composes the proposed `geography` scalar: the phase-input map only feeds rerun hashing, the blueprint phase declares no static inputs, and `handoff-resolver.ts` has no geography dependency source. The decision assigns composition to a typed builder in `orchestrator-wrapper.ts`. Confirmed diverged.
- The consumer's test fixtures (`pipeline-contract.test.js`) encode the broken contract, including a synthetic persona with `id`/`brand_name`/`niche`/nested geography that the wired producer never emits; fixture replacement is required evidence. Confirmed.
- Seed evidence paths under `.spec/workspaces/seo/deliverables/seo/satellite-network/fredericksburg-hvac-2026-q3/` do not exist in this checkout (the deliverables dir is empty); the run evidence came from an operator install. The seed's `site-*/04-design/tokens.yaml` numbering also disagrees with the phase-input map's `05-design-system/tokens.yaml`; unverifiable locally, carried as an open item for implementation.
- The shared token helper's module format is unresolved: `load-model.mjs` is Node-ESM while the workspace lib precedent (`origin.ts`) is TypeScript consumed by Bun-run skill scripts. Flagged for implementation planning; not a planning fork.

## Addendum Log

- Imported from portable seed `issues/open/image-bootstrap-contract.md`; grounding re-resolution confirmed all seed contract claims and added the unwired-producer finding.
- Planning grill round 1: operator locked adapt-the-consumer, schema-discovery page inventory, slot-rule extension for the three missing kinds, and satellite-lane-only token schema binding.
- Planning synthesis: merged both consultant positions and both rebuttal rounds; resolved the sole surviving fork (token schema/helper placement) to the workspace-owned home on import-precedent evidence; brief rewritten as the execution-grade decision contract. Awaiting operator approval.

# Planning Brief

Seed: `issues/open/image-bootstrap-contract.md`
Issue root: `issues/open/image-bootstrap-contract/`

## User Intent Snapshot

- Requested change: Repair the systemic contract seam between the `satellite-network` blueprint's upstream phases and the `per-site-image-bootstrap` phase (skill `design-bootstrap-image-slots`) so the phase runs on producer outputs without a hand-built bridge.
- Outcome sought: Every future satellite-network run reaches and clears image-bootstrap for all advertised site types; contract mismatches are caught by handoff/phase-input validation, not runtime throws.
- Why this matters now: A live network build is parked at this seam behind a run-local adapter; every future network hits the same wall.
- Constraints and exclusions: No run-local adapter encoded as the fix; image-bootstrap stays deterministic and offline; no silent widening of the slot-rules enum; fix lives at the contract layer, not in per-site deliverable reshaping.
- Decision trigger: The contract's source of truth is operator-locked to the blueprint's wired producers — the consumer adapts to them. Planning now settles the enforcement mechanics against that locked direction.

## Observed Symptom

`per-site-image-bootstrap` cannot consume the outputs of the phases that precede it in the `satellite-network` blueprint. Three concrete failures at the skill's model loader:

1. **Design tokens wrong type and shape.** `load-model.mjs` reads all inputs with `readJson` and `assertChosenDesignSystemShape` requires `chosen_ds_slug` plus `tokens.colors.{primary,secondary,accent,surface}` as non-empty strings, halting with `DESIGN_TOKEN_SCHEMA_DRIFT` otherwise. The blueprint's design phase (`design-create-design-system`) emits a YAML token file with none of that top-level shape.
2. **Design tokens not internally uniform.** The design phase has no enforced output schema (no `schemas/` dir, empty `scripts/` dir); its SLIM template nests colors under `primitive.colors.brand.primary.{50..950}` scales, and the seed reports at least three structurally different layouts across skill versions and site types. No single field-path read can extract anchor and surface colors.
3. **Anatomy is the wrong container with out-of-enum page kinds.** `buildImageModel` calls `inputs.anatomy.pages.map(...)` and `buildPage` indexes `slotRules.rules[page.page_kind]`. The schema-discovery producer (`arch-discover-page-schema`) emits `pages` as an object keyed by slug (`schema.schema.json`), and its `page_kind` enum is a strict superset of the consumer's `leaf4PageKinds`: `question_detail`, `topic_cluster`, and `geo_cluster` have no slot rule, so the model builder dereferences `undefined` and throws.

## Expected Behavior

Each phase hands the next phase artifacts satisfying the next skill's declared input contract. The consumer skill's runtime input requirements, the blueprint's phase-input map, and the producer skills' actual output shapes agree. `per-site-image-bootstrap` loads persona, anatomy, and design-token inputs and produces image slots for any site the blueprint legitimately supports, with no per-run manual adapter, and any future drift fails at validation time with a named contract error.

## Scope

- Adapt `design-bootstrap-image-slots` (input manifest, loader, model builder) to natively consume the blueprint's wired producers: `design-create-design-system` satellite token output and `arch-discover-page-schema`'s `schema.json` (or a projection of it) as the page inventory. The satellite lane's chosen-ds JSON input is retired; no other blueprint wires this skill.
- Correct `phase-input-map.json`'s `per-site-image-bootstrap` entry to name the adapted input set.
- Pin the generative design skill's satellite-lane token output with an enforced schema so anchor colors and the surface color sit at known paths and drift fails at the producer.
- Extend the slot-rules taxonomy with deliberate entries for `question_detail`, `topic_cluster`, and `geo_cluster`, and establish that taxonomy as the single shared page-kind contract between schema-discovery and image-bootstrap.

## Non-Goals

- The run-local deterministic adapter bridging the current network's sites; it is a workaround, not the durable repair.
- Hand-normalization of any existing network's token or schema deliverables.
- Raster generation, image APIs, external fonts, or model-emitted SVG in image-bootstrap.
- A sanctioned transform phase between design and image-bootstrap (operator-rejected in favor of adapting the consumer).
- Re-wiring the blueprint to `design-pick-from-pool` / `arch-differentiate-satellite-anatomy` (operator-rejected; those skills stay unwired and unchanged).
- Binding the token schema to non-satellite `design-create-design-system` emissions (website workspace and operator-tooling lanes keep SLIM flexibility).
- Tightening `chosen-ds.schema.json`'s loose `tokens` typing — with the chosen-ds input retired from the satellite lane and `design-pick-from-pool` wired by no blueprint, that seam leaves this issue's scope.

## Deliverables

- The adapted input contract for `design-bootstrap-image-slots` encoded in its `SKILL.md` inputs and enforced in `load-model.mjs` / `build-image-model.mjs`: satellite token file plus schema-discovery page inventory, chosen-ds input retired.
- A corrected `per-site-image-bootstrap` entry in `.claude/workspaces/seo/satellite-network/phase-input-map.json` consistent with that contract.
- An enforced satellite-lane token-output schema for `design-create-design-system`, with producer-side enforcement.
- One authoritative page-kind taxonomy covering all 14 schema-discovery kinds, with deliberate slot-rule entries for `question_detail`, `topic_cluster`, and `geo_cluster`, shared by `arch-discover-page-schema` and `design-bootstrap-image-slots`.
- Validation wiring so a future mismatch fails at handoff/phase-input validation, not inside `buildImageModel`.

## Inputs Reviewed

- Seed report `issues/open/image-bootstrap-contract.md` (imported; also lifecycle `seed_path`).
- Live consumer surfaces: `load-model.mjs`, `build-image-model.mjs`, `page-kind-slot-rules.json`, `design-bootstrap-image-slots/SKILL.md`.
- Live producer surfaces: `design-create-design-system` (SKILL.md, `kit/pattern-tokens-template.yaml`), `arch-discover-page-schema/schema.schema.json`, `design-pick-from-pool/schemas/chosen-ds.schema.json`.
- Wiring surfaces: `satellite-network.md` blueprint phases and gates table, `phase-input-map.json`.

## Findings

- All three seed failure claims reproduce on live code surfaces (see Observed Symptom); the seed's contract analysis is accurate.
- The blueprint wires **no anatomy phase at all**. The consumer was authored against "Leaf 4 site anatomy JSON" (`SKILL.md` frontmatter) — the output of `arch-differentiate-satellite-anatomy`, which exists in this repo but is absent from the satellite-network blueprint's phase list. Likewise "Leaf 7 chosen-ds JSON" names `design-pick-from-pool`, also present in the repo but unwired. A third repair option therefore exists beyond the seed's two: wire the original pool-picker/anatomy producers into the blueprint.
- `assertAnatomyCompatible` compares only `_schema_version` strings; schema-discovery output coincidentally declares `_schema_version: "0.1.0"`, the exact value slot-rules expects of anatomy — the version gate passes for the wrong artifact type. Version strings do not discriminate artifact kind.
- Even the matching producer under-pins the consumer: `chosen-ds.schema.json` types `tokens` as any JSON value while the runtime asserts `tokens.colors.{primary,secondary,accent,surface}`.
- Enforcement lanes available in this codebase: PreToolUse handoff validation (`validate-handoff-schema.ts`, used by gates PCC-SAT-007..009), phase barriers (`deterministic-deliverable-verification`, PCC-SAT-021/022), and per-skill `verification-gates.json` script gates (pattern established by `dev-build-astro`, `arch-create-analytics-config`).

## Recommended Direction

Treat this as one contract-reconciliation issue with three tightly-coupled facets planned together, with facet 1's direction operator-locked:

1. **Contract reconciliation (direction locked).** The blueprint's wired producers are the source of truth. Adapt `design-bootstrap-image-slots` to natively accept the generative design skill's satellite token output and schema-discovery's page inventory; retire the chosen-ds JSON input for the satellite lane; correct the phase-input map to match; encode the adapted contract so handoff validation enforces it.
2. **Producer output schema (scope locked to satellite lane).** Define and enforce a token-output schema on the generative design skill's satellite emission so the consumer has a stable versioned shape (anchor colors and surface color at known paths). Version drift fails loudly at the producer. Non-satellite emissions keep SLIM flexibility.
3. **Shared page-kind taxonomy (closure locked to extension).** Establish one authoritative taxonomy covering all 14 schema-discovery kinds by adding deliberate slot-rule entries for `question_detail`, `topic_cluster`, and `geo_cluster`, so schema-discovery cannot emit a kind image-bootstrap lacks; a new site type extends the taxonomy in one place.

Sequencing: facet 1 defines the target contract; facets 2 and 3 are the enforcement mechanisms keeping it true. Plan 1 first, then 2 and 3 against it.

## Decision Framing

Operator-locked (settled during the planning grill; not to be re-opened):

- Facet-1 path: adapt the consumer to the wired producers; no transform phase; no re-wire to pool-picker/anatomy producers.
- Page-inventory source: schema-discovery's `schema.json` (or a projection of it), not IA site-tree and not a newly wired anatomy phase.
- Taxonomy closure: extend slot rules with deliberate entries for the three missing kinds; no producer restriction, no kind-collapsing mapping.
- Token schema binding: satellite lane only.

Open for consultant positions:

- Which enforcement lane pins each contract surface: per-skill `verification-gates.json` script gate at the producer, `validate-handoff-schema.ts` PreToolUse validation, or the `deterministic-deliverable-verification` phase barrier — and where the page-inventory projection (if any) is computed and validated.
- Where the shared taxonomy artifact physically lives so both producer and consumer read one surface (today the enum exists twice: `schema.schema.json` and `leaf4PageKinds`/`page-kind-slot-rules.json`).
- The concrete slot set and prompt subjects for each of the three new page kinds.
- How `assertAnatomyCompatible`'s version check evolves so a version string cannot validate the wrong artifact type.
- Whether the persona input path stays as-is (seed evidence implicates only tokens and anatomy; persona is still a declared required input).

## Detailed Checklist

Execution-grade checklist to be completed at planning synthesis once the open Decision Framing forks are resolved. Items settled by the operator-locked direction:

- [ ] Facet 1: rewrite `design-bootstrap-image-slots/SKILL.md` required inputs to the adapted set (satellite token file + schema-discovery page inventory; chosen-ds input retired) and update `load-model.mjs` assertions to match.
- [ ] Facet 1: teach the loader/model builder the wired shapes — YAML token read at pinned paths, `pages`-object iteration (slug from key), removal of chosen-ds-specific fields (`chosen_ds_slug`-derived seed input to be re-specified by consultants).
- [ ] Facet 1: correct `phase-input-map.json`'s `per-site-image-bootstrap` entry to the adapted input set.
- [ ] Facet 1: ensure the wired handoff gate (PCC-SAT-007 lane) validates the adapted input set before the skill runs.
- [ ] Facet 2: author the satellite-lane token-output schema and its producer-side enforcement point on `design-create-design-system`.
- [ ] Facet 3: author the single shared page-kind taxonomy surface; extend slot rules with deliberate entries (slots + prompt subjects) for `question_detail`, `topic_cluster`, `geo_cluster`; enforce at both producer and consumer.
- [ ] Verification: a structurally divergent token file fails at the producer with a named error.
- [ ] Verification: an out-of-taxonomy page kind fails at validation, not inside `buildImageModel`.
- [ ] Regression: website-workspace and operator-tooling emissions of `design-create-design-system` remain unbroken by the satellite-lane schema; `design-pick-from-pool` and `arch-differentiate-satellite-anatomy` remain untouched.

## Acceptance Criteria

- `per-site-image-bootstrap` runs to completion for every site type the satellite-network blueprint advertises, with no per-run manual input adapter.
- The consumer's declared inputs, the blueprint phase-input map, and the upstream producers' outputs are mutually consistent; a mismatch is caught by handoff/phase-input validation rather than surfacing as a runtime throw.
- The generative design skill's token output validates against an enforced schema; a structurally divergent token file fails at the producer.
- Schema-discovery cannot emit a page kind that image-bootstrap's slot rules do not cover; the shared taxonomy or mapping is enforced.
- Re-running the blueprint on a fresh network reaches and clears image-bootstrap without reintroducing a bridge.

## Constraints And Exclusions

- Do not encode the run-local adapter or any one-network data fix as part of the systemic remedy.
- Preserve the deterministic, offline nature of image-bootstrap (no raster generation, image APIs, external fonts, or model-emitted SVG).
- Do not silently widen the image slot-rules enum to swallow arbitrary kinds; the taxonomy must be a deliberate shared contract, not a catch-all.
- Keep the fix at the contract layer; avoid reshaping individual site deliverables to paper over the seam.

## Done Means

A fresh satellite-network run clears `per-site-image-bootstrap` for every advertised site type with contract agreement enforced at validation surfaces, and contract drift anywhere in the seam fails loudly at the responsible producer or gate.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for the skill and workflow rows consulted (partial read: Skills section; remaining sections not needed for this seam).
- `.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs` - consumer input assertions (`assertChosenDesignSystemShape`, required input keys).
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs` - `leaf4PageKinds`, `pages.map`, slot-rule dereference, `assertAnatomyCompatible`.
- `.claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json` - consumer slot-rule enum.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` - declared input manifest naming Leaf 4 anatomy and Leaf 7 chosen-ds.
- `.claude/skills/design-pick-from-pool/schemas/chosen-ds.schema.json` - pool-picker output schema the consumer's shape matches.
- `.claude/skills/arch-discover-page-schema/schema.schema.json` - schema-discovery output: `pages` object keyed by slug, superset page-kind enum, `_schema_version 0.1.0`.
- `.claude/skills/design-create-design-system/SKILL.md` - generative design skill output description (tokens.yaml, SLIM scope).
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` - SLIM primitive/semantic token layout evidence.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - blueprint phase list (no anatomy phase) and contract-gate table (PCC-SAT-007..009, 021/022, IPW-SAT-001).
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - documented `per-site-image-bootstrap` inputs.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - sole live consumer of `phase-input-map.json`, using it to hash phase inputs for rerun decisions.
- `.claude/hooks/infrastructure/phase-precondition.ts` - canonical phase-input hashing and changed-input decision logic.
- `.claude/hooks/validation/validate-handoff-schema.ts` - handoff manifest enforcement for required keys, types, path existence, and `verified_inputs`.
- `.claude/hooks/posttool/posttool-skill.ts` - skill-local `verification-gates.json` runner and phase-scoped blocking behavior.
- `.claude/workflow/orchestrator/verification.md` - boundary between deterministic deliverable existence checks and skill-specific contract gates.
- `.claude/docs/validation.md` - layered validation vocabulary and producer-consumer binding contract.
- `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` - existing workspace-level mirror of all 14 satellite page kinds.
- `.claude/skills/arch-discover-page-schema/fixtures/cross-leaf/page-kind-enum.json` - existing site-type-to-page-kind parity fixture.
- `.claude/skills/design-bootstrap-image-slots/data/prompt-components.json` - current prompt-subject mirror requiring entries for every slot-rule page kind.
- `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` - current consumer contract fixtures, hard-coded 11-kind coverage, and named-halt tests.
- `.claude/docs/framework-overview.md` - handoff-validation enforcement vocabulary (PreToolUse validation lane).
- `issues/.scripts/lifecycle.ts` - `createIssueState`/`createdFor` used for issue materialization.
- `issues/config.yaml` - grounding configuration for this pass.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` - wired persona producer's emitted field set (persona tension evidence).
- `.claude/skills/arch-define-entity/data/persona.schema.json` - authoritative wired persona output shape and persona-id derivation contract.
- `.claude/skills/arch-define-entity/SKILL.md` - persona producer input/output and deterministic-core contract.
- `.claude/skills/arch-define-entity/examples/persona.info_or_blog.json` - concrete producer-shaped persona fixture confirming the live field names.

## Doc/Code Tensions

- `phase-input-map.json` declares `per-site-image-bootstrap` inputs as `03-ia/site-tree.json` + `05-design-system/tokens.yaml`, but `load-model.mjs` requires `persona_path`, `anatomy_path`, `chosen_design_system_path`, `output_path` and parses JSON shaped like pool-picker output. Confirmed diverged.
- `design-bootstrap-image-slots/SKILL.md` names `chosen_design_system_path` as "Leaf 7 chosen-ds JSON" (matches `design-pick-from-pool`), but the blueprint's design phase is `design-create-design-system` emitting YAML tokens. Confirmed diverged: named producer and wired producer disagree.
- `design-bootstrap-image-slots/SKILL.md` names `anatomy_path` as "Leaf 4 site anatomy JSON", but the blueprint wires no anatomy producer; `arch-differentiate-satellite-anatomy` exists in-repo but is absent from the blueprint phase list. The nearest wired artifact, schema-discovery's `schema.json`, exposes `pages` as an object keyed by slug with page kinds beyond `leaf4PageKinds`. Confirmed diverged.
- `chosen-ds.schema.json` types `tokens` as any JSON value while the consumer runtime asserts `tokens.colors.{primary,secondary,accent,surface}` — the matching producer's schema under-pins the consumer's real requirement. Confirmed.
- `assertAnatomyCompatible` gates only on `_schema_version` equality with `0.1.0`; `arch-discover-page-schema` output also declares `_schema_version: "0.1.0"`, so the compatibility gate passes for the wrong artifact type. Confirmed.
- `phase-input-map.json` is not an artifact-shape validation surface: `orchestrator-wrapper.ts` reads it only to assemble canonical input paths for `phase-precondition.ts`, which hashes those paths to decide whether a phase reruns. The plan's validation wording must therefore allocate schema checks to producer/consumer contract gates rather than to the phase-input map itself. Confirmed diverged.
- Blueprint contract `PCC-SAT-007` describes an authority-links-to-image-bootstrap handoff with no source or consumer artifact, while the image-bootstrap manifest requires persona, anatomy, and design-system paths and consumes no authority-link input. The row currently represents phase adjacency, not the consumer's real data dependency contract. Confirmed diverged.
- The consumer's persona reads also miss the wired producer: `buildImageModel` consumes `persona.id`, `persona.niche`, `persona.geography.slug`, but `arch-define-entity` emits `persona_id` and no `niche`/`geography` fields at all (`generate-persona.ts` emission object; confirmed against `examples/persona.info_or_blog.json`). A fourth contract break beyond the seed's three; `persona.geography.slug` throws before the token or page-kind failures are reached. Discovered during Claude's independent planning grounding pass.
- Seed evidence paths under `.spec/workspaces/seo/deliverables/seo/satellite-network/fredericksburg-hvac-2026-q3/` do not exist in this checkout (the deliverables dir is empty); the run evidence came from an operator install. The seed's `site-*/04-design/tokens.yaml` numbering also disagrees with the phase-input map's `05-design-system/tokens.yaml`; unverifiable locally, carried as an open item.

## Addendum Log

- Imported from portable seed `issues/open/image-bootstrap-contract.md`; grounding re-resolution confirmed all seed contract claims and added the unwired-producer finding.
- Planning grill round 1: operator locked adapt-the-consumer, schema-discovery page inventory, slot-rule extension for the three missing kinds, and satellite-lane-only token schema binding.

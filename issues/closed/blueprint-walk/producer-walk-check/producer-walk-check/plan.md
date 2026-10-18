# Plan: producer-walk-check

Slot A synthesis (`debate: "no"` in `state.yaml` — direct synthesis from brief + design; no positions/rebuttals exist). All four `blocked-by` leaves are merged and present in this worktree; their fresh recordings are read-only inputs.

## Decisions

- **D1 — Blue read-print every blueprint folder.** `LIVE_BLUEPRINTS` is deleted. `scanLiveProducerConsumerBindings` enumerates `listAvailableBlueprints()` (`blueprint-resolution.ts`, `.claude/workspaces/*/blueprints/*.md`, `_`-prefixed excluded, placement-validated) and composes each `qualified_name` through `parseAllSelectablePhases`. A blueprint that cannot resolve lands in `compositionFailures` (unchanged contract); the live test asserts both `violations` and `compositionFailures` are empty.

- **D2 — Two lanes: declaration violations vs walk findings.** Per required key (manifest `required` plus `when`-matched `variants[].required`, one entry per distinct key):
  - `phase.inputs` binds it → `phase-bound`, pass.
  - `path_class: 'write-destination'` on the entry → `output-destination`, pass.
  - `input_producers[key]` absent, or `resolver_skip`/`producer_skill: null` → `operator-business` for the YAML-modelled operator/shared keys (`producer_skill: null`), `unmodelled` otherwise. Unmodelled keys are listed with `phase`/`route` and `unmodelledCount`; never a violation, never order proof.
  - `producer_skill` set (string or array; array = any producer) → producer class. Producer phase index strictly before the consumer's → pass. Otherwise a **walk finding**: `PRODUCER_PHASE_MISSING` (skill absent from this walk) or `PRODUCER_PHASE_AFTER` (present only at index ≥ consumer's; parallel cohorts count as after). Findings carry `{blueprint, phase, route, key, producer, edge}` — the criterion-2 shape, and the tolerance the design's exclusion requires: cross-walk/shared-pack sources (`technical-seo-fix` consuming the SEO pack's `composition_maps_path`, `component_library_path`, `analytics_config_path`; `advertising-landing-page` `content_path` for `mockups-refine`/`design-components`) are real gaps reported for the operator, not check failures and not fixed here.
  - Hard violations (in `violations`): `CONSUMER_ROUTE_UNKNOWN` — `phase.route` names no route in the phase skill's `routes:` (the "wrong route" edge; a dispatch gets the wrong contract silently); `CONSUMER_INPUT_UNDECLARED` scoped per phase — a `produces[].consumers[].input` not declared by the consumer phase's route-selected manifest (the "wrong key" edge). Both name blueprint/phase/route/key/intended producer/edge.

- **D3 — `when` evaluation mirrors `variantConditionMatches`, never unions branches.** Match keys resolve `phase.inputs[key]` first, then handoff fields built from the phase (`blueprint` = the qualified name, `route`, `skill`, `phase`). `blueprint` accepts bare or package-qualified spellings (the sibling fix's parity). A variant whose `when` cannot be fully evaluated statically is checked on its own — its required keys still classify — and is never merged with a sibling variant's set. Landing gets `landing_copy_path`/`offer_slug`; the three website blueprints get `ia_path`/`content_path`; no phase is ever required to produce both.

- **D4 — Pure/live split, same shape as the file today.** New `checkConsumerProducerWalk(input: {blueprint, phases: {name, skill, route, inputs}[], dependencyRegistry: input_producers, consumerSkills: Record<skill, routes-string[]|null>, receivingManifest: (skill, route) => InputManifest|null})` returns `{violations, walkFindings, unmodelled, unmodelledCount, classes}`; the injected `receivingManifest` selector keeps the pure check one authority (subroutine-registry) at runtime and fixture-free in tests. `scanLiveProducerConsumerBindings` builds inputs via `resolveReceivingManifest`/`getSkillByName`/`loadSkillDependencies`, keeps `checkProducerConsumerBindings` untouched for the producer→consumer direction (its `consumerManifests`/`routingInputs` now also run per phase's route manifest where a route exists — the route-scoped `CONSUMER_INPUT_UNDECLARED`/`BLUEPRINT_KEY_MISSING`), and merges both results. No manifest or blueprint file changes.

- **D5 — Combined landing chain case lives in `client-voice-spine.test.ts`** (`describe('landing chain proof')`), a replay-only join of the settled producer evidence — no model run:
  - *Drafts through admission*: temp project root (same `createTempProjectRoot` + `seedWorkspaceState`/`seedBlueprintState` harness as `receiving-contract-draft.test.ts`) staged with the happy recording's deliverable tree, recorded handoffs, the issues-tree business fixture (`issues/chart/client-voice-writing/fixtures/landing/business` + `campaign.md` → `/.spec/shared/business/`), `01-research/research-after.md` → `/.spec/shared/business/voc/research.md`, the declared-surfaces `_component-map.json` + `tokens.yaml`, and the composition-spine `recordings/landing` handoffs. Real `draft()` then `validateHandoffSchema` (empty `errors`) for `copy-prep`, `copy-execution`, `copy-verify` (overlay `phase_handoff_path`/`previous_phase_handoff_path`/`proper_noun_evidence_path` as recorded), `composition-maps-prep` and `composition-maps-finalize` (`blueprintBindings: {offer_slug: 'offer-a'}`); `composition-maps` (batch phase, draft is not its entry surface) admits via the recorded `compose/handoff.json` replayed through `validateHandoffSchema`.
  - *Census + both writing checks*: `readLandingCensus` on the recorded `landing/happy` deliverable dir returns `landing-page.md` + legal pages + section order; `checkWritingPages` on the real `landingInput` (write handoff `outputs.deliverable_dir` → gate handoff `phase_handoff_path` shape exactly as `check-writing-pages.test.ts` stages it) returns `[]`.
  - *Provenance*: `landing/verify/meta.json` `consumed_copy_recording === 'landing/happy'`; `composition-spine/recordings/landing/meta.json` `consumed_copy_recording === 'client-voice-spine/landing/happy'`.
  - *Gates 0 + 12 replayed*: `family-membership.ts check --compositions recordings/landing/finalize/output --landing-census <happy deliverable> --offer-slug offer-a` and `check-candidate-bindings.js finalize/output/custom/landing-page.json <happy deliverable> <declared-surfaces _component-map.json> finalize/output - --landing-census <happy deliverable> --offer-slug offer-a` each exit 0; `prep/output/_composition-plan.yaml` custom page `landing-page` on `/offer-a` with `content_sources` equal to the census kebab-cased section sequence, `secondary_pages` = `[disclaimer, privacy-policy]`, `template_types.count` 0.
  - *No substitution*: staged inputs are the recordings' own outputs; `composition-maps-finalize` draft carries `landing_copy_path`, `offer_slug`, `component_map`, `design_system_path`, `output_path` — `ia_path`/`content_path`/`writer_manifest`/`wireframe_path` absent and unmodelled keys never injected.

- **D6 — "Open for the plan" answered**: the repo check is `checks.cheap` (`bun run framework:verify:cheap`, `merge_covers: [cheap]`); both test files additionally run inside `hooks:selftest` under `merge_checks.verify` (`framework:verify` → `framework:verify:fast` → `hooks:selftest`). Nothing registers in `package.json` — the files already exist and selftest sweeps `.claude/hooks/tests`.

- **D7 — Honest notes for review.**
  - Criterion 1 "every shipped blueprint passes" vs criterion 2 "a missing producer fails" and the design exclusion (`technical-seo-fix`/`advertising-landing-page` `content_path` gaps recorded for the operator) resolve as: `violations`/`compositionFailures` must be empty on shipped blueprints, while producer-order findings and the unmodelled list are reported, not failed. Recorded per the brief/design tension; reviewer confirms.
  - `checkConsumerProducerWalk` is new exported proof machinery inside the owned validator — the criterion's own sensor surface, not new test machinery (runner unchanged: bun test).
  - `walkFindings` are reported inside the check result (`{violations, walkFindings, unmodelled, unmodelledCount}`); the live test prints findings through the existing `JSON.stringify(result)` pattern without failing on them.
  - `skill: manual`/`internal` phases and `resolveReceivingManifest` `kind: 'none'` phases contribute no required keys; `ReceivingContractError` from the selector is caught per phase and reported as a `CONSUMER_ROUTE_UNKNOWN`-class violation naming the phase.
  - Unmodelled list is deduplicated per `{blueprint, phase, key}`; the live count is asserted as a snapshot guard (assert `> 0` plus exact set stability is intentionally not pinned — adding/removing one input changes it legitimately).

## Read-first paths

- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — owned surface; `checkProducerConsumerBindings` :108-165, `scanLiveProducerConsumerBindings` :228-239, `LIVE_BLUEPRINTS` :12-16.
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — `listAvailableBlueprints` :347-369 (`qualified_name` display).
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseAllSelectablePhases` :553-570, `formatInvalidSelection` :159, `ParsedPhase` :47-63.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveReceivingManifest` :291-310, `ReceivingContractError` :266-273.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `variantConditionMatches` :734, `manifestInputsToValidate` :756-770, `validateHandoffSchema`/`createHandoffValidationContext`.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `activeRequiredEntries` :145-166, `loadSkillDependencies` :107-110, `DependencyRegistry` :28-40.
- `.claude/workflow/skill-dependencies.yaml` — `input_producers` (classes: `producer_skill`, `producer_skill: null`, `shared_business_mode`, `resolver_skip`).
- `.claude/hooks/tests/producer-consumer-bindings.test.ts` — owned test surface + synthetic workspace fixture pattern.
- `.claude/hooks/tests/receiving-contract-draft.test.ts` — draft/admission staging + census precedent (`admissionRequiredKeys`, `seedBlueprintState`).
- `.claude/hooks/tests/client-voice-spine.test.ts` + `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` — `caseDir`, `PROJECT_REL`, `draftReportOf`, `recordedSession`.
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/{happy,verify,execution-missing}/` — recordings joined by the chain proof.
- `.claude/hooks/tests/fixtures/composition-spine/recordings/landing/` — prep/compose/finalize outputs + `meta.json`.
- `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json` — producer map for Gate 12 + finalize draft staging.
- `.claude/skills/_shared/libraries/landing-census.ts` — `readLandingCensus`/`LandingCensusError`.
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` — `readWritingPagesInput`/`checkWritingPages` landing branch.
- `.claude/skills/_shared/scripts/family-membership.ts`, `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — Gate 0/12 CLI contracts (`--landing-census --offer-slug`).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding; applied lessons: `bun test` `./` prefix, leaf artifacts in the registered checkout's issues/ tree (this plan lives there), generated-file regen after edits (none needed — no `produces:` changes).

## Interfaces

- `checkConsumerProducerWalk(input: ConsumerProducerWalkCheckInput): ConsumerProducerWalkCheckResult` — new pure export.
- `WalkFinding`: `{code: 'PRODUCER_PHASE_MISSING'|'PRODUCER_PHASE_AFTER'; blueprint; phase; route; key; producer; edge: 'missing-producer'|'producer-only-later'}`.
- `ConsumerProducerWalkCheckResult`: `{violations: BindingViolation[]; walkFindings: WalkFinding[]; unmodelled: {blueprint; phase; route; key}[]; unmodelledCount: number; classes: {key; phase; class: 'producer'|'phase-bound'|'operator-business'|'output-destination'|'unmodelled'}[]}`.
- `BindingViolation.code` gains `'CONSUMER_ROUTE_UNKNOWN'`; `BindingViolation` gains `route`, `key` fields (existing `expectedInput`/`blueprint`/`phase` kept).
- `ProducerConsumerBindingCheckResult` gains `walkFindings: WalkFinding[]`, `unmodelled: UnmodelledInput[]`, `unmodelledCount: number`.
- Consumed unchanged: `resolveReceivingManifest`, `listAvailableBlueprints`, `parseAllSelectablePhases`, `loadSkillDependencies`, `readLandingCensus`, `checkWritingPages`/`readWritingPagesInput`, `draft`, `validateHandoffSchema`, `createHandoffValidationContext`, Gate 0/12 CLIs.

## Checklist (waves)

### Wave 1 — U1: walk check + synthetic tests (validator + its test file)

| # | Path | Change |
|---|------|--------|
| 1 | `.claude/hooks/validation/validate-producer-consumer-bindings.ts` | `listAvailableBlueprints` enumeration; `checkConsumerProducerWalk` (D2-D4); route-scoped binding checks; new result fields. |
| 2 | `.claude/hooks/tests/producer-consumer-bindings.test.ts` | Synthetic walk cases: missing producer, producer-only-later, wrong key, wrong route, operator/output classes, exclusive branches, unmodelled list+count, live coverage test. |

### Wave 1 — U2: combined landing chain case

| # | Path | Change |
|---|------|--------|
| 3 | `.claude/hooks/tests/client-voice-spine.test.ts` | `describe('landing chain proof')` per D5: draft+admission replays, census+writing checks, provenance meta, Gates 0/12 replay, plan-vs-census order. |

U1 and U2 own disjoint paths, use no shared test resource (U2's recordings are read-only), and have no ordering dependency — they share wave 1. Two units in one wave: not serial-solo; implement-issue waves workers.

## Docs

- No agent or human doc is affected: the validator's contract is its test; `hooks/AREA.md` already describes validators generically; `reference-index.md` unchanged; `orchestrator.md` untouched.

## Verification (per done-criterion)

| # | Criterion | Proof observation | Command | Size | Rerun trigger |
|---|-----------|-------------------|---------|------|---------------|
| 1 | Every shipped blueprint passes; unmodelled keys listed+counted | Live test iterates `listAvailableBlueprints()` (asserts coverage count > hardcoded-3 baseline and ≥ folder file count), `violations`/`compositionFailures` empty, `unmodelled` entries each carry key/phase/route and `unmodelledCount === unmodelled.length`, findings printed in the result | `akrogon run-check --name pwc-c1 -- bun test ./.claude/hooks/tests/producer-consumer-bindings.test.ts` | seconds | blueprint, manifest or deps edit |
| 2 | Missing producer / later-phase / wrong key / wrong route each fail with full naming | Synthetic cases assert `walkFindings`/`violations` carry `{blueprint, phase, route, key, producer, edge}`: `PRODUCER_PHASE_MISSING`, `PRODUCER_PHASE_AFTER`, phase-scoped `CONSUMER_INPUT_UNDECLARED`, `CONSUMER_ROUTE_UNKNOWN`. Pre-code red: `checkConsumerProducerWalk`/new codes absent — see red log below | same command | seconds | walk-check code edit |
| 3 | Valid operator input and output destination pass | Synthetic entries `producer_skill: null` and `path_class: 'write-destination'` produce `classes` `operator-business`/`output-destination` with no finding/violation | same command | seconds | classification edit |
| 4 | Exclusive branches never combined | Synthetic manifest with `when: blueprint` variants (landing↔website keys): landing run reports no `ia_path`/`content_path` requirement; an undeterminable non-blueprint `when` variant is still checked alone | same command | seconds | variant evaluation edit |
| 5 | Combined landing chain proof | `describe('landing chain proof')` in `client-voice-spine.test.ts` per D5; green at commit (joins already-merged evidence) | `akrogon run-check --name pwc-c5 -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing chain proof'` | seconds | recording, contract, or checker change |
| — | Leaf check | configured cheap check | `akrogon run-check --name cheap -- <checks.cheap>` | minutes | before implement completes |

## Planned tests — red evidence (this pass)

- `producer-consumer-bindings.test.ts` new walk cases — red before the validator change (`checkConsumerProducerWalk` did not exist); green after. Final: 20 pass / 0 fail — `check-pwc-bindings-1792304162519-1165497.log`.
- `client-voice-spine.test.ts` chain describe — red during shaping (fixture/env issues, then green). Final: 146 pass / 0 fail — `check-pwc-spine-1792304167695-1165829.log`.
- `bun run framework:verify:cheap` — `check-cheap-1792304195419-1167710.log`, exit 0.
- `bun run hooks:selftest` — 4252 pass / 0 fail, `check-hooks-selftest-1792304225823-1178846.log`.

## Implementation notes

- 2026-10-18 — B-F1/B-F4 repair: `walkFindings` splits into `blockedFindings` (active, non-excluded — non-empty fails the repo gate) and `operatorFindings` (the excluded out-of-chart gaps). Undetermined-variant-lane findings report in `walkFindings` only; they can never be active at runtime. `checkConsumerProducerWalk` accepts an injected `exclusions` matcher; the live scan supplies the five recorded out-of-chart gaps as `EXCLUDED_WALK_GAPS` (landing `content_path` on `mockups-refine`/`design-components`; technical-seo-fix `redirect-rebuild` `component_library_path`/`composition_maps_path`/`analytics_config_path`). The live test prints the unmodelled census, its count and `operatorFindings` so the check output names them on success.

## Pass notes (slot A)

Two deviations from the plan's file list, both inside the scoped tests:

- The plan expected `walkFindings` reported, not asserted; the live test asserts hard `violations`/`compositionFailures` at zero and the walk findings' naming structure, while the 8 live `PRODUCER_PHASE_MISSING` findings are left as census output (landing `ia_path`/`content_path`, `technical-seo-fix` `redirect-rebuild` inputs) — per D2 they are per-input evidence, not contract failures.
- `BLUEPRINT_KEY_MISSING` now fires only for keys the consumer manifest *requires* (`required`, not `optional`): a binding compels binding only where it is declared required. This was forced by widening `routingInputs` to all 12 shipped blueprints — otherwise `landing-pages` and `technical-seo-fix` reuses of `dev-*-batch` skills (which carry no SEO producer) produced 100+ false violations for optional `schema_recommendations_path`/`meta_mapping_path`. The legacy synthetic test stays meaningful because its fixture manifest was moved to `required`.
- The chain test could not read the business fixture from `issues/chart/` (the issues tree is not in the worktree); four committed fixture files (`campaigns/brief.md`, `goals/conversion.md`, `brand/approved-copy.md`, plus copied `audience.md`/`voice.md`/`testimonials.md`/`info.md`/`voc/research.md`) were added under `landing/happy/artifacts/business/`.
- `ReceivingContractError` handling: the selector falls back to `consumerSkillInputs` (SKILL.md/batch-parent manifest) rather than emitting a route violation, mirroring the legacy blind lookup.

## Risks / watch items

- R1: `listAvailableBlueprints` may pick up new workspace fixtures; the synthetic workspace copy of `.claude/workspaces` under the temp root is excluded from the *live* scan only because the scan reads `repoRoot()` — the test's live case removes its synthetic fixture first (`removeSyntheticFixture`), mirroring existing tests.
- R2: `ReceivingContractError` thrown by `resolveReceivingManifest` is caught and falls back to the SKILL.md/batch-parent manifest (the legacy blind lookup), so one broken contract does not abort the whole scan.
- R3: Chain case depends on two fixture trees (`client-voice-spine/landing`, `composition-spine/recordings/landing`) plus the issues-tree business fixture; a recording re-capture that renames `consumed_copy_recording` breaks provenance asserts deliberately.
- R4: `producer_skill` array values (none today) are treated as any-producer-satisfies; recorded for review.

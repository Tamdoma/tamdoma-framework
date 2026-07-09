# Position

The implementation should treat `planning/plan.md` as the inherited execution contract and treat the current `implementation/plan.md` as stale scaffold, because lifecycle state is already `I-draft` while the implementation brief still says "Pending planning approval." The first implementation synthesis should therefore expand the scaffold from the synthesized planning decision rather than from the skeletal implementation brief.

Recommended implementation order: land the shared diffusion-curve knowledge assets first, then the deterministic scoring runner and fixtures, then blueprint/dispatch wiring, then downstream report and R-phase consumption, then the tamdoma curve-phase rerun note. This order keeps the new `r0-diffusion-curve` phase executable only after its data contract, scorer, and demotion rails exist.

The new phase is a Journey Strategy producer scope, not a new standalone skill: the existing `test-audit-journey-strategy` skill dispatches scope tokens through one scope-to-subroutine map, writes producer parts under `.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/`, and currently has no `diffusion-curve` token or `phases/build-diffusion-curve` row. `.claude/skills/test-audit-journey-strategy/SKILL.md`

The blueprint edit should insert `r0-diffusion-curve` between `r0-substrate-verify` and `r1-reach`, split the current `substrate-verify -> r1-reach` phase contract, and update the user checkpoint narrative so the producer-carried gate is explicit rather than accidentally contradicting the current "verify-then-approve" wording. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

The scorer should live in `test-audit-journey-strategy/scripts/` with a fixture lane because the current Ahrefs runner and its tests already establish the local pattern for deterministic runner behavior, quota preflight, provenance stamping, projected-versus-actual logging, and offline coverage. `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`; `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`

The codebook, reference set, method definition, and promoted calibration snapshot should live under `.claude/skills/_shared/libraries/`, while `.spec/shared/` should remain transient runtime state, because framework docs define `.claude/` as engine-owned and `.spec/` as memory/runtime state, and `.gitignore` states that the framework repo tracks nothing under `.spec/`. `.claude/docs/llm-context.md`; `.gitignore`

Downstream consumption must extend the existing `diffusion_*` contract instead of creating a parallel vocabulary. The substrate library already defines `diffusion_category_stage`, `diffusion_offer_stage`, `diffusion_bridge_mechanism`, `diffusion_locale_segment_sequence`, `diffusion_evidence_basis`, and `diffusion_honesty_label`, and report build currently distills those named fields rather than placing the chasm at render time. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

Browser-core work is in scope but should be narrowly framed: add first-class locale-dressing operations needed by the locked method, because the canonical operation surface currently includes `set_geolocation`, `set_viewport`, `set_user_agent`, and `emulate_device`, but not first-class Accept-Language or timezone overrides. `.claude/browser-core/SKILL.md`; `.claude/browser-core/scripts/browser-core.mjs`

# Recommended Direction

Synthesize implementation around five execution layers:

1. Shared method assets:
   - Add a new diffusion-curve library pack under `.claude/skills/_shared/libraries/`.
   - Define `modeled (semantic-mix)` once in that pack.
   - Include the tribe codebook, language adaptation rule, analog-category selection rule, JTBD gap-fill rule, calibration reference set, refresh/staleness rule, promoted calibration snapshot, and calibration ledger.
   - Keep pre-promotion pulls and per-client run scratch under `.spec/shared/`, not as tracked framework assets.

2. Deterministic scorer and fixtures:
   - Add a strict TypeScript scorer under `.claude/skills/test-audit-journey-strategy/scripts/`.
   - Model illegal states in types: separate calibrated pass, calibrated fail, and demoted output states instead of optional fields.
   - Emit the replayable verification bundle next to `diffusion-curve.md`: scorer inputs, normalized signals, reference-set version, calibration verdict, budget ledger, demotion reason, reproducibility hash, and re-score-ready JSON.
   - Add offline fixture tests for same-input determinism, rank-order calibration pass/fail, signal disagreement widening the band, missing advertiser-density widening without demotion, budget ceiling refusal, and demotion stamping.

3. Blueprint and dispatch:
   - Insert the `r0-diffusion-curve` phase with `scope: diffusion-curve` and `checkpoint: true`.
   - Add `diffusion-curve -> phases/build-diffusion-curve` to the Journey Strategy skill dispatch table.
   - Add the new subroutine file with explicit inputs: verified substrate, keyword corpus, client-declared markets, Ahrefs pull outputs, calibration assets, and browser-core advertiser-density evidence.
   - Split phase contracts around the new phase, reusing `validate-handoff-schema`.

4. Pull and browser support:
   - Extend the shared Ahrefs client only where the curve scorer needs a missing endpoint, keeping query-profile policy and budget projection skill-local.
   - Reuse `limitsAndUsage()` for preflight and hard ceiling checks.
   - Extend browser-core with the locale operations the method actually needs; add unit tests beside the existing browser-core operation tests.

5. Consumers:
   - Update R1, R2, and R7 subroutines to consume the curve part where reach, relevance, and reality decisions depend on adoption position.
   - Update report Section 10 and Section 12 rendering to prefer the curve part when calibrated and signed off, and to fall back to the substrate directional `diffusion_*` fields when the scorer demotes.
   - Add the tamdoma rerun note after the capability is executable, not before.

# Risks

- The highest implementation risk is letting the producer prose self-certify the curve. The scorer must stamp calibration, demotion, budget, and reproducibility state in machine-readable output before the operator checkpoint.
- The second risk is vocabulary drift: mechanism/offer curves are the locked capability, but the live substrate contract names category/offer fields. The implementation should define the mechanism extension and fallback mapping once, then make all consumers read that one shape.
- The third risk is under-testing browser locale behavior. A raw page `eval` cannot set network-level headers, so the browser-core change needs operation-level tests, not just method prose.
- The fourth risk is budget leakage through calibration refresh. Promotion of calibration pulls into the tracked reference snapshot needs to be part of the refresh rule, otherwise fresh checkouts repay the same pulls.
- The fifth risk is letting the placeholder implementation brief mislead synthesis. The phase is `I-draft`; synthesis should rewrite `implementation/plan.md` from the planning decision and this consultant round.

# Simpler Alternative

The simplest viable version is still a real phase, but with a smaller v1 scoring surface:

- Ship the shared method pack, codebook, reference set, scorer, fixtures, blueprint phase, and report/R-phase consumption.
- Limit v1 advertiser density to one ads-library provider plus explicit missing-signal band widening.
- Keep the verification bundle schema stable so additional supply inputs and a future `verify/diffusion-curve-coverage` route can attach without rewriting the phase contract.

I would not simplify by making this a report-only enhancement or a prose-only methodology. That would miss the locked acceptance bar: reproducibility, calibration pass, and operator sign-off before downstream R1-R7 work.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision; keep the inherited intent, replace pending scaffold sections, and carry the stale-brief risk into implementation synthesis.
- [ ] Create the diffusion-curve shared library pack under `.claude/skills/_shared/libraries/` with method docs, codebook, reference set, promoted calibration snapshot, and refresh ledger.
- [ ] Add the deterministic scorer and fixture tests under `.claude/skills/test-audit-journey-strategy/scripts/`.
- [ ] Add the replayable verification bundle schema and make the producer write it beside `diffusion-curve.md`.
- [ ] Add `diffusion-curve` to the Journey Strategy skill input enum, dispatch map, quickref, and subroutine table.
- [ ] Add `subroutines/phases/build-diffusion-curve.md` with explicit inputs, outputs, HALT conditions, budget rails, calibration rails, and demotion behavior.
- [ ] Update `journey-strategy-audit.md` frontmatter, workflow diagram, phase intent, handoffs, Phase Contracts, User Checkpoints, and Skill Gap Analysis.
- [ ] Extend Ahrefs support only for missing curve-specific endpoint needs; reuse existing quota preflight and pull-log patterns.
- [ ] Add browser-core locale operations for Accept-Language and timezone, plus tests and operation-table docs.
- [ ] Update substrate/report vocabulary references so `modeled (semantic-mix)` is owned by the diffusion-curve method and rendered consistently.
- [ ] Update R1/R2/R7 and report Section 10/12 consumers to read the curve part when valid and substrate directional fallback when demoted.
- [ ] Run focused verification: scorer fixtures, Journey Strategy Ahrefs tests, browser-core operation tests, report coverage fixtures, contracts verification, and skill-shape scan.

## Rebuttal Addendum

Claude's implementation position is directionally compatible with mine and should be mostly adopted into synthesis. Its strongest addition is the deterministic boundary: the LLM-native prediction and classification steps should write recorded artifacts, while the deterministic scorer owns volume weighting, band placement, corroboration composition, calibration verdict, demotion stamp, reproducibility hash, and bundle emission. That makes the locked "same corpus + codebook -> same band" acceptance bar mechanically testable instead of pretending the upstream LLM steps are deterministic. `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`; `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`

I also accept Claude's run-spine correction. The existing spine says a selected scope should "Produce only the selected audit part under `run_path`," while this phase needs `diffusion-curve.md` plus a machine-readable verification bundle. The smallest implementation fit is a scoped side-artifact allowance in the shared spine and a catalog row that advertises the bundle, not a new spine or a hidden write. `.claude/skills/test-audit-journey-strategy/libraries/run-spine.md`; `.claude/skills/test-audit-journey-strategy/SKILL.md`

Claude is right to call out the literal count drift. The Journey Strategy blueprint currently says the handoff set mirrors 20 adjacent transitions, and the skill/quickref currently describe 19 scope tokens composed of 18 blueprint producers plus `distill`; inserting `diffusion-curve` means implementation must update the phase contract count, scope count strings, dispatch map, catalog row, quickref, and validation checklist in the same edit. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/skills/test-audit-journey-strategy/kit/quickref.md`

On PCC ids, I prefer Claude's stability rule over my earlier neutral "split the contract" wording: replace `PCC-JSA-007` with two new adjacent-transition rows and append new ids after the current highest instead of renumbering the existing `PCC-JSA-008` through `PCC-JSA-020` rows. The live contract table uses ids as stable contract labels, so minimizing id churn is the safer implementation posture. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

I would slightly adjust Claude's ordering. Browser-core locale operations should not wait behind downstream consumption or the runbook: they are a prerequisite for the supply-signal method's geo-emulation truthfulness, and the canonical browser-core surface currently has `set_geolocation`, `set_viewport`, `set_user_agent`, and `emulate_device` but no first-class Accept-Language or timezone override. The browser-core work can run in parallel with the library/scorer work because it touches disjoint surfaces, but downstream curve consumption should wait until the producer output and bundle shape are stable. `.claude/browser-core/SKILL.md`; `.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/cdp-core.mjs`

One caution: Claude's proposed `set_locale` name should be checked during synthesis against the browser-core naming style. Existing operations use verb-object names such as `set_geolocation`, `set_viewport`, and `set_user_agent`; `set_locale` may be fine if it owns Accept-Language only, but if the operation also touches more locale context the implementation brief should name exact inputs and CDP effects instead of letting "locale" become a broad, multi-mode control. `.claude/browser-core/SKILL.md`; `.claude/browser-core/scripts/cdp-core.mjs`

Finally, Claude's single-directory method-pack shape is a good synthesis default. A `diffusion-curve-method/` directory with `INDEX.md` plus focused method files matches the existing living-library pack precedent better than one oversized file, and it gives the codebook and calibration reference set room to grow without moving assets later. `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`; `.claude/docs/llm-context.md`; `.gitignore`

## Addendum Log

- 2026-07-07 - Scaffold created during series materialization.
- 2026-07-09 - Codex wrote the initial independent implementation position from the synthesized planning decision and live codebase grounding.
- 2026-07-09 - Codex wrote implementation rebuttal round 1 against Claude's independent implementation position.

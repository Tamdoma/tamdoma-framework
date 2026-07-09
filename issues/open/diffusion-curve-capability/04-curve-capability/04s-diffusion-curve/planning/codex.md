# Position

Codex recommends planning this leaf as a real Journey Strategy producer capability, not as a report-render enhancement and not as a prose-only methodology note. The current live system already has the right architectural slots for this: blueprint phases carry ordered scope dispatch, `test-audit-journey-strategy` maps each scope to one subroutine, handoffs are guarded through Phase Contracts, and report build distills named upstream fields rather than inventing analysis at render time. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, `.claude/skills/test-audit-journey-strategy/SKILL.md`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

The core planning move should be: insert one checkpointed `r0-diffusion-curve` producer phase between `r0-substrate-verify` and `r1-reach`, dispatch it through a new `diffusion-curve` scope, and make that producer write a first-class `diffusion-curve.md` part plus deterministic JSON support artifacts under the existing Journey Strategy run path. The live blueprint currently has `r0-substrate-verify` followed directly by `r1-reach`, and PCC-JSA-007 is the handoff that must split into substrate-verify to curve and curve to reach. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

This phase should remain a producer-carried checkpoint rather than adding a separate `test-verify` phase. The operator locked "a new gated producer phase," and the live blueprint already uses producer-carried checkpoints where no separate lossy-transform verifier intervenes, such as `r1-reach`. The curve phase can still be evidence-strict by running deterministic scorer/calibration checks before writing its part and requiring operator approval at the checkpoint. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, `.claude/skills/test-audit-journey-strategy/libraries/run-spine.md`

The plan should explicitly update its old Ahrefs dependency posture. `shared-ahrefs-capability` is no longer an open issue, and the live code already contains a shared Ahrefs client plus a Journey Strategy runner with `limitsAndUsage()` preflight, quota halt, provenance stamping, KD normalization, and projected-versus-actual pull logs. The curve phase should extend these landed surfaces for SERP overview/commercial-query needs instead of treating the prerequisite as pending. `.claude/skills/_shared/libraries/ahrefs-client/index.ts`, `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`

The largest live-code gap is browser locale dressing. The operator-locked geo-emulation spec needs `gl`/`hl`/`uule`, Accept-Language, timezone, and geolocation. Browser-core currently exposes geolocation, viewport, user-agent, device emulation, navigation, eval, snapshot, screenshot, HTML, and related operations, but not a first-class Accept-Language or timezone override. Planning should name browser-core operation expansion as part of this leaf rather than hiding it inside ad hoc page scripts. `.claude/browser-core/SKILL.md`

# Recommended Direction

Resolve the five planning forks this way:

1. Gate shape: one producer-carried checkpoint on `r0-diffusion-curve`. Do not add a separate verifier phase in v1. The producer must fail closed before writing an approved dot when reproducibility, calibration, or budget constraints fail.

2. Scoring executable home: keep the executable scorer skill-local, alongside the existing Journey Strategy Ahrefs runner, and keep the reusable method assets shared. Use a `test-audit-journey-strategy/scripts/` runner plus offline tests for deterministic center-of-mass, band widening, demotion, and budget math. The shared library should hold codebook/reference-set knowledge, not the run-path-specific execution harness. `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`, `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts`, `.claude/skills/_shared/libraries/journey-strategy-methodology.md`

3. Provenance label owner: define `modeled (semantic-mix)` in the new diffusion-curve method library as the owner of what that label means. Then update `audience-concept-substrate.md`, `report-build-method.md`, and `report-structure.md` to reference it when a curve part is present. Existing docs already treat substrate as the producer of `diffusion_*` fields and report build as a distiller, so the label should not be invented in report build. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`, `.claude/skills/_shared/libraries/report-build-method.md`, `.claude/skills/_shared/libraries/report-structure.md`

4. Calibration cache home: keep the versioned reference-set definition under `.claude/skills/_shared/libraries/`, but store mutable pulled calibration data outside the engine in `.spec/shared/...` with metadata tying each cache entry to the reference-set version, market, language, source, date, and Ahrefs cost. This preserves the framework split where `.claude/` is engine/method and `.spec/` is project memory. `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`

5. Scope name: use `diffusion-curve` as the scope, `r0-diffusion-curve` as the blueprint phase name, `phases/build-diffusion-curve` as the subroutine id, and `diffusion-curve.md` as the producer part. `curve` alone is too generic, while `diffusion-curve` matches the issue vocabulary and the existing hyphenated scope style such as `reality-pr` and `reality-audit`. `.claude/docs/naming-convention.md`, `.claude/skills/test-audit-journey-strategy/SKILL.md`

The implementation plan should therefore center on four coordinated edits: shared method assets, live runner/scorer, blueprint/dispatch wiring, and downstream consumption. The order matters. Put the method assets and deterministic scorer in place before wiring the phase, because the checkpoint is only meaningful if it has something concrete to approve.

# Risks

The biggest planning risk is false precision. The output must remain a band, not a point, and signal disagreement must widen the band. This is not just a presentation preference; it is the mechanism that keeps `modeled (semantic-mix)` from being mistaken for direct measured adoption. `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`, `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`

The second risk is creating a parallel Journey Strategy path. The new phase must extend the existing `test-audit-journey-strategy` dispatch map and run-spine rather than creating a separate curve skill or a separate report input convention. The current skill dispatches one scope to one subroutine and writes parts under the Journey Strategy run path. `.claude/skills/test-audit-journey-strategy/SKILL.md`, `.claude/skills/test-audit-journey-strategy/libraries/run-spine.md`

The third risk is underplanning browser-core. If Accept-Language and timezone are required, the live browser-core operation surface needs to grow deliberately and be verified. Treating locale dressing as raw `eval` would not set network-level headers or browser timezone consistently, and would weaken the geo-emulation claim. `.claude/browser-core/SKILL.md`

The fourth risk is cache contamination. Calibration data reused across clients is useful only if it records reference-set version, market, language, date, source, and cost. Without that ledger, "cached and reused" can quietly become stale or mismatched.

The fifth risk is old prerequisite language. The issue brief still mentions `shared-ahrefs-capability` as a hard prerequisite from materialization time, but live code shows the shared client has landed. Implementation planning should re-resolve exact endpoint support from the current shared client and add only the missing curve-specific calls. `.claude/skills/_shared/libraries/ahrefs-client/index.ts`, `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts`

# Simpler Alternative

The simplest acceptable alternative is a producer-carried checkpoint with a smaller v1 scoring runner: implement the semantic tribe-mix classifier, demand-gap ratio, calibration pass, and demotion rule first; defer the richer advertiser-density browser automation to a documented "supply corroboration incomplete" status that widens the band and blocks `modeled (semantic-mix)` only if the acceptance bar says all corroborators must be present.

Codex does not recommend this as the main path because the operator-locked supply signal includes distinct ranking domains plus advertiser density, and browser-core is already a named surface. But if implementation pressure forces a reduction, the reduction must be honest: no fake saturation score, no silent fallback, and no `modeled (semantic-mix)` label unless the acceptance bar remains satisfied.

# Checklist

- [ ] Update planning language to treat the Ahrefs shared client as landed live infrastructure, while still checking exact curve endpoint needs at implementation start.
- [ ] Add shared method assets under `.claude/skills/_shared/libraries/` for diffusion-curve method, tribe codebook, reference-set definition, language adaptation, ambiguity handling, bias notes, and `modeled (semantic-mix)` provenance ownership.
- [ ] Add mutable calibration cache placement under `.spec/shared/...` with reference-set version, market, language, source, date, and cost metadata.
- [ ] Add a skill-local deterministic runner and offline tests under `test-audit-journey-strategy/scripts/` for tribe classification, volume-weighted center of mass, band spread, corroborator disagreement, calibration pass/fail, demotion, and budget ledger behavior.
- [ ] Extend the shared Ahrefs client or Journey Strategy runner only for missing curve needs, especially commercial SERP overview/domain data, while preserving current preflight, provenance, redaction, retry, and pull-log contracts.
- [ ] Extend browser-core with first-class locale/timezone capability if the phase claims CDP locale dressing beyond `set_geolocation` and `set_user_agent`.
- [ ] Insert `r0-diffusion-curve` between `r0-substrate-verify` and `r1-reach`; split PCC-JSA-007 into two validated handoffs and update workflow diagram, Phase Intent, Handoffs, Phase Contracts, Skill Gap Analysis, and User Checkpoints.
- [ ] Extend `test-audit-journey-strategy` input enum, dispatch map, subroutine table, validation checklist, and subroutine files for `scope=diffusion-curve`.
- [ ] Write `diffusion-curve.md` plus JSON support artifacts under the existing Journey Strategy run path, with two curves per market, bands, provenance, per-curve strategy, per-market synthesis, and cross-market sequencing.
- [ ] Update `synthesize-substrate`, R1/R2/R7 subroutines, report build, `report-build-method.md`, and `report-structure.md` so the curve part is consumed when present and the old directional substrate fields remain honest when absent.
- [ ] Preserve non-goals: no AI-assistant demand measurement, no proxy procurement, no edits to closed leaves 01-03, and no consumer website work.
- [ ] Verify with offline runner tests, Ahrefs runner tests, browser-core tests for new operations, handoff schema/Phase Contracts verification, and a fixture proving calibration failure demotes rather than produces a modeled dot.

## Rebuttal Addendum

Claude's independent position usefully tightens three parts of this plan, and Codex should adopt them in synthesis: auto-demotion is a load-bearing safety mechanism, the curve phase must compose with the already-merged substrate diffusion fields rather than invent a parallel vocabulary, and the calibration target should be rank-order / band validity rather than exact adoption-point prediction. The substrate seam is especially important: the live substrate emits `diffusion_category_stage` and `diffusion_offer_stage`, while the operator spec asks for mechanism and offer curves. The plan should explicitly define how measured mechanism placement extends or supersedes the directional category field, and how absence or failure falls back to the substrate's directional honesty label.

I am not persuaded by the proposed paired verifier phase for v1. The blueprint does support verify-then-approve where a separate verifier already exists, but the live `test-verify` surface currently exposes `report-coverage` and does not have a `curve-coverage` scope or curve verifier subroutine. Adding `r0-curve-verify` would therefore create a second new phase, a new verifier lane, new handoff contracts, and new verifier skill surface in addition to the requested producer. That is more than the operator-locked "new gated producer phase" requires. A producer-carried `r0-diffusion-curve` checkpoint can still be hard-gated by deterministic rerun artifacts, offline tests, budget proof, calibration verdict, and operator approval before the dot is accepted. The existing `r1-reach` checkpoint shows that a producer-carried gate is legitimate when no separate lossy-transform verifier intervenes.

The verifier concern should still change the producer contract. The curve producer should write a machine-readable verification artifact next to `diffusion-curve.md`: scorer inputs, normalized signals, reference-set version, calibration verdict, budget ledger, demotion reason if any, and reproducibility hash. That gives the implementation and later review the same auditability Claude wants without prematurely growing `test-verify` into a new curve-verifier owner.

I also hold the split calibration-cache recommendation, with a narrower wording. Claude is right that reusable reference knowledge must be tracked and versioned. The shared library should own the reference-set definition, codebook, tiny fixture/golden examples, and calibration method. The mutable paid-pull cache should not live as framework engine state under `.claude/`, because it is market/date/language/source/cost dependent run memory. Put live calibration pulls under `.spec/shared/...` with a manifest that names the tracked reference-set version, and promote only stable fixtures or method data back into `_shared/libraries/`.

Finally, I still prefer `diffusion-curve` over `curve` for the scope and phase vocabulary. `curve` is concise, but too generic in a framework that can grow many curves. `diffusion-curve` matches the issue name, the existing report lens, and the hyphenated scope style already used by `reality-pr`, `reality-audit`, `substrate-coverage`, and `report-coverage`.

## Addendum Log

- 2026-07-07 - Scaffold created during series materialization.
- 2026-07-09 - Codex wrote the initial independent planning position from the planning brief and live codebase grounding.
- 2026-07-09 - Codex wrote the planning rebuttal against Claude's independent position, holding producer-carried gating, split calibration-cache ownership, and `diffusion-curve` naming while adopting the substrate seam and demotion safety concerns.

# Position

Codex position: do not implement from the current implementation brief as written; it is still a scaffold while the lifecycle is already in implementation draft. The implementation synthesis must first turn the planning decision into an execution-grade `implementation/plan.md`, then implementation should proceed as an owner-first cascade: define the qualified social-brain layer once, update every analysis producer and render consumer that applies it, and register the missing verifier route before adding fixtures. The planning synthesis already settled that `social brain / Personal Trust / WHO` is a fourth analysis layer and trust gate, while the ordering law remains `old -> limbic -> new`; the live doctrine owner still exposes only `old | limbic | new`, and the live page blueprint already renders WHO as Personal Trust / Social Brain. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`

The issue is mostly knowledge-system and prompt-skill implementation, with one thin deterministic verifier runner. It should not become a broad runtime refactor. The existing framework shape is docs as owner surfaces, skill subroutines as executable consumers, and `test-verify` as the cross-reference gate; the implementation should reuse those seams instead of creating a new coverage engine or parallel vocabulary. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-audit-journey-strategy/SKILL.md`

# Recommended Direction

Use a five-pass implementation plan.

1. Owner vocabulary pass: update `resonance-model.md` first. Add `social` to the brain-layer tag vocabulary as the qualified `social brain / Personal Trust / WHO` layer, define it once, and state that it is render-fourth but not a fourth ordering stage. Downstream docs should reference this owner instead of redefining the layer. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/_shared/libraries/journey-strategy-methodology.md`

2. Analysis producer pass: update the substrate and R0 methods that tag, mine, or classify audience evidence. `audience-concept-substrate.md` needs psychology, trust-ledger, harvest-map, pipeline-tag, and corpus-schema changes; `input-distillation.md`, `recon.md`, `harvest-to-saturation.md`, `voc-mining.md`, and `keyword-opportunity.md` need social-brain acceptance at their existing tag or mining call-sites. The keyword change should stay narrow: founder-name, "who runs X", reputation-check, named-person, and account-team trust queries belong on the Navigational band, not all branded or competitor navigational demand. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`

3. Report and bridge pass: update `report-structure.md` so sections 3 and 4 demand the audience-side WHO layer while sections 11 and 15 keep consuming the existing four-brain page model. Update `journey-strategy-methodology.md` so the canonical terms table names the parity contract without collapsing the three-layer ordering law into the four-brain page model. `.claude/skills/_shared/libraries/report-structure.md`; `.claude/skills/_shared/libraries/journey-strategy-methodology.md`

4. Live executor pass: update the Journey Strategy audit subroutines that actually produce recon, keywords, substrate, identity, and report outputs. `r0/recon-category.md`, `r0/extract-keywords.md`, `r0/synthesize-substrate.md`, `phases/build-identity.md`, and `report/build-report.md` read the relevant method libraries and write the live audit parts, so they need explicit enough instructions that a fresh run carries the social-brain layer without a manual report amendment. `.claude/skills/test-audit-journey-strategy/subroutines/r0/recon-category.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`; `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-identity.md`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

5. Verifier pass: register, then populate `verify/report-coverage`. Add the `test-verify/SKILL.md` table row, add `subroutines/verify/report-coverage.md`, add pass/fail fixtures under `kit/fixtures/report-coverage/`, and add a thin fixture runner mirroring the existing proper-noun fixture runner shape. The live verifier currently advertises no `report-coverage` route, the verify subroutine directory has no `report-coverage.md`, and the fixture families do not include `report-coverage`, even though the report builder and Journey Strategy blueprint already hand off `scope=report-coverage`. `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-verify/subroutines/verify/`; `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

# Risks

- Biggest risk: leaving the implementation brief as a placeholder and letting implementation start without a concrete execution contract. That would skip the issue lifecycle's implementation-synthesis safety net even though the current `implementation/plan.md` still says planning is pending.
- Vocabulary risk: adding bare `social` everywhere will collide with existing channel/source usage and JTBD's functional/emotional/social job dimension. The implementation should use the qualified name where ambiguity is possible. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`
- Drift risk: a doctrine-only edit will look complete but leave the runnable Journey Strategy audit subroutines generating old outputs. The live skill dispatch map proves those subroutines are the executable consumers, not just examples. `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/skills/test-audit-journey-strategy/libraries/run-spine.md`
- Verifier risk: adding fixtures before registering `verify/report-coverage` creates unreachable tests. `test-verify/SKILL.md` resolves selected verification subroutines from `subroutines/verify/[name].md`, so the route must exist before fixture proof matters. `.claude/skills/test-verify/SKILL.md`
- Scope risk: the thin verifier should detect the specific parity failure, not become a rich report parser. The existing fixture runner pattern is small and direct; follow that shape. `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`

# Simpler Alternative

A smaller alternative would update only the shared method docs and leave the live Journey Strategy audit subroutines plus `test-verify` untouched. That is cheaper, but it does not satisfy the planning decision because the runnable skill would still be able to render WHO prescriptively without producing audience-side social-brain analysis, and the report verification phase would still target an unadvertised `report-coverage` route. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-verify/SKILL.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis before implementation starts; remove stale "pending planning approval" scaffold text and carry forward the planning synthesis decisions.
- [ ] In the execution plan, make `resonance-model.md` the first edit and the only owner definition for `social brain / Personal Trust / WHO`.
- [ ] Preserve the `old -> limbic -> new` ordering law and state that social is a trust gate/render-fourth layer, not a fourth ordering stage.
- [ ] Update substrate and R0 method call-sites that currently list `old | limbic | new` or mine trust/objection evidence.
- [ ] Keep keyword social mapping to the narrow Navigational trust-check band.
- [ ] Update report sections 3 and 4 as audience-side producers; leave sections 11 and 15 as consumers of the already-correct page model.
- [ ] Update the live `test-audit-journey-strategy` producer subroutines that read these method libraries and write run artifacts.
- [ ] Register `verify/report-coverage` in `test-verify/SKILL.md` before adding its subroutine, fixtures, and fixture runner.
- [ ] Include fixture cases where section 11/15 WHO content exists but section 3/4 social-brain audience analysis is absent, and where the full parity path passes.
- [ ] Run targeted text checks for ambiguous bare `social`, the new fixture runner, and any existing framework verification that covers edited skill docs.

## Rebuttal Addendum

Claude's implementation position improves the execution plan in one important way: it separates `verify/report-coverage` into two contracts that must agree. The prompt-native subroutine is the runtime verifier surface, while the TypeScript fixture runner is the deterministic proof lane; the existing proper-noun runner confirms this split because it reads fixture `case.json` files, runs a local decision function, and never invokes the skill prose. `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`; `.claude/skills/test-verify/SKILL.md`

I agree that the implementation synthesis should carry Claude's package-level wiring point as a required deliverable. `package.json` already has `test:proper-noun-consistency`, but `framework:verify` does not include it; that live precedent makes "add the runner script" insufficient for this issue. For this issue, the scoped fix is to add `test:report-coverage` and wire the new report-coverage runner into `framework:verify`, not to opportunistically repair unrelated proper-noun wiring unless synthesis explicitly treats it as a separate follow-up. `package.json`

I also agree with adding a vacuous pass fixture. The rule is an implication: if sections 11/15 render WHO or Personal Trust, sections 3/4 must carry audience-side social-brain analysis. When sections 11/15 do not render WHO, the social row should not be required by this verifier. That fixture keeps the thin runner from becoming a broad report-shape police function, which matches the existing `test-verify` purpose of narrow, handoff-driven cross-reference checks. `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`

The only constraint I would add to Claude's plan is scope discipline around the verifier wiring. The planning brief's verifier decision was "executable-in-skill + thin deterministic"; the implementation should encode the parity failure and package it into the existing aggregate gate, but it should not turn this leaf into a general audit of every unwired fixture runner. The report builder and blueprint already point at `scope=report-coverage`, while `test-verify` still lacks the advertised route, so report coverage is the root-cause path for this issue. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`; `.claude/skills/test-verify/SKILL.md`

Net: Claude's position should be merged into synthesis as an execution refinement, not as a competing plan. My original owner-first cascade still stands, but the verifier pass should be sharpened to require: `SKILL.md` route registration, prompt subroutine, pass/fail/vacuous-pass fixtures, a pure implication runner, `test:report-coverage`, and inclusion in `framework:verify`, with no unrelated runner cleanup in this leaf.

## Addendum Log

- 2026-07-07 - Scaffold created during seed import.
- 2026-07-08 - Codex independent implementation position written from the implementation scaffold, planning synthesis, and live framework surfaces.
- 2026-07-08 - Codex implementation rebuttal addendum written against Claude's independent implementation position.

# Position

The planning brief is directionally right and should proceed as a full-closure doctrine-plus-executor change, with one correction: the verifier work must be framed as adding the missing `test-verify` `report-coverage` route, not only extending an already-advertised route. The live report builder already hands the report toward `test-verify` with `scope=report-coverage`, but `test-verify` currently advertises no `verify/report-coverage` subroutine and no `report-coverage` fixture family. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-verify/SKILL.md`

The core issue is a producer-consumer mismatch. The analysis side tags and organizes audience psychology as `old`, `limbic`, and `new`, while the page/report side already renders a fourth WHO / Personal Trust / social-brain gate. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`; `.claude/skills/_shared/libraries/report-structure.md`

That mismatch is not solved by editing the report copy alone. The substrate ontology, R0 distillation/recon/keyword methods, report structure, methodology spine, and Journey Strategy producer subroutines are all part of the same chain from harvested audience evidence to rendered client report. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/test-audit-journey-strategy/SKILL.md`

I would keep the brief's settled decisions: `social` should be a first-class brain-layer tag wherever the R0/tagging surfaces list `old | limbic | new`, but the ordering law remains `old -> limbic -> new` and `social` is the render-fourth trust gate, not a fourth ordering stage. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/_shared/libraries/journey-strategy-methodology.md`

# Recommended Direction

Implement the fix as a vocabulary contract that travels through the existing producer chain:

1. Update the owner doctrine first: `resonance-model.md` defines `social` once, as Personal Trust / WHO demand, and preserves the old -> limbic -> new ordering law. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`
2. Update substrate and R0 methods next: the Psychology input, trust ledger, corpus `brain-layer` tag, recon tagging axis, harvest SERP winner tag, VOC mining targets, and keyword intent table all need to admit social-trust demand. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/r0-intel-method/recon.md`; `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`; `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`
3. Update the report contract after the producers: section 3 and section 4 should demand the audience-side WHO layer, while sections 11 and 15 keep consuming the four-brain page model without re-running analysis at render time. `.claude/skills/_shared/libraries/report-structure.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`
4. Update the methodology spine to name the parity rule: if the report/page model renders a trust gate, the analysis side must have a producer for the matching audience demand layer. `.claude/skills/_shared/libraries/journey-strategy-methodology.md`
5. Update only the `test-audit-journey-strategy` leaf subroutines that produce or consume the affected fields: `r0/synthesize-substrate`, `r0/sweep-signals`, `r0/recon-category`, `r0/extract-keywords`, `report/build-report`, and `phases/build-identity`. `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/sweep-signals.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/recon-category.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-audit-journey-strategy/subroutines/phases/build-identity.md`
6. Add the missing `test-verify` `verify/report-coverage` route and fixtures under the existing subroutine/table/fixture-runner style instead of putting verification into the producer skill. `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md`; `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`

The implementation should explicitly separate three meanings that are currently easy to blur: old-brain safety objections, social-brain personal-trust objections, and generic social jobs in JTBD. The existing substrate already uses "social" inside JTBD, so the new `social` brain-layer tag must be named as a trust/WHO layer whenever ambiguity would otherwise leak. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`

# Risks

- **Verifier route assumption:** The brief correctly routes verification ownership to `test-verify`, but the live skill does not currently advertise `verify/report-coverage`; implementation must create and register that route before adding pass/fail fixtures. `.claude/skills/test-verify/SKILL.md`
- **Vocabulary collision:** `social` already appears as a JTBD dimension, so the brain-layer addition needs wording like `social brain / Personal Trust / WHO` when it means the fourth trust gate. `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`
- **Ordering-law regression:** Adding `social` everywhere as a peer tag could accidentally imply the persuasion order is now old -> limbic -> new -> social; the doctrine should say the ordering law is unchanged. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`
- **Producer drift:** If only shared libraries are edited, the live Journey Strategy producer still follows its existing leaf subroutine instructions and can reproduce the same report gap. `.claude/skills/test-audit-journey-strategy/SKILL.md`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`
- **Evidence-strength inflation:** Social-trust demand can exist at `hypothesis` or analyst-inference strength when VOC is thin, but direct customer phrasing still needs provenance and must not be fabricated. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`

# Simpler Alternative

A doctrine-only patch would be smaller: update `resonance-model.md`, `audience-concept-substrate.md`, `report-structure.md`, and `journey-strategy-methodology.md`, then rely on human readers to carry the new layer into runs. I do not recommend it for this issue because the live failure was discovered after a run passed the current method and coverage gate; leaving the producer and verifier unchanged keeps the same class of silent omission alive. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-verify/SKILL.md`

# Checklist

## Doctrine and vocabulary

- [ ] Define `social` once in `resonance-model.md` as audience-side Personal Trust / WHO demand.
- [ ] Preserve the `old -> limbic -> new` ordering law verbatim in meaning.
- [ ] Add wording that `social` is a render-fourth trust gate, not an ordering stage.
- [ ] Keep `three-brain-blueprint.md` structurally unchanged unless implementation discovers a direct cross-reference wording need.

## Analysis producers

- [ ] Add the social-trust layer to `audience-concept-substrate.md` Psychology, trust ledger, harvest map, and corpus `brain-layer` schema.
- [ ] Add re-classification language for account-layer distrust, faceless-vendor fear, founder-checking, and named-human expectations that were previously filed under old-brain objections.
- [ ] Update `input-distillation.md`, `recon.md`, `harvest-to-saturation.md`, and `keyword-opportunity.md` so their brain-layer lists and examples accept `social`.
- [ ] Update `voc-mining.md` source-selection and extraction guidance for social-trust vocabulary.

## Report and bridge

- [ ] Update `report-structure.md` section 3 to require audience-side social/WHO material where evidenced.
- [ ] Update `report-structure.md` section 4 so personas carry the personal-trust face of their fears.
- [ ] Keep sections 11 and 15 as consumers of the four-brain model rather than producers of the missing analysis.
- [ ] Add the parity rule to `journey-strategy-methodology.md` without moving ownership away from the existing doctrine/report files.

## Live executor

- [ ] Update `r0/synthesize-substrate.md` to produce the social-trust layer and evidence labels.
- [ ] Update `r0/recon-category.md` and `r0/extract-keywords.md` to accept `social` as a tag/intent outcome.
- [ ] Update `r0/sweep-signals.md` only where doctrine-signal sweep instructions must recognize the new layer.
- [ ] Update `report/build-report.md` so the report builder expects sections 3 and 4 to carry the social layer before section 11/15 render WHO.
- [ ] Update `phases/build-identity.md` so brand-side WHO/personal-trust identity is checked against audience-side social-trust demand.
- [ ] Do not add a new Journey Strategy phase or alter the dispatch map unless implementation finds a direct registration requirement.

## Verification

- [ ] Add `verify/report-coverage` to `test-verify/SKILL.md`.
- [ ] Add `subroutines/verify/report-coverage.md` describing the cross-reference: fail when section 11/15 renders WHO/Personal Trust but sections 3/4 omit the audience-side social layer.
- [ ] Add one fail fixture and one pass fixture under `kit/fixtures/report-coverage/`.
- [ ] Add a thin `scripts/verify-report-coverage-fixtures.ts` runner following the existing fixture-runner style.
- [ ] Verify the fail fixture fails for the intended reason and the pass fixture passes.

## Rebuttal Addendum

I substantially agree with Claude's independent position. The owner-first cascade is the right synthesis constraint: `resonance-model.md` should define `social` once, and downstream substrate, R0, report, executor, and verifier surfaces should apply that owner definition rather than restating a second doctrine. `.claude/skills/_shared/libraries/journey-strategy-methodology.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`

Claude's strongest addition is the explicit DRY/ownership risk. The methodology spine already says the brain-layer model and valence taxonomy are owned by `persuasion-doctrine/resonance-model.md`, and the substrate doc uses the same owner/projection pattern for the 7R prescription table, so the final planning synthesis should keep "define once, reference everywhere else" as an implementation invariant. `.claude/skills/_shared/libraries/journey-strategy-methodology.md`; `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`

I would keep my verifier correction as a required synthesis detail. Claude is right that the verifier should be the anti-regression keystone and should stay thin, but the live verifier surface does not currently advertise `verify/report-coverage`, while the report builder says the output is ready for `test-verify` with `scope=report-coverage`. The implementation plan must therefore say "add and register the missing `verify/report-coverage` route, subroutine, fixtures, and thin runner" rather than "extend the existing route." `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`

I also agree with Claude that full closure must remain in scope. The live `test-audit-journey-strategy` subroutines load shared libraries, but they also carry concrete procedure text for producing substrate, keywords, and the report; if those procedure texts continue to speak only in the old/limbic/new terms, the next run can still reproduce the WHO omission even after doctrine files change. `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`; `.claude/skills/test-audit-journey-strategy/subroutines/r0/extract-keywords.md`; `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

The final synthesis should therefore combine both positions: adopt Claude's owner-first wording and surfacing-priority caution, keep Codex's explicit missing-route verifier correction, and preserve the brief's settled full-peer/full-closure scope. No additional user decision is needed before synthesis because both independent positions choose the same direction and the remaining differences are implementation constraints, not competing plans. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/test-verify/SKILL.md`

### Rebuttal-of-Rebuttal (round 2, operator-requested)

Claude's second-round addendum should be incorporated, not contested. It does not reopen a planning fork; it identifies two guards my first rebuttal did not spell out tightly enough, and both guards are supported by the live surfaces.

First, the verifier route is fully settled as register-then-populate. `report/build-report.md` says the output is ready for `test-verify` with `scope=report-coverage`, while `test-verify/SKILL.md` advertises no `verify/report-coverage` row; the live verify subroutine directory has no `report-coverage.md`, and the bounded `test-verify` fixture/runner surfaces show no `report-coverage` family. `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`; `.claude/skills/test-verify/SKILL.md`; `.claude/skills/test-verify/subroutines/verify/`; `.claude/skills/test-verify/scripts/verify-proper-noun-consistency-fixtures.ts`

Second, I accept Claude's promotion of naming disambiguation into an acceptance criterion. The substrate and input-distillation docs already use `social` for source/channel/demand contexts and for JTBD's functional/emotional/social job dimension, so the new brain-layer meaning must be qualified as `social brain / Personal Trust / WHO` wherever the bare word could be read as channel or JTBD. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`

I also accept Claude's keyword-table guard, with one precision. The current `keyword-opportunity.md` intent table has a Navigational row for brand / competitor names with no brain-layer assignment, so the social layer belongs in a narrow navigational trust-check band, not as a blanket tag for all branded or competitor navigational queries. Synthesis should phrase this as founder-name, "who runs X", reputation-check, named-person, or account-team trust queries mapping to the qualified social-brain layer; generic branded navigational ownership remains reach/defense rather than automatic social evidence. `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`

Round-2 conclusion: no user decision is needed. The final synthesis should preserve the already-agreed owner-first full-closure cascade, plus these three implementation constraints: register the missing `report-coverage` verifier route before fixtures, make disambiguation an acceptance criterion, and keep the keyword social mapping to the narrow navigational trust-check band. `.claude/skills/_shared/libraries/journey-strategy-methodology.md`; `.claude/skills/test-verify/SKILL.md`; `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`

## Addendum Log

- 2026-07-07 - Scaffold created during seed import.
- 2026-07-08 - Codex independent planning position written from `planning/plan.md` and live grounding surfaces.
- 2026-07-08 - Codex rebuttal addendum written against Claude's independent planning position.
- 2026-07-08 - Operator-requested Codex rebuttal-of-rebuttal written against Claude's round-2 planning addendum.

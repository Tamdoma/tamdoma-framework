# Position

Codex recommends implementing this as a bounded documentation-contract change across the existing method libraries, consuming subroutines, and blueprint verify intent. No runtime machinery, new verifier fixture, or phase-list change is needed.

The implementation brief is now sufficiently concrete to support this pass: it preserves the approved planning decisions, names exact target files, and limits the work to producer-field ownership plus report demotion.

# Recommended Direction

Implement in the same order the execution plan lists:

1. Move the FCB lens into recon first. `recon.md` already owns SERP intent, competitor angles, roll-up synthesis, and brain-layer notes, so adding FCB fields there extends the existing analysis pass instead of creating a parallel producer. `.claude/skills/_shared/libraries/r0-intel-method/recon.md`
2. Move the diffusion/chasm read into substrate second. Element 7d already owns awareness-stage modelling and 7e owns demand landscape, so the diffusion read should be phrased as the staged-market synthesis that consumes those existing substrate inputs. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`
3. Demote report sections 9/10 after the producer fields exist. `report-structure.md` currently tells the render to perform the lens analysis itself; the edit should make those sections read from named recon/substrate fields while preserving the section order and honesty labels. `.claude/skills/_shared/libraries/report-structure.md`
4. Align the report build and subroutine contracts so the method can actually produce and consume the new fields in run artifacts. `.claude/skills/test-audit-journey-strategy/subroutines/r0/recon-category.md`, `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md`, `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`
5. Put lens ownership in `three-brain-blueprint.md` as the doctrine definition site, with only an optional locator pointer in `INDEX.md`; duplicating the full mapping in INDEX would create a second authority. `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`, `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`
6. Extend only the prompt-native `report-coverage` intent in the blueprint. The live blueprint says real journey-strategy verifier subroutines, if wanted, are a later 09s decision, and the fixture directory confirms no report-coverage fixture lane exists today. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, `.claude/skills/test-verify/kit/fixtures/`

The key implementation detail is the named-field contract. Without named fields, report sections can still drift because `report-coverage` has no stable upstream handles to compare. With named fields, the report becomes a lossy render again: recon/substrate produce the judgment, report-build distills it, and report-coverage checks the distillation.

# Risks

- The main risk is making the report wording softer without making producer outputs stricter; that would preserve the exact coverage hole this issue exists to close.
- A second risk is over-implementing verifier machinery. Creating a `report-coverage` fixture in this leaf would contradict the approved planning synthesis and the current blueprint posture. `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`
- A third risk is doctrine drift if `INDEX.md` repeats the full stage mapping instead of pointing to `three-brain-blueprint.md`.
- The forward-compatibility risk is in diffusion wording: it should invite measured inputs from leaf 04 when they exist, but must not pre-build leaf 04's measured curve model.

# Simpler Alternative

The only simpler viable alternative is a text-only demotion of `report-structure.md` sections 9/10 plus a doctrine note. I do not recommend that because it lacks producer named fields, so coverage still cannot verify section 9/10 fidelity against upstream parts.

If implementation time needs to be minimized, keep the current target-file set but make each edit surgical: add one compact FCB subsection, one compact diffusion subsection, one report demotion edit per section, one doctrine ownership paragraph, and one blueprint verify-intent paragraph.

# Checklist

- [ ] Confirm implementation starts from the hydrated `implementation/plan.md`, not the old scaffold.
- [ ] Edit recon and `r0/recon-category.md` together so the shared method and the executable subroutine stay aligned.
- [ ] Edit substrate and `r0/synthesize-substrate.md` together so the shared ontology and the executable subroutine stay aligned.
- [ ] Edit `report-structure.md`, `report-build-method.md`, and `report/build-report.md` together so report render, method map, and subroutine contract point at the same source fields.
- [ ] Edit `three-brain-blueprint.md`; touch `INDEX.md` only for a pointer.
- [ ] Edit only the `report-verify` intent in `journey-strategy-audit.md`; do not change frontmatter phases.
- [ ] Verify no `test-verify/kit/fixtures/report-coverage/` path was created.
- [ ] Run `git --no-pager diff --check -- <edited files>`.
- [ ] Run the narrow existing docs/contract verification available in `package.json`, or record that no deterministic lane exists for the prompt-native `report-coverage` scope.

## Rebuttal Addendum

Claude's implementation position strengthens the plan rather than overturning it. I accept both implementation wrinkles as load-bearing clarifications that should be folded into synthesis before execution: `report-build-method.md` does not currently have synthesis-map rows for report sections 9/10, so implementation must add rows for the FCB grid from recon fields and the market/chasm section from substrate fields; `report/build-report.md` currently validates `substrate.md` and the R1-R7 parts but not `recon.md`, so implementation must add `recon.md` to the report builder's validated/read inputs for section 9. `.claude/skills/_shared/libraries/report-build-method.md`, `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

Those corrections fit the existing decision instead of creating a new fork. The implementation brief already says sections 9/10 distill named recon/substrate fields and that report-build must read those fields, but Claude identifies the exact method-layer gaps that make that deliverable checkable: missing synthesis-map rows and a missing `recon.md` read. The right synthesis change is to make those two wiring requirements explicit in the execution plan, not to move FCB into substrate to avoid touching the builder input list. `.claude/skills/_shared/libraries/r0-intel-method/recon.md`, `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`

I reject Claude's stated simpler alternative for the same reason Claude ultimately rejects it: routing FCB through substrate would optimize for a smaller report-builder edit while splitting the FCB judgement from the competitor/SERP evidence that recon already owns. A one-line `recon.md` input addition is the lower-complexity fix because it preserves evidence locality and the approved planning decision. `.claude/skills/_shared/libraries/r0-intel-method/recon.md`, `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`

I also agree that field-name drift is the highest regression risk. The implementation synthesis should require the exact field names to be locked once, reused verbatim across producer methods, subroutine verification, report-structure demotion, report-build mapping, and report-coverage intent, then verified with a targeted grep. That is the small practical step that turns "distill from upstream" from a prose aspiration into a checkable contract. `.claude/skills/_shared/libraries/report-structure.md`, `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`

## Addendum Log

- 2026-07-07 - Scaffold created during series materialization.
- 2026-07-07 - Codex wrote the independent implementation position from the hydrated implementation brief and approved planning synthesis without reading the peer implementation file.
- 2026-07-07 - Codex wrote the implementation rebuttal addendum, accepting Claude's report-build wiring clarifications while preserving the recon/substrate producer-home decision.

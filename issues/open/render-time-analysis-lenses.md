# Seeded Issue

## User Intent Snapshot

- **Requested change:** Give the persuasion doctrine's positioning lenses that generate strategic claims — the FCB grid and the diffusion-of-innovation/chasm read — an analysis-side home in gated producer parts, so the client report's §9/§10 distill verified upstream analysis instead of creating it at render time.
- **Outcome sought:** Every strategic claim in the report traces to a producer part that existed before the render, passed through the run's gate structure, and can be checked by the coverage verifier; report-build never originates analysis.
- **Why this matters now:** A live Journey Strategy audit run (the tamdoma self-audit) completed all 21 phases with the FCB placement and the chasm position — the claims that drive every page template's persuasion order and the entire locale sequencing — existing nowhere except the report itself, authored in the run's least-audited phase.
- **Constraints and exclusions:** The interim consumer-run fix (a zero-drift back-fill of the approved report's §9/§10 analysis into `recon.md` and `substrate.md`, with provenance lines added to the report) is explicitly out of scope; this seed covers only the framework contract. The lens definitions themselves (`three-brain-blueprint.md`) are correct and not in scope as defects.
- **Decision trigger:** Operator asked "what about the diffusion of innovation model — why is it missing, is it systemic?" after the commercial close of the tamdoma run, directed the run-local back-fill, and directed this seed on 2026-07-07.

## Observed Symptom

In a completed `journey-strategy-audit` run, report §9 (FCB grid placement: category presents Q1/Q3, decision lives Q2, brand claims Q2, persuasion order feel→learn→do) and §10 (diffusion: category pre-chasm, offer pragmatist-shaped, structural artifacts as the chasm bridge, locale sequencing) were net-new analysis with no corresponding content in any of the sixteen upstream audit parts. A grep for diffusion/chasm/adopter/FCB/involvement vocabulary across the run's parts returned hits only inside `report/report.md`. The `report-coverage` verifier passed the report — it grades fan-in coverage of the parts, and these sections have no source part to grade against, so it could at most confirm the sections exist.

## Expected Behavior

The report is doctrine-defined as a lossy render: `report-build` performs "fan-in synthesis of all reach deliverables," the report-build method synthesizes "without altering upstream findings," and `report-verify` exists precisely to grade that lossy transform before the commercial close. Under that model, every analytical claim in the report should originate in a producer part built inside the gated phase sequence, where it is visible to phase handoffs, verifiers, and commitment checkpoints — and the coverage verifier should be able to check the report's §9/§10 for fidelity against their source parts.

## Violated Intent

`persuasion-doctrine/three-brain-blueprint.md` defines the FCB grid and diffusion curve as "the three analysis lenses that justify" the page blueprint (alongside the four-brain mapping) — analysis lenses, by its own words. `report-structure.md` §9 and §10 specify where the lenses' *conclusions* render. But no analysis stage anywhere in the pipeline is instructed to run them: the audience-concept substrate has no adoption-stage pillar, the r0-intel-method files (recon's SERP/strategic-group teardown, input-distillation, keyword-opportunity, harvest) never mention involvement/think–feel placement or adopter segments, no phase subroutine of the consuming skill invokes either lens, and the canon/methodology stage tables carry no home for them. The only instruction that causes the lenses to run at all is the report section spec — so the analysis is born inside the render.

## Why This Is Systemic

1. **Doctrine-to-pipeline placement.** The lens definitions live in the persuasion doctrine and their render slots live in the report spec, but no producer-phase method owns executing them. Every run of `test-audit-journey-strategy` — and any future skill built on the same doctrine + report spec — reproduces render-time analysis mechanically.
2. **Gate bypass.** The blueprint's whole architecture is verify-then-approve: producer parts pass through handoffs, verifiers, and four ◆ commitment gates before the ▣ commercial close. Claims born at report-build skip all of it. In the observed run, the FCB placement dictates the persuasion order of every page template (§15 and every money page), and the chasm read dictates the locale sequencing and the "AI is never the pitch in Croatia" law — load-bearing strategy that no gate ever saw.
3. **Verification blindness (structural, not incidental).** `report-verify` grades the render against the parts; a section with no source part is unverifiable by construction. The verifier passed the run honestly — the hole is in what it is possible to verify.

This is the inverse of the companion seed `social-brain-analysis-parity.md`: there, the render model demanded an input no analysis stage produced; here, the render stage produces analysis no upstream part contains. Both break the same deeper contract.

## Broken Systemic Contract

Analysis happens in gated producer phases; the report render only distills. Any doctrine lens whose output is a strategic claim (quadrant placement, adoption-stage position, bridge mechanism) must be owned by a producer-phase method and land in a part before report-build runs — and the coverage verification scope must check the corresponding report sections against those parts.

## Scope Of The Problem

- **Lens execution homes (missing):** FCB grid placement — natural home alongside the competitive teardown / strategic groups (recon method within `r0-intel-method/recon.md`, which already tags winning results' brain layers, or the reach/relevance stage that consumes the teardown). Diffusion/chasm read — natural home in the audience-concept substrate (adoption stage is an audience/category property; the demand-landscape input already carries the measured asymmetry it feeds on).
- **Render specs:** `report-structure.md` §9/§10 should say "distill the FCB/diffusion analysis from its part," not carry the full lens instruction as the only executable statement of it.
- **Doctrine bridge:** `three-brain-blueprint.md` calls all three of its companions "analysis lenses"; the four-brain mapping now has an analysis-side home path (companion seed), while FCB and diffusion have none — the doctrine should name where each lens executes.
- **Verification:** the `report-coverage` verify intent should include §9/§10 fidelity-to-part checks once source parts exist.
- **Consuming skill:** `test-audit-journey-strategy` phase subroutines (recon/substrate builders) gain the lens steps; no blueprint phase-list change is required — the lenses fit inside existing producer phases.

## Recommended Direction

1. **Assign each lens a producer-phase owner.** FCB grid placement joins the competitive-teardown method (plot brand + rival strategic groups, name the owned quadrant, derive the persuasion order) so it is built where the rival set is built. The diffusion/adoption-stage read joins the audience-concept substrate (place the category, place the offer, name the bridge mechanism, derive locale/segment sequencing) so it is built where the demand and psychology evidence lives.
2. **Demote the report specs to distillation.** `report-structure.md` §9/§10 reference the owning parts; report-build renders their conclusions with the same honesty labels, adding narrative only.
3. **Document lens ownership in the doctrine.** `three-brain-blueprint.md` (or the doctrine INDEX) states for each analysis lens which stage executes it — mirroring how the resonance model already declares ownership of the brain-layer model.
4. **Close the verifier hole.** The `report-coverage` intent checks §9/§10 claim-fidelity against the owning parts (quadrant occupants, chasm position, bridge mechanism, measured figures verbatim).
5. Keep the lenses' existing honesty law intact and load-bearing: placements are analyst judgement / directional unless hard adoption data exists — the fix moves *where* the judgement happens (behind gates), not its epistemic status.

Lessons from the consumer-run interim back-fill that the framework fix should encode:

- The lens analyses fit naturally into the existing parts without restructuring them: FCB landed as a numbered section directly after the teardown in recon; diffusion landed directly after the demand-landscape input in substrate — confirming no new phase or part is needed, only method steps in existing producers.
- Zero-drift back-fill required claim-by-claim mapping (quadrant occupants, evidence-strength labels, artifact lists, measured figures) — exactly the checklist a §9/§10 fidelity verification should run; the verifier extension can reuse the same mapping shape.
- The lenses consumed only evidence that already existed in the parts (entry emotions at ledger strengths, teardown groups, measured demand asymmetry) — the run had all inputs for gated execution; only the instruction to execute was missing.

## Acceptance Criteria

- A run of the updated method produces the FCB placement inside the teardown-owning part and the diffusion read inside the substrate before `report-build` executes; both carry directional/analyst labels.
- `report-structure.md` §9/§10 instruct distillation from named parts; a report built from parts lacking the lens analyses fails coverage verification.
- The `report-coverage` verification checks §9/§10 claims against the owning parts (placements, chasm position, bridge, measured figures) and fails on drift.
- `three-brain-blueprint.md` (or the doctrine INDEX) names the executing stage for each of its three analysis lenses.
- No new blueprint phase is added; the lens steps live inside existing producer subroutines.
- Existing runs' deliverables are not retroactively invalidated; the tamdoma run's back-filled parts remain valid instances of the new shape.

## Constraints And Exclusions

- The lens definitions and their honesty posture (directional unless measured) are unchanged; this is a placement/ownership fix.
- The old→limbic→new ordering law, OCEAN, and the four-brain page model are untouched (the four-brain analysis-side gap is the companion seed `social-brain-analysis-parity.md`).
- Excluded: the tamdoma-website consumer run's interim back-fill (already applied post-close by operator direction); any change to blueprint phase lists, checkpoint structure, or the promote/verify skill identities.

## Sanitized Evidence Summary

- A completed 21-phase journey-strategy-audit run rendered FCB and diffusion sections in the client report while a vocabulary grep across all sixteen producer parts returned zero hits for either lens — the analysis existed only in the render.
- The automated coverage verifier passed the report; with no source part, section-level fidelity was unverifiable by construction, and the gap surfaced only when the operator questioned it after the manual commercial close.
- The claims involved were load-bearing: the FCB-derived persuasion order governs every page template in the plan, and the chasm read governs the two-locale go-to-market sequencing.
- The operator-directed back-fill moved both analyses into their natural producer parts additively, with a claim-by-claim zero-drift check and a passing banned-word lint — demonstrating the fix is method placement, not method content: every input the lenses needed already existed in the gated parts.

## Grounding Anchors

- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md
- .claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/report-build-method.md
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
- .claude/skills/_shared/libraries/r0-intel-method/recon.md
- .claude/skills/_shared/libraries/r0-intel-method/input-distillation.md
- .claude/skills/_shared/libraries/journey-strategy-methodology.md
- .claude/skills/_shared/libraries/journey-strategy-canon.md
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md

## Doc/Code Tensions

- `three-brain-blueprint.md` names the FCB grid and diffusion curve "analysis lenses that justify" the page blueprint, yet no analysis-stage method in the pipeline executes them — the only executable statement of either lens is the report section spec, making the render the analyst.
- `journey-strategy-audit.md` describes `report-verify` as grading "the lossy transforms (substrate synthesis and report render)," but report §9/§10 are not lossy transforms of anything — they are net-new generation the verifier structurally cannot grade.
- `report-build-method` frames report-build as fan-in synthesis "without altering upstream findings"; sections whose findings have no upstream existence satisfy the letter of that law while inverting its intent.

## Related

- `issues/open/social-brain-analysis-parity.md` — the inverse defect (render demands an input analysis never produces) breaking the same deeper contract; a planning pass may choose to fix both under one doctrine-parity umbrella.

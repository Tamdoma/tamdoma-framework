# Seeded Issue — Diffusion Curve Capability (Series)

## User Intent Snapshot

- **Requested change:** Replace the `journey-strategy-audit` report's render-time analyst judgment for §10 (Rogers diffusion / Moore chasm placement) with a measured adoption-curve capability: a new ◆-gated producer phase between `r0-substrate-verify` and `r1-reach` that places two curves per target market (delivery mechanism and offer), derives per-curve chasm-crossing strategies, synthesizes one unified marketing approach per market, and adds a cross-market sequencing layer — with three enabler issues landing first (render-time lens ownership, social-brain analysis parity, report-path contract).
- **Outcome sought:** Every client dot on the diffusion curve is measured, calibrated, reproducible, operator-gated, and carries an honest provenance label; the curve phase's dots steer R1–R7 authoring downstream instead of being invented at report render.
- **Why this matters now:** The completed tamdoma self-audit shipped the chasm read (report §10) as render-time analyst judgment — load-bearing strategy no gate ever saw. The operator has directed targeted research and a prediction-vs-actual measurement model on 2026-07-07; the consumer website line is operator-held until the tamdoma re-run of the new curve phase completes.
- **Constraints and exclusions:** `shared-ahrefs-capability` (standalone issue, in progress at `issues/open/shared-ahrefs-capability/`) is a hard prerequisite dependency of the capability leaf and is explicitly NOT part of this series. AI-assistant demand (ChatGPT/Gemini/AI Overviews) is out of scope v1 (named blind spot with an extension hook). No proxy procurement in v1.
- **Decision trigger:** Operator-locked specification from a completed 25-question operator interview, 2026-07-07.

## Original Operator Directive (verbatim)

"we need targeted research for the diffusion innovation model so that we can actually build the curve … a prediction model which will actually predict the desired keywords that people would type in Google … compare with the state of current keywords people are actually typing … by detecting the difference between the two we can put a dot on the curve where the current state is, and then build the crossing the chasm strategy … the indicator of how many websites already are supplying the market indicates how the market is saturated … targeting the US market, the EU and the Croatian market."

## Observed Gap

- Report §10 ("The market & the chasm", `.claude/skills/_shared/libraries/report-structure.md`) is the only executable statement of the diffusion lens; the analysis is born inside the render (`issues/open/render-time-analysis-lenses.md`).
- The four-brain WHO gate lacks an audience-side analysis layer (`issues/open/social-brain-analysis-parity.md` — issue already in P-draft with a substantive planning brief and Claude position, migrated into this series).
- The report deliverable path is re-declared in three places and drifted in the first full run (`issues/open/report-path-contract.md`).
- No measured placement capability exists at all: the diffusion lens doctrine (`three-brain-blueprint.md`) says "directional unless hard adoption data exists" and nothing in the pipeline can produce hard adoption data.

## Expected Behavior

A new ◆-gated producer phase in `journey-strategy-audit` between `r0-substrate-verify` and `r1-reach` consumes the verified substrate + keyword corpus and emits, per client-declared target market, two curve placements (mechanism and offer) as volume-weighted semantic tribe-mix bands, corroborated by a demand-gap coverage ratio and a supply-saturation index, calibrated against a framework-shipped reference set, provenance-labeled `modeled (semantic-mix)`, and approved at an operator gate before R1 runs.

## Constraints And Operator-Locked Decisions (bind the capability leaf)

1. Two curves per market — mechanism and offer — each with its own chasm-crossing strategy; a synthesis derives ONE unified marketing approach per market plus a cross-market sequencing layer.
2. Prediction law: hybrid analog-category taxonomy transfer (documented analog-selection rule) + LLM-generated JTBD ideal queries; every predicted keyword labeled with its generating source. Locale projection not mandated.
3. Mapping law: semantic tribe-mix is the primary placement engine (documented codebook extending the Schwartz awareness-stage read); volume-weighted center of mass places the dot; spread renders as a band, never a point. Corroborating signals (demand-gap coverage ratio, supply-saturation index) compose; disagreement widens the band, never picks a winner.
4. Honesty rails: framework-shipped calibration reference set of 2–3 categories with known curve positions + documented refresh/staleness rule; new provenance label `modeled (semantic-mix)` between `measured` and `directional`; calibration failure auto-demotes to analyst/directional (today's §10 posture); vocal-left bias and ambiguous-head-term rule stated in-method.
5. Supply signal: distinct ranking domains (Ahrefs SERP overview) + advertiser density, ads-libraries-first via browser-core, SERP ad-slot scraping only as low-rate fallback; saturation normalization calibrated against reference-category anchors, not a formula denominator.
6. Geo emulation: `gl`/`hl` (+`uule`) parameters + CDP locale dressing; real-IP limitation stated in-method; no proxies in v1.
7. Ahrefs budget: hard per-run ceiling 50,000 units, target ≤20,000; mandatory limits-and-usage preflight; projected-vs-actual in the run log; calibration-set pulls cached and reused across clients.
8. Markets client-declared at intake, confirmed at the new phase's gate dispatch; local language per market with per-language codebook fingerprints contributed back to the shared library.
9. Living assets (tribe codebook, calibration reference set) live as versioned files in `_shared/libraries/` with the refresh rule.
10. Acceptance bar per client dot: reproducibility (deterministic scoring) AND calibration pass AND operator sign-off at the new ◆ gate; any one missing → auto-demote.
11. First consumer: tamdoma re-run scoped to "curve phase + deltas" on the existing verified substrate/corpus; existing four approved gates stand.

## Recommended Direction

Land the three enablers in dependency order, then the capability leaf: (1) give the FCB/diffusion lenses gated producer homes so the capability has a phase surface to upgrade; (2) migrate the already-planned social-brain parity issue so the analysis-vocabulary surfaces the curve phase reads are four-layer complete; (3) fix the report-path contract so the new phase's deliverable path cannot drift the way the report's did; (4) build the diffusion-curve capability per the locked specification above.

### Issue Series Breakdown

```yaml
series_slug: diffusion-curve-capability
phases:
  - phase_folder: 01-lens-ownership
    parallelization_claim:
      files_disjoint: single-leaf phase; the leaf owns its doctrine/report-spec/verifier surface set exclusively within the phase
      runtime_independent: lens-ownership edits function without any sibling leaf landing
      acceptance_independent: acceptance is provable by a run producing gated lens parts, independent of later leaves
    is_integration_phase: false
    leaves:
      - leaf_slug: render-time-analysis-lenses
        leaf_file: 01s-render-time-analysis-lenses.md
        execution_mode: sequential
        summary: Give the FCB grid and diffusion/chasm analysis lenses gated producer-phase homes so report §9/§10 distill verified upstream analysis instead of creating it at render time.
        scope: Lens execution homes in recon/substrate methods, report-structure §9/§10 demoted to distillation, doctrine lens-ownership statement, report-coverage fidelity checks, consuming-skill subroutines.
        observed_symptom: A completed 21-phase run rendered §9/§10 as net-new analysis with zero vocabulary hits in any of the sixteen producer parts.
        expected_behavior: Every strategic claim in the report traces to a producer part that existed before the render and passed the run's gate structure.
        recommended_direction: FCB placement joins the competitive-teardown method; the diffusion read joins the audience-concept substrate; report specs reference the owning parts; the coverage verifier checks fidelity.
        acceptance_criteria: An updated-method run produces both lens analyses in gated parts before report-build; a report built from parts lacking them fails coverage verification.
        constraints_and_exclusions: Lens definitions and honesty posture unchanged; no new blueprint phase in this leaf; the tamdoma back-fill is out of scope.
  - phase_folder: 02-social-parity
    parallelization_claim:
      files_disjoint: single-leaf phase; the leaf owns the tag-vocabulary/substrate/report-spec/verifier surface set exclusively within the phase
      runtime_independent: the social tag layer functions without any sibling leaf landing
      acceptance_independent: acceptance is provable by a substrate carrying the social layer and a verifier fixture, independent of later leaves
    dependency_barrier: Leaf 01 lands first; both leaves edit report-structure.md, recon.md, and the report-coverage verifier scope, so sequential ordering avoids write collisions on shared surfaces.
    is_integration_phase: false
    leaves:
      - leaf_slug: social-brain-analysis-parity
        leaf_file: 02s-social-brain-analysis-parity.md
        execution_mode: sequential
        summary: Give the four-brain page model's social brain (Personal Trust / WHO) an audience-side analysis counterpart so the WHO gate is fed audience demand, not brand-side supply only.
        scope: resonance-model tag vocabulary, substrate pillar 3 and ledger 7g, R0 tagging call-sites, VOC mining targets, report-structure §3/§4, methodology parity contract, report-coverage verifier, consuming-skill subroutines.
        observed_symptom: A full run passed coverage verification with the social brain rendered only in prescriptive sections §11/§15 and absent from every audience-analysis surface.
        expected_behavior: Every run analyzes personal-trust demand as its own labeled layer at honest evidence strength; the WHO render is falsifiable against it.
        recommended_direction: Add the social tag once in the doctrine owner and propagate to substrate, R0 call-sites, report spec, bridge doc, verifier, and executor subroutines (full closure, per the migrated grilled brief).
        acceptance_criteria: The migrated planning brief's acceptance criteria hold verbatim, including the verifier failing a report whose sections 3-4 omit the social layer while sections 11 and 15 render WHO.
        constraints_and_exclusions: Ordering law unchanged; three-brain-blueprint.md untouched; consumer-run amendment out of scope; migrated intact from the standalone P-draft issue.
  - phase_folder: 03-report-contract
    parallelization_claim:
      files_disjoint: single-leaf phase; the leaf owns the subroutine-frontmatter/handoff-hook surface set exclusively within the phase
      runtime_independent: the path-contract fix functions without any sibling leaf landing
      acceptance_independent: acceptance is provable by dispatch-time validation behavior, independent of later leaves
    dependency_barrier: Leaves 01-02 land first; leaf 01 also edits report/build-report.md, and the capability leaf inherits this leaf's single-authority path rule for its new phase deliverables.
    is_integration_phase: false
    leaves:
      - leaf_slug: report-path-contract
        leaf_file: 03s-report-path-contract.md
        execution_mode: sequential
        summary: Make the Journey Strategy report deliverable path a single-source contract across the producer subroutine, the phase handoff, and the promote leaf.
        scope: build-report outputs_written, promote-deliverable validation and HALT literals, validate-handoff-schema dispatch-time parity check, subroutine-catalog sweep for re-declared output literals.
        observed_symptom: The same path mismatch was resolved by judgment twice in one run — producer and promote leaf both worked around a drifted literal.
        expected_behavior: One authority defines a phase deliverable's path; every consumer derives from or validates against it; drift fails loudly at dispatch time.
        recommended_direction: outputs_written is the design-time contract, the handoff deliverable_path must satisfy it, downstream validators resolve through the handoff chain, and the validation hook enforces parity at dispatch.
        acceptance_criteria: A handoff whose deliverable_path is inconsistent with the target subroutine's outputs_written is rejected at dispatch; no subroutine names another phase's output by an independently-typed HALT literal.
        constraints_and_exclusions: No new schema version unless handoff-v1 cannot express the rule; completed run artifacts stay where they are; report content contracts excluded.
  - phase_folder: 04-curve-capability
    parallelization_claim:
      files_disjoint: sequential single-leaf capability phase
      runtime_independent: sequential single-leaf capability phase
      acceptance_independent: sequential single-leaf capability phase
    dependency_barrier: Leaves 01-03 land first (gated lens home, four-layer analysis vocabulary, single-authority deliverable paths); shared-ahrefs-capability (standalone, outside this series) must be merged before implementation of this leaf executes real pulls.
    is_integration_phase: false
    leaves:
      - leaf_slug: diffusion-curve
        leaf_file: 04s-diffusion-curve.md
        execution_mode: sequential
        summary: Build the measured adoption-curve placement capability — a new gated producer phase between r0-substrate-verify and r1-reach placing mechanism and offer curves per market per the operator-locked 25-question specification.
        scope: New blueprint phase plus gate, prediction/mapping/supply/geo method docs, tribe codebook and calibration reference set as versioned shared libraries, provenance label, Ahrefs budget rails, consuming-skill subroutines, report §10/§12 consumption.
        observed_symptom: The chasm read that governs locale sequencing and R1-R7 strategy is analyst judgment authored at render time with no measurement, no calibration, and no gate.
        expected_behavior: Per market, two curve placements as calibrated volume-weighted tribe-mix bands with modeled (semantic-mix) provenance, operator-approved at a new commitment gate, steering R1-R7 authoring downstream.
        recommended_direction: Encode the full operator-locked specification — two curves per market, hybrid prediction law, tribe-mix mapping law with band-widening corroboration, calibration honesty rails, ads-libraries-first supply signal, gl/hl geo emulation, budget ceilings, shared living assets, and the tamdoma curve-phase re-run as first consumer.
        acceptance_criteria: Any client dot ships only with reproducibility, calibration pass, and operator gate sign-off all present; any one missing auto-demotes to analyst/directional.
        constraints_and_exclusions: shared-ahrefs-capability is a hard prerequisite and not part of this series; AI-assistant demand out of scope v1 with a named extension hook; no proxy procurement in v1.
```

## Series-Wide Acceptance Criteria

- All four leaves reach their own acceptance criteria in dependency order; no leaf absorbs a sibling's scope.
- The standalone `issues/open/social-brain-analysis-parity/` issue root no longer exists; its substantive planning brief and Claude position live intact in leaf 02 with a visible migration note and zero content loss.
- `issues/open/shared-ahrefs-capability/` is untouched by this series and referenced from leaf 04 as a hard prerequisite.
- After leaf 04, report §10 renders a measured, calibrated, gated curve placement (or an honestly-demoted directional one), and the tamdoma "curve phase + deltas" re-run can execute on the existing verified substrate.

## Grounding Anchors

- .claude/docs/reference-index.md
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md
- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md
- .claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
- .claude/skills/_shared/libraries/r0-intel-method/recon.md
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md
- .claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/browser-core/
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts

## Doc/Code Tensions

- `three-brain-blueprint.md` names the diffusion curve an "analysis lens" while the only executable statement of it is report-structure §10 — the render is the analyst (leaf 01's core tension, confirmed live).
- `journey-strategy-audit.md` frontmatter has no phase between `r0-substrate-verify` and `r1-reach`; leaf 04 adds one, which is a blueprint phase-list change explicitly excluded by leaf 01's constraints — the exclusion binds leaf 01 only, the capability leaf owns the phase addition.
- `promote-deliverable.md` `HALT: REPORT_MISSING: [run_path]/report.md` re-declares the path literal `build-report.md` declares in `outputs_written[]` — confirmed live (leaf 03).

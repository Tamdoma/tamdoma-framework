# Planning Brief

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Phase: `04-curve-capability`
Issue root: `issues/open/diffusion-curve-capability/04-curve-capability/04s-diffusion-curve/`

## User Intent Snapshot

Build the measured adoption-curve placement capability — a new gated producer phase between r0-substrate-verify and r1-reach placing mechanism and offer curves per market per the operator-locked 25-question specification.

- **Requested change:** Replace the render-time analyst judgment for the diffusion/chasm read (report §10) with a measured adoption-curve (Rogers diffusion + Moore chasm) placement capability for the `journey-strategy-audit` blueprint: a new ◆-gated producer phase between `r0-substrate-verify` and `r1-reach` that consumes the verified substrate + keyword corpus and emits calibrated curve placements whose dots steer R1–R7 authoring downstream.
- **Outcome sought:** Per client-declared target market, two curve placements (delivery MECHANISM and OFFER) as volume-weighted semantic tribe-mix bands with `modeled (semantic-mix)` provenance, each with its own chasm-crossing strategy, synthesized into one unified marketing approach per market plus a cross-market sequencing layer — reproducible, calibration-passed, and operator-approved before any reach work runs.
- **Why this matters now:** The completed tamdoma self-audit's chasm read — the claim governing locale sequencing and R1–R7 strategy — was authored at render time with no measurement, no calibration, and no gate. The operator locked this capability's full specification in a 25-question interview on 2026-07-07, and the consumer website line is operator-held until the tamdoma "curve phase + deltas" re-run completes.
- **Constraints and exclusions:** `shared-ahrefs-capability` (`issues/open/shared-ahrefs-capability/`, standalone, I-synth as of materialization) is a HARD PREREQUISITE dependency — this leaf consumes the shared Ahrefs client, budget preflight, and operator source gate it delivers, and must not touch that issue. AI-assistant demand (ChatGPT/Gemini/AI Overviews) is out of scope v1 — a named blind spot with a defined extension hook. No proxy procurement in v1. Leaves 01–03 of this series land first.
- **Decision trigger:** Operator-locked specification from the completed 25-question interview, 2026-07-07; leaf executes once leaves 01–03 merge and the Ahrefs prerequisite is available at implementation time.

### Original operator directive (verbatim)

"we need targeted research for the diffusion innovation model so that we can actually build the curve … a prediction model which will actually predict the desired keywords that people would type in Google … compare with the state of current keywords people are actually typing … by detecting the difference between the two we can put a dot on the curve where the current state is, and then build the crossing the chasm strategy … the indicator of how many websites already are supplying the market indicates how the market is saturated … targeting the US market, the EU and the Croatian market."

(The interview subsequently locked markets as client-declared at intake — no fixed "EU" proxy list; the directive's three markets describe the tamdoma first-consumer run.)

## Observed Symptom

The chasm read that governs locale sequencing and R1-R7 strategy is analyst judgment authored at render time with no measurement, no calibration, and no gate.

Confirmed live: `report-structure.md` §10 carries the full lens instruction ("Rogers' diffusion curve (1962) + Moore's chasm (1991): where the category sits, where the differentiated offer sits, and the concrete mechanism that bridges the chasm … Directional unless hard adoption data exists") and `three-brain-blueprint.md` §Diffusion states the same honesty ceiling — nothing in the pipeline can produce the "hard adoption data" that would lift the label. Leaf 01 moves the judgment behind gates; it does not make it measured. The blueprint frontmatter (`journey-strategy-audit.md`) has no phase between `r0-substrate-verify` (checkpoint, `substrate-coverage`) and `r1-reach` (checkpoint, `reach`), so today no gated surface exists where a measured placement could live.

## Expected Behavior

Per market, two curve placements as calibrated volume-weighted tribe-mix bands with modeled (semantic-mix) provenance, operator-approved at a new commitment gate, steering R1-R7 authoring downstream.

A new ◆-gated producer phase in `journey-strategy-audit` between `r0-substrate-verify` and `r1-reach` consumes the verified substrate + keyword corpus and, per client-declared market, emits both curve placements, per-curve chasm-crossing strategies, the per-market unified marketing approach, and the cross-market sequencing layer. Report §10 and §12 then distill these gated parts (the leaf-01 distillation contract), and R1–R7 authoring consumes the dots.

## Operator-Locked Specification (settled law — planning must not re-open these)

1. **Curve subjects.** TWO separate curves per target market — the client's delivery MECHANISM and the client's OFFER — because they are two different chasms. Each curve gets its own chasm-crossing strategy; a synthesis derives ONE unified marketing approach per market; a cross-market sequencing layer sits above the per-market syntheses.
2. **Blueprint placement.** A NEW ◆-gated producer phase in `journey-strategy-audit` between `r0-substrate-verify` and `r1-reach`; consumes the verified substrate + keyword corpus; its dots steer R1–R7 authoring downstream.
3. **Prediction law** (the "keywords people WOULD type at maturity" baseline): a hybrid of (a) analog-category taxonomy transfer — extract the query taxonomy of a crossed-the-chasm category per awareness stage, per a documented analog-selection rule — and (b) LLM-generated JTBD ideal queries to fill gaps. Every predicted keyword is labeled with its generating source. Locale projection is NOT mandated.
4. **Mapping law** (how data becomes the dot): semantic tribe-mix is the PRIMARY placement engine — classify measured queries by adopter-segment fingerprint (innovator/mechanism words, early-adopter/replacement words, pragmatist/proof-price-comparison words, late-majority/default-brand words) using a documented codebook, an extension of the Schwartz awareness-stage read the substrate method already performs; weight by search volume; the volume-weighted tribe mix's center of mass places the dot; its spread renders as a BAND, never a false-precision point. Composed with two corroborating signals: the demand-gap volume-weighted coverage ratio (actual volume on predicted queries ÷ predicted-at-maturity expectation) and the supply-saturation index. Signal disagreement WIDENS the band, never picks a winner.
5. **Honesty rails.** Calibrate the codebook against a framework-SHIPPED reference set of 2–3 categories with known curve positions (+ a documented refresh/staleness rule) before trusting any client dot. Output carries a NEW provenance label `modeled (semantic-mix)` between `measured` and `directional`. If calibration can't run or fails, the dot auto-demotes to analyst/directional (today's §10 posture). Stated in-method biases: search data only sees searchers (vocal-left bias); ambiguous head terms get a classification rule (SERP-level classify or exclude).
6. **Supply signal.** Distinct domains ranking across the commercial query set (Ahrefs SERP overview) PLUS advertiser density; advertiser counts sourced ads-libraries-FIRST (Google Ads Transparency Center, Meta Ad Library where relevant) via the headless browser-core skill; SERP ad-slot scraping only where the libraries can't answer per-query, at a low-rate posture. Saturation normalization is CALIBRATED (read relative to the reference-category anchors per market), not a formula denominator.
7. **Geo emulation.** `gl`/`hl` (+`uule`) URL parameters as the workhorse, plus CDP locale dressing (Accept-Language, timezone, CDP geolocation) so the browser presents locally; the real-IP limitation is stated in-method as a known bias. No proxy procurement in v1.
8. **Ahrefs budget.** Hard per-run ceiling 50,000 units, target ≤20,000; limits-and-usage preflight mandatory; projected-vs-actual recorded in the run log; calibration-set pulls CACHED and reused across clients so only the first run pays them.
9. **AI-assistant demand.** Out of scope v1; documented as a named blind spot with a defined extension hook (AI Overview presence per SERP as the first cheap proxy).
10. **Markets.** Client-declared at intake (no fixed "EU" proxy list); confirmed at the new phase's gate dispatch.
11. **Languages.** Local language per market; the codebook's tribe fingerprints are translated/adapted per language as a method step, built during the first client run needing that language and contributed back to the shared library.
12. **Living assets.** The tribe codebook and the calibration reference set live as versioned files in `_shared/libraries/` (like the persuasion doctrine) with the refresh rule.
13. **Acceptance bar for any client dot.** All three of: reproducibility (same corpus + codebook → same band, deterministic scoring), calibration pass, operator sign-off at the new ◆ gate. Any one missing → auto-demote to analyst/directional.
14. **First consumer.** tamdoma re-run scoped to "curve phase + deltas" — run the new phase on the existing verified substrate/corpus, re-issue only the parts the dots change (reach/relevance/reality strategy rows + report §10/§12); the existing four approved gates stand. The consumer website line is operator-held until this completes.

## Scope Of The Leaf

New blueprint phase plus gate, prediction/mapping/supply/geo method docs, tribe codebook and calibration reference set as versioned shared libraries, provenance label, Ahrefs budget rails, consuming-skill subroutines, report §10/§12 consumption.

Named surfaces:

- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md` — frontmatter phase entry between `r0-substrate-verify` and `r1-reach` (checkpoint: true — verify-then-approve posture to be resolved in decision framing), workflow diagram, Phase Intent, Handoffs, Phase Contracts rows (the adjacent `substrate-reach-handoff` PCC-JSA-007 splits into two transitions), User Checkpoints.
- `.claude/skills/test-audit-journey-strategy/subroutines/` — a new producer subroutine (scope name to be settled, e.g. `curve`) executing the prediction, mapping, supply, and synthesis method; consuming subroutines for R1/R2/R7 and `report/build-report.md` updated to read the dots.
- `.claude/skills/_shared/libraries/` — the method doc(s) (prediction law, mapping law, supply signal, geo emulation, biases), the tribe codebook (versioned, per-language fingerprints), and the calibration reference set (2–3 categories, known positions, refresh rule) as living assets alongside `persuasion-doctrine/`.
- Provenance vocabulary — `modeled (semantic-mix)` added between `measured` and `directional` wherever the label set is defined (report-structure honesty labels; intel-sources provenance rows).
- Ahrefs surfaces — consumes the shared client + limits-and-usage preflight delivered by `shared-ahrefs-capability` (prerequisite); adds SERP-overview pulls for the commercial query set, budget ceiling enforcement, projected-vs-actual run-log rows, and the calibration cache.
- Browser surfaces — `.claude/browser-core/` operations (navigate/eval/snapshot) for ads-libraries-first advertiser density and the geo-emulation dressing (gl/hl/uule + CDP locale).
- `report-structure.md` §10/§12 — consume the curve part per leaf 01's distillation contract; §12's per-R strategy rows reflect the per-market unified approach and cross-market sequencing.

## Non-Goals

- Not touching `issues/open/shared-ahrefs-capability/` (its scope: shared Ahrefs client promotion, R0 endpoint extension, operator source gate, budget preflight) — this leaf consumes its outputs as a prerequisite.
- No AI-assistant demand measurement in v1 (named blind spot; extension hook: AI Overview presence per SERP as the first cheap proxy).
- No proxy procurement; geo emulation is parameter + locale-dressing only, with the real-IP bias stated.
- No re-opening of leaf 01–03 scope: the gated lens home, four-layer vocabulary, and path-contract rule are inherited, not re-planned.
- No change to the existing four commitment gates or the commercial-close review; the tamdoma re-run keeps them approved as-is.

## Deliverables

1. Blueprint change: the new ◆-gated curve phase between `r0-substrate-verify` and `r1-reach` with handoffs, phase contracts, and checkpoint entry.
2. Method library: prediction law (analog-selection rule + JTBD generation + per-keyword source labels), mapping law (codebook classification, volume weighting, center-of-mass + band, corroboration composition, band-widening rule), supply-signal method (distinct domains + advertiser density, ads-libraries-first, calibrated normalization), geo-emulation method (gl/hl/uule + CDP dressing + stated biases), in-method bias statements (vocal-left, ambiguous head terms rule).
3. Living assets in `_shared/libraries/`: versioned tribe codebook (per-language fingerprints, contribution-back rule) and calibration reference set (2–3 categories, known positions, refresh/staleness rule, cached pull data).
4. Provenance label `modeled (semantic-mix)` defined once and admitted by the report honesty-label vocabulary.
5. Producer subroutine(s) in `test-audit-journey-strategy` executing the phase, with deterministic scoring (reproducibility), calibration check, auto-demote path, budget preflight/ceiling, and run-log projected-vs-actual rows.
6. Downstream consumption: R1/R2/R7 subroutines and report §10/§12 read the dots; per-curve chasm strategies, per-market unified approach, cross-market sequencing rendered from the gated part.
7. First-consumer runbook note: the tamdoma "curve phase + deltas" re-run scope (existing substrate/corpus, re-issued strategy rows + §10/§12, four gates standing).

## Inputs Reviewed

- Parent seed `issues/open/diffusion-curve-capability.md` (operator-locked decisions restated above in full).
- Series siblings: leaf 01 (gated diffusion home this leaf upgrades), leaf 02 (four-layer analysis vocabulary), leaf 03 (single-authority deliverable paths for the new phase).
- `issues/open/shared-ahrefs-capability/planning/plan.md` (prerequisite's scope: shared `ahrefs-rest.ts` core in `_shared/libraries/`, keywords/site-explorer endpoints, `subscription-info/limits-and-usage` preflight, operator source gate) — read as dependency context only; issue untouched.
- Live surfaces: `journey-strategy-audit.md` (phase list, gate structure, Phase Contracts), `three-brain-blueprint.md` §Diffusion, `report-structure.md` §10/§12, `recon.md` (SERP capture incl. ads counts and feature mix — the existing observation surface the supply signal extends), `keyword-opportunity.md`, `reference-index.md` rows for `browser-core/`, `ahrefs-rest.ts`, `ahrefs-cost.ts`.

## Findings

- The blueprint's gate architecture supports the insertion cleanly: `r0-substrate-verify` already carries the R0 checkpoint, and `r1-reach` carries its own; the new phase's ◆ gate follows the blueprint's stated law "each commitment gate sits verify-then-approve" where a verifier intervenes — whether the curve phase gets a paired verifier phase (like substrate) or carries the gate on the producer (like r1-reach) is a real fork below.
- The handoff mechanics are ready-made: all 20 existing transitions run through `validate-handoff-schema` (blueprint Constraint 4), so the two new transitions (`substrate-verify → curve`, `curve → r1-reach`) follow the same pattern; leaf 03's parity rule then governs the new phase's `deliverable_path`.
- The substrate method already performs a Schwartz awareness-stage read (`report-structure.md` §4 "a Schwartz awareness-stage track"; `audience-concept-substrate.md` pillar structure), confirming the operator-locked framing of the codebook as an extension of an existing analytic move, not a foreign import.
- `recon.md` already captures per-SERP ads counts and feature mixes natively — the supply signal's SERP-side observations extend an existing capture shape; the new work is the ads-libraries-first advertiser density via `browser-core` and the calibrated normalization.
- The Ahrefs prerequisite covers the budget preflight primitive: `shared-ahrefs-capability` plans the `limits-and-usage` flattening for `units_limit_*`/`units_usage_*` — this leaf's 50k/20k ceilings and projected-vs-actual logging compose on top of it rather than rebuilding it.
- `_shared/libraries/` has the exact precedent for living assets: the persuasion doctrine ships as a versioned knowledge pack; the codebook and reference set follow that placement (operator-locked decision 12 matches host convention).
- Provenance vocabulary today is two-valued in practice (measured/Ahrefs-backed vs directional/analyst judgement — `report-structure.md` §6 "numbers are real; intent/fit/score are analyst judgement", §10 "directional unless hard adoption data exists"); inserting `modeled (semantic-mix)` requires a single owning definition surface, to be chosen with the ownership-seam law in mind.

## Recommended Direction

Encode the full operator-locked specification — two curves per market, hybrid prediction law, tribe-mix mapping law with band-widening corroboration, calibration honesty rails, ads-libraries-first supply signal, gl/hl geo emulation, budget ceilings, shared living assets, and the tamdoma curve-phase re-run as first consumer.

Execution shape the grounding supports: land the method + living assets as `_shared/libraries/` knowledge first (the codebook and reference set are the capability's soul and the calibration gate's precondition), then the blueprint phase + subroutine that execute them, then the downstream consumption edits. The deterministic-scoring requirement (acceptance bar: same corpus + codebook → same band) implies the classification/scoring step ships as a runnable script with fixtures, not prose-only method — mirroring how the framework pairs prompt-native subroutines with deterministic runners elsewhere (`test-verify` fixtures; backlink skill's `scripts/`).

## Decision Framing

Settled by the operator interview and NOT re-opened: curve subjects, phase placement, prediction law, mapping law, honesty rails, supply signal, geo emulation, budgets, AI-demand exclusion, market/language law, living-asset placement, acceptance bar, first consumer (see the locked-specification section).

Real forks planning must resolve:

1. **Gate shape: paired verifier phase (curve → curve-verify◆, like r0-substrate) vs checkpoint on the producer (like r1-reach)?** The acceptance bar's reproducibility + calibration checks are machine-checkable, which argues for a verifier phase carrying the ◆ (verify-then-approve, the blueprint's stated preference); the cost is a 24th phase. Option space: producer-carried gate with in-subroutine verification steps, or a `test-verify` scope `curve-coverage` phase carrying the gate.
2. **Scoring executable home: skill-local `scripts/` (backlink-skill pattern) vs shared library script?** The codebook is shared; the scorer consuming it could live either side. Host precedent cuts both ways (`ahrefs-rest.ts` moving to `_shared` per the prerequisite; cost/profile layers staying skill-local).
3. **Provenance label owner: report-structure honesty vocabulary vs intel-sources provenance rows vs the new curve method doc?** One owner, others reference — which surface owns it.
4. **Calibration cache home: under the reference-set library folder vs a run-external cache path?** The cache is cross-client shared data (operator-locked: pulled once, reused), which sits awkwardly under `.spec/` per-run paths; consultants should name the placement that survives the framework's tracked-vs-untracked split.
5. **Curve phase scope name** (`curve`? `diffusion`? `adoption`?) — naming-convention check against `.claude/docs/naming-convention.md` and the blueprint's scope vocabulary.

## Detailed Checklist

### Workstream A — Living assets (`_shared/libraries/`)
- [ ] Tribe codebook: adopter-segment fingerprints (innovator/mechanism, early-adopter/replacement, pragmatist/proof-price-comparison, late-majority/default-brand), documented as an extension of the Schwartz awareness-stage read; versioned; per-language adaptation rule (built during the first run needing the language, contributed back).
- [ ] Ambiguous head-term rule (SERP-level classify or exclude) written into the codebook's classification procedure.
- [ ] Calibration reference set: 2–3 crossed-or-known-position categories, their known curve positions with rationale, refresh/staleness rule, and the cached pull data contract.
- [ ] Method doc(s): prediction law (analog-selection rule, JTBD generation, per-keyword source labels), mapping law (volume-weighted center of mass, band from spread, corroboration composition, disagreement-widens-band), supply-signal method (distinct ranking domains + advertiser density, ads-libraries-first, low-rate SERP fallback, calibrated normalization per market), geo-emulation method (gl/hl/uule + CDP Accept-Language/timezone/geolocation, real-IP bias statement), vocal-left bias statement.
- [ ] Provenance label `modeled (semantic-mix)` defined once (fork 3 decides the owner); demotion rule to analyst/directional stated with it.

### Workstream B — Blueprint phase + gate
- [ ] `journey-strategy-audit.md` frontmatter: new phase entry between `r0-substrate-verify` and `r1-reach` (shape per fork 1); scope name per fork 5.
- [ ] Workflow diagram, Phase Intent, Handoffs (split `substrate-reach` into two transitions), Phase Contracts rows (new PCC ids, `validate-handoff-schema` enforcement), User Checkpoints entry (markets confirmed at gate dispatch — operator-locked decision 10).
- [ ] Skill Gap Analysis table updated for the new scope.

### Workstream C — Producer subroutine(s)
- [ ] New `test-audit-journey-strategy` subroutine for the curve scope: consume verified substrate + keyword corpus; per market — predict-at-maturity query set (labeled per source), measured-corpus classification via codebook, volume weighting, dot + band per curve (mechanism, offer), demand-gap coverage ratio, supply-saturation index, composition with band-widening, per-curve chasm-crossing strategy, per-market unified approach, cross-market sequencing layer.
- [ ] Deterministic scoring lane (fork 2 decides home): same corpus + codebook → same band; fixtures prove it.
- [ ] Calibration run gate: codebook validated against the reference set before any client dot; failure → auto-demote to analyst/directional with the demotion visible in the part.
- [ ] Ahrefs budget rails: mandatory limits-and-usage preflight (prerequisite primitive), hard ceiling 50,000 units, target ≤20,000, projected-vs-actual in the run log, calibration pulls served from the shared cache.
- [ ] Supply pulls: Ahrefs SERP overview for distinct ranking domains; `browser-core` ads-libraries-first advertiser density (Google Ads Transparency Center; Meta Ad Library where relevant); SERP ad-slot scraping only where libraries can't answer per-query, low-rate posture.
- [ ] Geo emulation applied to every browser observation: gl/hl (+uule) + CDP locale dressing; real-IP bias recorded in the part's method note.
- [ ] Deliverable paths declared per leaf 03's single-authority rule.

### Workstream D — Downstream consumption
- [ ] Report §10 distills the curve part (leaf 01's distillation contract) with the `modeled (semantic-mix)` label or the demoted directional label.
- [ ] Report §12 strategy rows reflect per-market unified approach + cross-market sequencing.
- [ ] R1/R2/R7 subroutines consume the dots where reach/relevance/reality strategy depends on adoption position.
- [ ] AI-assistant blind spot documented in-method with the extension hook (AI Overview presence per SERP as first cheap proxy).

### Workstream E — First consumer (tamdoma re-run)
- [ ] Runbook note: execute curve phase on the existing verified substrate/corpus; re-issue only reach/relevance/reality strategy rows + report §10/§12; the four approved gates stand; consumer website line remains operator-held until complete.

### Cross-cutting / regression
- [ ] Dependency check recorded at implementation start: `shared-ahrefs-capability` merged (or its shared client otherwise available) — hard prerequisite.
- [ ] Existing 20 phase contracts unbroken; hook verification lane passes.
- [ ] Honesty-label vocabulary consistent everywhere it renders (report, parts, run log).
- [ ] Banned-word lint passes on all edited docs.

## Acceptance Criteria

Any client dot ships only with reproducibility, calibration pass, and operator gate sign-off all present; any one missing auto-demotes to analyst/directional.

- The blueprint carries the new ◆-gated curve phase between `r0-substrate-verify` and `r1-reach`; dispatch confirms client-declared markets at the gate.
- Per market, the phase emits two curve placements (mechanism, offer) as volume-weighted tribe-mix BANDS (never points), composed with the demand-gap coverage ratio and supply-saturation index, where signal disagreement widens the band.
- Every predicted keyword carries its generating-source label (analog-transfer vs LLM-JTBD).
- The codebook is calibrated against the shipped reference set before any client dot; calibration failure or absence auto-demotes the dot to analyst/directional (§10's current posture) — visibly.
- Output carries `modeled (semantic-mix)` provenance, defined once, sitting between `measured` and `directional`.
- Reproducibility holds: same corpus + codebook → same band, via deterministic scoring with fixtures.
- Supply signal: distinct ranking domains + ads-libraries-first advertiser density via browser-core, geo-emulated (gl/hl/uule + CDP dressing), with the real-IP and vocal-left biases stated in-method.
- Ahrefs spend per run: preflight mandatory, ≤50,000 hard, ≤20,000 target, projected-vs-actual logged, calibration pulls cached across clients.
- Per-curve chasm-crossing strategies, one unified marketing approach per market, and the cross-market sequencing layer land in the gated part; report §10/§12 and R1/R2/R7 consume them.
- AI-assistant demand documented as a named blind spot with the AI-Overview extension hook.
- The tamdoma "curve phase + deltas" re-run is executable on the existing verified substrate with the four approved gates standing.

## Constraints And Exclusions

shared-ahrefs-capability is a hard prerequisite and not part of this series; AI-assistant demand out of scope v1 with a named extension hook; no proxy procurement in v1.

Every operator-locked decision in `## Operator-Locked Specification` binds this leaf and is not re-openable in the consultant round; the five forks in `## Decision Framing` are the only open planning surface. Leaves 01–03 must merge first (dependency barrier); the consumer website repo is out of scope entirely.

## Done Means

Report §10 renders a measured, calibrated, operator-gated curve placement per market — or an honestly demoted directional one — and the tamdoma curve-phase re-run can execute on the existing verified substrate.

## Grounding Anchors

- .claude/docs/reference-index.md (consulted, partial: strategy workspace, persuasion doctrine, ahrefs, browser-core rows)
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md
- .claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md
- .claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
- .claude/skills/_shared/libraries/r0-intel-method/recon.md
- .claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/browser-core/
- .claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `three-brain-blueprint.md` and `report-structure.md` §10 cap the diffusion read at "directional unless hard adoption data exists" while no pipeline surface can produce hard adoption data — this leaf builds the missing producer; the honesty ceiling itself is honored via the new intermediate label rather than overclaiming `measured`. (confirmed live.)
- `journey-strategy-audit.md` Constraint 2 states "canon order is preserved with no phase skipped or merged" — inserting a new phase between verify and reach extends the list without violating canon order (R0→R1 boundary), but the constraint's wording should be revisited during implementation so the blueprint's own law describes its post-insertion shape. (diverged: constraint text vs planned insertion; resolution owned by this leaf's blueprint edit.)
- Leaf 01's constraint "no new blueprint phase" vs this leaf's core deliverable — resolved at the series level: the exclusion binds leaf 01 only; the phase addition is this leaf's exclusive scope.
- `shared-ahrefs-capability` no longer exists under `issues/open/`, while live code now exposes `.claude/skills/_shared/libraries/ahrefs-client/index.ts` and `.claude/skills/test-audit-journey-strategy/scripts/run-ahrefs-pull.ts` with `limitsAndUsage()` preflight, quota halts, provenance stamping, and pull-log projected-vs-actual rows. The prerequisite should be treated as landed live infrastructure, with any missing curve-specific endpoints planned against the current shared client rather than the old issue brief. This resolves the materialization-time staleness risk (recorded 2026-07-07, prerequisite then I-synth): implementation binds to the merged surface names. (diverged: materialization-time dependency status vs live code; re-confirmed live 2026-07-09.)
- The operator-locked geo-emulation spec names `gl`/`hl`/`uule` plus CDP Accept-Language, timezone, and geolocation dressing, but the current browser-core canonical operation table exposes `set_geolocation`, `set_viewport`, `set_user_agent`, and `emulate_device` without a first-class Accept-Language or timezone override. Implementation must either add the missing canonical browser-core operation(s) or explicitly narrow the method; the operator-locked spec favors adding the operation surface. (diverged: planned locale-dressing claim vs live browser-core surface.)
- Diffusion field vocabulary: the merged leaf-01 substrate method emits `diffusion_category_stage` + `diffusion_offer_stage` (CATEGORY/offer) and reserves the hook "a later measured diffusion-curve part can supply measured placement inputs when present" (`audience-concept-substrate.md`), while operator-locked decision 1 places MECHANISM/offer curves. The curve part must extend the substrate-defined field contract for the mechanism curve and define the auto-demote fallback onto substrate's directional field values, not introduce a parallel diffusion vocabulary alongside it. (diverged: live `diffusion_*` field names vs locked curve subjects; resolution owned by this leaf's downstream-consumption workstream.)

## Addendum Log

- 2026-07-07 — Materialized as the capability leaf of series `diffusion-curve-capability` from the parent seed's operator-locked 25-question specification (interview of 2026-07-07); no grill round ran (the specification arrived pre-grilled by the operator interview).
- 2026-07-09 — Claude re-grounding pass: ahrefs staleness tension marked resolved against the merged `ahrefs-client` surfaces; diffusion field-vocabulary tension (substrate `diffusion_category_stage` vs locked mechanism curve) recorded.

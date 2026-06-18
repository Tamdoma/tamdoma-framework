# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/04p-intel-method/`

## User Intent Snapshot

Extract the R0 intelligence method — brief intake through keyword opportunity — from the library guides AND the skill method bodies/kits.

- **Requested change:** Consolidate the R0 method knowledge (intake, harvest-to-saturation, VOC mining, input distillation, recon, intel-source reasoning, keyword opportunity) into one engine-free method concept, mining the SKILL.md bodies and kit/quickref files for interpretive norms that never made it into the library guides.
- **Outcome sought:** Every R0 method is reproducible from the doc; capability reasoning is described without the registry implementation.
- **Why this matters now:** R0 is the autonomous intelligence-gathering stage that feeds the entire 7R journey; its method is split across libraries, kits, and wiring-heavy SKILL.md bodies and is otherwise lost on extraction.
- **Constraints and exclusions:** No Ahrefs/GSC client code, no secret-env mechanics, no skill-execution lane or handoff frontmatter; keep the Ahrefs non-substitution doctrine, drop the breaker/HALT exit-code mechanics.
- **Decision trigger:** Complete when each R0 method (intake → keyword opportunity) is reproducible engine-free.

## Observed Symptom

R0 method knowledge is split across skill libraries, kit/quickref files, and wiring-heavy SKILL.md bodies. Several interpretive norms (saturation cutoff, valence taxonomy, intent→brain-layer map, prescription-seed rule, market-voice/gaps taxonomy, brief-intake categories) live ONLY in the SKILL.md bodies/guides a naive library-only extractor would miss.

Source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `.claude/skills/intel-ingest-brief/SKILL.md` (brief-intake method; no library file).
- `.claude/skills/intel-harvest/libraries/harvest-plan-guide.md` + SKILL.md (saturation depth-floors, novelty cutoff, brain-layer tagging).
- `.claude/skills/intel-mine-voc/SKILL.md` + kit (market-voice teardown, gaps taxonomy, priming, relatability-fuel designation).
- `.claude/skills/intel-recon/libraries/` + SKILL.md (recon four tagging axes, valence taxonomy, breadth-first-then-distill).
- `.claude/skills/intel-sweep/SKILL.md` (intel-source direct-vs-indirect taxonomy, Ahrefs non-substitution doctrine).
- `.claude/skills/intel-keywords/SKILL.md` + kit/quickref (fork-seeds propagation, KD≠difficulty, lead-with-emotion, intent→brain-layer map, opportunity-score formula).

## Expected Behavior

A portable intel-method concept captures: brief intake (7 categories + the "unknown — to gather in R0 intel" hypothesis-labeling rule); harvest-to-saturation (depth-floors, novelty cutoff <10% new docs stops a source class, brain-layer tagging, SERP-map strategic fallback; depth-of-research is itself a trust signal); VOC mining (market-voice teardown + gaps taxonomy: content/unanswered-questions/message/trust/whitespace); input distillation (16 inputs, old→limbic→new priming with old+limbic primary, verbatim relatability-fuel designation, one-line prescription-seed per input, confidence-tagging of inferences); recon collection (four axes — theme/intent/valence/brain-layer — with the valence taxonomy: pain·fear, desire·aspiration, trust·distrust, delight·pride; breadth-first-then-distill); intel-sources (direct vs indirect taxonomy + Ahrefs non-substitution doctrine); keyword opportunity (fork-seeds downstream-propagation law, KD≠difficulty-to-you, lead-with-emotion read, intent→brain-layer map, opportunity-score under the "analyst judgement — label it" framing = demand × winnability × brand-fit where demand ≈ volume (log-scaled) and winnability ≈ (100−KD) tempered by DR, quick-wins = high volume × low KD × high fit).

## Scope Of The Leaf

The R0 method, knowledge only, mined from library guides + SKILL.md bodies + kits across the six intel-* skills. Output home: a single host-shaped concept directory `.claude/skills/_shared/libraries/r0-intel-method/` holding one component doc per R0 stage plus a lightweight local `INDEX.md`, engine-free.

## Non-Goals

- Ahrefs/GSC client code, secret-env mechanics, the Ahrefs breaker/HALT exit-code mechanics (keep only the non-substitution doctrine).
- The `_shared/intel/` TS runtime (fetchers, connectors, corpus store, capability registry).
- The substrate ontology (02p) and the OCEAN scoring **measurement primitive** (02p) — cross-reference only.
- inputs/produces/handoff write-wiring and the skill-execution lane (the method docs may still *name* `.spec/shared/business/` as R0's output destination — that is method knowledge, not wiring).
- A `SKILL.md` inside the concept folder (that is the skill-shape/injection machinery this leaf excludes).
- Cross-library coherence, vocabulary reconciliation, and the 02p/04p OCEAN seam resolution — those belong to 07s; the local `INDEX.md` stays contents-and-spine only.
- Building the R0 phases of the 7R-audit blueprint (08s) or its skills (09s).

## Deliverables

- An engine-free R0 intel-method concept directory `.claude/skills/_shared/libraries/r0-intel-method/` capturing every method, rubric, taxonomy, table, and interpretive norm above (incl. the body-only norms), structured as:
  - `brief-intake.md`
  - `harvest-to-saturation.md`
  - `voc-mining.md`
  - `input-distillation.md`
  - `recon.md`
  - `intel-sources.md`
  - `keyword-opportunity.md`
  - `INDEX.md` (component list + source map + R0 spine only)

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 4; the 04p breakdown entry; the SKILL.md-duality and report-build Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/`; drop wiring + client code; keep doctrines/rubrics.
- Both planning consultant positions plus both rebuttal addendums and the operator-requested deeper rounds (`planning/claude.md`, `planning/codex.md`).

## Findings

- The decisive content risk is under-extraction: a library-only pass misses the Ahrefs non-substitution rule (intel-sweep), KD≠difficulty + lead-with-emotion (intel-keywords), priming + relatability-fuel designation (intel-mine-voc), market-voice/gaps taxonomy (intel-mine-voc kit), the brief-intake categories (intel-ingest-brief — no library), and the saturation cutoff (intel-harvest). The leaf's sources MUST explicitly include the SKILL.md bodies + kits, not just the library docs.
- The live host convention for `.claude/skills/_shared/libraries/` is folder-per-concept: 15 top-level entries = 14 concept directories + exactly one flat top-level `.md` (`.claude/skills/_shared/libraries/html-artifact-fidelity.md`). Even single-document concepts are foldered (`.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`, `.claude/skills/_shared/libraries/motion-vocabulary/README.md`). This leaf's breadth (seven stages, ~8 source surfaces, several large tables) puts it firmly in the folder class.
- Capability reasoning (direct-vs-indirect indicator taxonomy, non-substitution) is knowledge; the capability *registry implementation* is machinery.
- The opportunity-score formula must be transcribed exactly under its source header "Opportunity score (analyst judgement — label it)": `demand × winnability × brand-fit` where `demand ≈ volume (log-scaled)` and `winnability ≈ (100−KD) tempered by DR`. Dropping the log-scaling or the analyst-judgement label makes a labeled estimate read as a measured metric.
- R0's *produced* client intelligence (brand, goals, audience, distilled inputs, OCEAN profiles, keyword opportunities) is persisted in the host's **client knowledgebase** at `.spec/shared/business/` — the global, non-workspace-scoped business-data root resolved by `businessDir()` (`.claude/hooks/infrastructure/paths.ts`; the orchestrator reads brand info from it per `.claude/docs/framework-overview.md`). The method docs must name `.spec/shared/business/` as R0's output destination and cross-reference `.claude/skills/_shared/business-data-discovery.md` for the discovery convention, while keeping the actual produces/handoff write-wiring excluded. This destination is distinct from where THIS leaf's method doc lands (`.claude/skills/_shared/libraries/r0-intel-method/`): `.spec/` is per-client project state and is not an indexed knowledge scope, so the reusable methodology cannot live there.

## Recommended Direction

Land one host-shaped concept: `.claude/skills/_shared/libraries/r0-intel-method/`, a directory holding one component doc per R0 stage plus a lightweight local `INDEX.md`. Keep procedures, rubrics, taxonomies, tables, and interpretive norms; drop inputs/produces/handoff wiring and the Ahrefs breaker/HALT exit-code mechanics (keep the non-substitution doctrine). The per-stage components mirror the source's own six-skill partition, giving 07s stage-addressable cross-reference handles while preserving one R0 conceptual spine in the `INDEX.md`. Cross-reference 02p for the substrate/OCEAN measurement primitive and 01p for the brain-layer/valence ties.

## Decision Framing

- **One concept directory vs flat single doc:** RESOLVED → directory `r0-intel-method/` with per-stage component docs + lightweight `INDEX.md`. Both consultants converged on this after grounding in the live host convention (14 concept folders vs 1 flat `.md`). The flat shape is a valid-but-lone host exception (`html-artifact-fidelity.md`); this leaf's breadth makes it the worst-fit candidate for that exception, so it lands as a folder.
- **Folder decision is breadth-driven, not a universal rule:** RESOLVED → the folder shape is recommended *for this leaf's breadth*, not promoted to a blanket mandate that every `_shared/libraries/` concept be a folder. Small single-contract sibling leaves may still land as a direct `.md` per the `html-artifact-fidelity.md` precedent.
- **Body-mining discipline:** Settled (anti-under-extraction) — sources explicitly include SKILL.md bodies + kits; build a source ledger and re-read each source before prose synthesis.
- **Opportunity-score fidelity:** Settled — transcribe the formula and its "analyst judgement — label it" header verbatim, including `demand ≈ volume (log-scaled)`.
- **OCEAN ownership cut:** Settled — 04p owns the OCEAN *application within distillation*; 02p owns the OCEAN *measurement primitive* (lexicon, `MIN_HITS=3`, score/half/range math); cross-reference, do not re-transcribe; 07s arbitrates the exact seam.
- **Ahrefs breaker-vs-doctrine:** Settled — keep the non-substitution doctrine + graceful-degradation (estimate-and-label); drop the hard breaker/HALT exit-code mechanics; `intel-sources.md` must name the split so a reader neither over-blocks engine-free use nor treats an estimate as a direct metric.
- Inherited operator-locked decisions: capability reasoning kept, registry implementation dropped.

## Judge Synthesis

Both consultants reached the same content judgment — the dominant failure mode is under-extraction, not machinery leakage — and the only structural fork (directory vs flat doc) is now closed by mutual agreement.

- **Structure (the sole fork):** Resolved to the `r0-intel-method/` directory. Claude argued for the directory from the start; Codex initially recommended the flat doc, then conceded in its rebuttal ("synthesize toward `.claude/skills/_shared/libraries/r0-intel-method/` with a local `INDEX.md` and stage-addressable method files") and again in its deeper round. The host-convention evidence is decisive (14 concept folders vs 1 flat `.md`), and Codex's own "many reference parts → folder" criterion qualifies this seven-stage leaf outright. Authorship aside, the directory wins on host-codebase fit. Codex's framing refinement is adopted: flat markdown is a permitted lone exception here, so the decision is recorded as breadth-driven for this leaf rather than a universal ban on flat libraries.
- **Opportunity-score fidelity:** Adopted from Claude's catch, affirmed by Codex. The formula carries `demand ≈ volume (log-scaled)` under the analyst-judgement label.
- **OCEAN ownership:** Both independently reached the same cut; recorded as settled with 07s as the seam arbiter.
- **Ahrefs breaker-vs-doctrine + source-ledger discipline:** Adopted from Codex, affirmed by Claude; both fold into the checklist.

No residual fork; `## Decision` is final and the leaf is ready for approval.

## Decision

Author the R0 method as the concept directory `.claude/skills/_shared/libraries/r0-intel-method/` with seven per-stage component docs (`brief-intake.md`, `harvest-to-saturation.md`, `voc-mining.md`, `input-distillation.md`, `recon.md`, `intel-sources.md`, `keyword-opportunity.md`) plus a lightweight `INDEX.md` (component list + source map + R0 spine only). Mine SKILL.md bodies + kits, not just library guides, via a source ledger re-read before prose. Keep the Ahrefs non-substitution doctrine and graceful-degradation (estimate-and-label) and name the breaker-vs-doctrine split in `intel-sources.md`; drop the breaker/HALT exit-code mechanics, client code, secret-env, wiring, and execution lane. Transcribe the opportunity-score formula and its analyst-judgement label exactly. Hold the OCEAN *application* rules here and cross-reference 02p for the measurement primitive; leave cross-library coherence and the OCEAN seam to 07s. The folder shape is breadth-driven for this leaf and does not bind small single-contract sibling leaves. Name the host client knowledgebase at `.spec/shared/business/` as R0's produced-intel destination (normalizing any source-repo output path) and cross-reference `.claude/skills/_shared/business-data-discovery.md`, while keeping the produces/handoff write-wiring excluded.

## Dependencies

- 02p (substrate-ontology) owns the OCEAN measurement primitive this leaf cross-references; 02p need not complete first, but the cross-reference target must resolve by the 07s coherence pass.
- 07s (coherence) arbitrates cross-library reconciliation, the OCEAN seam, and any over-generalization of the folder decision.
- 01p (persuasion-doctrine) owns the brain-layer/valence canon this leaf ties to.

## Detailed Checklist

### Workstream A — Directory + source ledger
- [ ] Create the concept directory `.claude/skills/_shared/libraries/r0-intel-method/` (not a flat `r0-intel-method.md`).
- [ ] Build a source ledger from the exact R0 surfaces below and re-read each source file before writing target prose (anti-under-extraction discipline).
- [ ] Do NOT author a `SKILL.md` inside the folder; no inputs/produces/handoff wiring, no execution lane.

### Workstream B — Intake + harvest
- [ ] `brief-intake.md`: 7 intake categories (business identity, offerings, audience, goals, constraints, differentiators, known assets) + the "unknown — to gather in R0 intel" hypothesis-labeling rule — mined from `intel-ingest-brief/SKILL.md` (no library exists).
- [ ] `harvest-to-saturation.md`: SERP-map strategic fallback; brain-layer tagging of winners; the saturation loop; per-source depth-floor table; noveltyThreshold (<10% new docs stops a source class); depth-of-research as a trust signal; every target locale gets its own full pass (no auto-translate); premium competitor count 8–15 (direct + adjacent + aggregator), not 2–3 [intel-harvest SKILL.md + harvest-plan-guide.md]. (sweep G10)

### Workstream C — VOC + distillation
- [ ] `voc-mining.md`: market-voice (category-convention teardown) + gaps taxonomy (content / unanswered-questions / message / trust / whitespace).
- [ ] `voc-mining.md`: VOC source-selection heuristics — which source reveals which signal (competitor 3-star reviews → unmet needs + switching triggers; PAA + autocomplete → demand-side phrasing; support/sales notes → real objections) [voc-mining-guide.md]. (sweep G4)
- [ ] `voc-mining.md`: vocabulary map structure (customer term ↔ brand/industry term ↔ "use in copy?") + theme ranking by frequency × intensity (not frequency alone) [voc-mining-guide.md]. (sweep G5)
- [ ] `input-distillation.md`: 16 inputs; old→limbic→new priming (old+limbic primary); verbatim relatability-fuel designation; one-line prescription-seed per input; confidence-tagging of inferences.
- [ ] `input-distillation.md`: OCEAN *application* rules embedded in the distillation method (distinct from 02p's ontology) — always produce two profiles, brand AND audience (the match/mismatch is the point); Neuroticism-is-affect-only, topical fear words (licence/safe/risk) route to the trust-ledger, not N; self-presented·directional fallback for thin/new brands (score from own-site copy + manifesto, labeled "self-presented · directional"); honor "insufficient" per trait series, not for the whole trait; the LLM may refine within the tool's range but not outside it. Cross-reference 02p for the lexicon + `MIN_HITS=3` + score/half/range math; do not re-transcribe [input-distillation-guide.md]. (sweep G1, must-fold)
- [ ] `input-distillation.md`: archetype classification procedure — pick a dominant + one supporting from the 12-archetype Jungian set; OCEAN scores personality, archetype supplies the story engine for R3/R4; justify from evidence (brand narrative + customer story-language) [input-distillation-guide.md]. (sweep G2, must-fold)
- [ ] `input-distillation.md`: awareness-stage read-method — the Schwartz five-stage spread (unaware → problem → solution → product → most-aware) across segments conditions message depth + channel selection [input-distillation-guide.md]. (sweep G3)

### Workstream D — Recon + sources + keywords
- [ ] `recon.md`: four tagging axes (theme/intent/valence/brain-layer); valence taxonomy (pain·fear, desire·aspiration, trust·distrust, delight·pride); breadth-first-then-distill rule.
- [ ] `recon.md`: SERP recon observation rules — the SERP-features checklist (organic, ads count, PAA, local pack, featured snippet + "claimed by whom", video, images, shopping, reviews/stars, sitelinks, knowledge panel); PAA tree expansion 1–2 chaining levels; every gap pairs with a concrete opportunity [serp-recon-guide.md]. (sweep G6)
- [ ] `recon.md`: serp-map roll-up synthesis across all terms — feature frequency, recurring competitors, intent distribution, top opportunities ranked [serp-recon-guide.md]. (sweep G7)
- [ ] `intel-sources.md`: direct-vs-indirect indicator taxonomy; Ahrefs non-substitution doctrine (keep doctrine, drop breaker/HALT exit-code mechanics); **name the breaker-vs-doctrine split** — the source runtime hard-blocks on absent Ahrefs while the portable method labels-as-estimate, so a reader neither over-blocks engine-free use nor treats an estimate as a direct metric.
- [ ] `intel-sources.md`: capability graceful-degradation logic (knowledge, not the registry) — Ahrefs absent → estimate authority from native SERP + visible backlinks, mark "estimate"; GSC absent → infer demand from keyword tools / SERP, mark "estimate"; halt only if no source at all; plus the mandatory snapshot per-row provenance (kind / source / date on every row) [intel-sources-guide.md]. (sweep G11)
- [ ] `keyword-opportunity.md`: fork-seeds downstream-propagation law; KD≠difficulty-to-you; lead-with-emotion read; intent→brain-layer map; opportunity-score transcribed exactly under the "Opportunity score (analyst judgement — label it)" header — `demand × winnability × brand-fit`, `demand ≈ volume (log-scaled)`, `winnability ≈ (100−KD) tempered by DR`; quick-wins = high volume × low KD × high fit.
- [ ] `keyword-opportunity.md`: keyword cost-discipline + call sequencing — each Ahrefs call ≥50 units; prefer matching-terms first, then keyword-overview only on the shortlist; top ~5 rivals for the gap; one pass per locale [keyword-opportunity-guide.md]. (sweep G8)
- [ ] `keyword-opportunity.md`: KD field-name asymmetry — site-explorer uses `keyword_difficulty`, keywords-explorer uses `difficulty` (both 0–100); read the right field per endpoint [keyword-opportunity-guide.md]. (sweep G9)

### Workstream E — INDEX + verification (preservation)
- [ ] `INDEX.md`: component list + source map + R0 spine (brief → harvest → VOC/distillation → recon → sources → keyword opportunity feeds the fork-seeds); the spine names R0's output destination — the produced client knowledgebase at `.spec/shared/business/` — with a cross-reference to `.claude/skills/_shared/business-data-discovery.md`, without importing produces/handoff write-wiring. Contents-and-spine only; no cross-library coherence, no OCEAN-seam resolution (07s owns both).
- [ ] Each R0 method reproducible from the directory alone (incl. all body-only norms enumerated above).
- [ ] Capability reasoning described without the registry implementation.
- [ ] No Ahrefs/GSC client code, secret-env, breaker/HALT exit-code mechanics, skill-execution lane, handoff frontmatter, or `SKILL.md` present.

## Acceptance Criteria

- Each R0 method (brief intake, harvest depth-floors + novelty cutoff, market-voice/gaps, recon valence taxonomy + four axes, distillation prescription-seed + confidence, non-substitution rule, fork-seeds propagation, intent→brain-layer map, opportunity-score formula with analyst-judgement label + log-scaled demand) is reproducible from the directory.
- The output is the concept directory `.claude/skills/_shared/libraries/r0-intel-method/` with the seven per-stage components + a lightweight `INDEX.md`.
- `intel-sources.md` names the breaker-vs-doctrine split; capability reasoning is described without the registry implementation.
- OCEAN *application* rules are present; the measurement primitive is cross-referenced to 02p, not re-transcribed.
- No client code, secret-env, breaker/HALT mechanics, execution lane, handoff frontmatter, or `SKILL.md` in the output.

## Constraints And Exclusions

- No Ahrefs/GSC client code, no secret-env mechanics, no skill-execution lane or handoff frontmatter.
- Keep the Ahrefs non-substitution doctrine; drop the breaker/HALT exit-code mechanics.
- Cross-reference 02p (substrate/OCEAN measurement primitive) and 01p (brain-layer/valence); do not re-extract them.
- The local `INDEX.md` stays contents-and-spine only; cross-library coherence and the OCEAN seam belong to 07s.
- The folder decision is breadth-driven for this leaf; do not promote it into a universal rule that bans flat single-contract libraries.
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The full R0 intel method (intake → keyword opportunity, incl. all SKILL.md-body-only norms) exists engine-free as the concept directory `.claude/skills/_shared/libraries/r0-intel-method/` (seven per-stage components + lightweight `INDEX.md`), machinery stripped, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-ingest-brief/SKILL.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-harvest/libraries/harvest-plan-guide.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-mine-voc/` (SKILL.md + kit + voc-mining-guide.md + input-distillation-guide.md)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-recon/` (libraries + SKILL.md)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-sweep/` (SKILL.md + intel-sources-guide.md)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/` (SKILL.md + kit/quickref + keyword-opportunity-guide.md)
- `.claude/skills/_shared/libraries/` (target landing home; folder-per-concept convention confirmed: 14 concept dirs + 1 flat `.md`)
- `.spec/shared/business/` (host client knowledgebase — R0's produced-intel destination; empty in this checkout)
- `.claude/hooks/infrastructure/paths.ts` (`businessDir()`/`businessPath()` resolve `.spec/shared/business`)
- `.claude/docs/framework-overview.md` (`.spec/shared/business/` = "Your brand, goals, etc."; orchestrator reads brand info from it)
- `.claude/skills/_shared/business-data-discovery.md` (shared business-data discovery convention to cross-reference)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **SKILL.md duality (extended):** several R0 interpretive norms live ONLY in SKILL.md bodies / kits, not the library guide. Resolved: this leaf's sources explicitly include the relevant SKILL.md bodies + kits, engine-stripped; build a source ledger and re-read each before writing.
- **Capability reasoning vs registry:** direct-vs-indirect taxonomy + non-substitution are knowledge; the registry implementation is machinery. Resolved: keep the reasoning, drop the implementation.
- **Ahrefs breaker vs capability doctrine:** `intel-sweep/SKILL.md` and `intel-keywords/SKILL.md` enforce an Ahrefs runtime breaker, while `intel-sweep/libraries/intel-sources-guide.md` preserves the engine-free capability taxonomy where absent Ahrefs becomes marked estimates and only total source absence halts. Resolved: keep the capability/non-substitution doctrine as method knowledge, name the breaker-vs-doctrine split in `intel-sources.md`, and record the hard breaker as source-engine machinery to exclude.
- **Host structure convention:** `.claude/skills/_shared/libraries/` is folder-per-concept (14 concept dirs + 1 flat `.md`, `html-artifact-fidelity.md`). Resolved: this leaf lands as the `r0-intel-method/` directory; the flat shape is a permitted lone exception, so the folder decision is scoped as breadth-driven for this leaf, not a universal mandate.
- **Opportunity-score fidelity:** the source states `score = demand × winnability × brand-fit` with `demand ≈ volume (log-scaled)` under the "analyst judgement — label it" header. Resolved: transcribe the formula and its honesty label verbatim so a labeled estimate is not read as a measured metric.
- **OCEAN double-ownership:** the distillation *application* rules live here; the *measurement primitive* (lexicon, `MIN_HITS=3`, score/half/range math) is 02p's. Resolved: cross-reference 02p; 07s arbitrates the exact seam.
- **Client knowledgebase destination:** R0's produced intel lands in the host client knowledgebase at `.spec/shared/business/` (`.claude/hooks/infrastructure/paths.ts` `businessDir()`; `.claude/docs/framework-overview.md`), distinct from this leaf's method-doc home `.claude/skills/_shared/libraries/r0-intel-method/`. Resolved: the method docs name `.spec/shared/business/` as the output destination (normalizing any source-repo output path) and cross-reference `.claude/skills/_shared/business-data-discovery.md`, while the produces/handoff write-wiring stays excluded machinery.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the R0 intel-method core, retargeted to `_shared/libraries/`.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded two must-fold items (G1 OCEAN scoring rules embedded in the distillation method — procedural, distinct from 02p's ontology; G2 archetype classification procedure) and nine operational-precision nice-to-haves (G3 awareness-stage read; G4 VOC source heuristics; G5 vocabulary map + freq×intensity ranking; G6 SERP-features checklist + PAA depth; G7 serp-map roll-up; G8 Ahrefs cost-discipline; G9 KD field-name asymmetry; G10 harvest multi-locale + competitor count; G11 capability graceful-degradation + snapshot provenance). Sweep verdict: core R0 method complete; G1/G2 are distillation-method rules a doc-only reader would otherwise lose.
- Planning synthesis: merged both consultant positions + both rebuttal addendums + the operator-requested deeper rounds into one decision brief. The single fork (directory vs flat doc) closed by mutual agreement on `.claude/skills/_shared/libraries/r0-intel-method/` (directory), grounded in the live host convention (14 concept dirs + 1 flat `.md`); folder decision scoped as breadth-driven, not universal. Adopted the opportunity-score fidelity catch (analyst-judgement label + log-scaled demand), the OCEAN application/measurement cut (07s arbitrates the seam), the Ahrefs breaker-vs-doctrine naming in `intel-sources.md`, and the source-ledger re-extraction discipline. No residual fork; decision final, awaiting approval to begin implementation planning.
- Post-synthesis operator note: accounted for the host client knowledgebase at `.spec/shared/business/` (confirmed live via `.claude/hooks/infrastructure/paths.ts` `businessDir()` and `.claude/docs/framework-overview.md`). Recorded it as R0's produced-intel destination the method docs must name (cross-referencing `.claude/skills/_shared/business-data-discovery.md`), distinct from this leaf's method-doc home in `_shared/libraries/`; produces/handoff write-wiring stays excluded. Decision unchanged; still awaiting approval.

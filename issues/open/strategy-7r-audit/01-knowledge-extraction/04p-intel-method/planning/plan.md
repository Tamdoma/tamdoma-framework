# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/04p-intel-method/`

## User Intent Snapshot

Extract the R0 intelligence method — brief intake through keyword opportunity — from the library guides AND the skill method bodies/kits.

- **Requested change:** Consolidate the R0 method knowledge (intake, harvest-to-saturation, VOC mining, input distillation, recon, intel-source reasoning, keyword opportunity) into one engine-free method doc, mining the SKILL.md bodies and kit/quickref files for interpretive norms that never made it into the library guides.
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

A portable intel-method doc captures: brief intake (7 categories + the "unknown — to gather in R0 intel" hypothesis-labeling rule); harvest-to-saturation (depth-floors, novelty cutoff <10% new docs stops a source class, brain-layer tagging, SERP-map strategic fallback; depth-of-research is itself a trust signal); VOC mining (market-voice teardown + gaps taxonomy: content/unanswered-questions/message/trust/whitespace); input distillation (16 inputs, old→limbic→new priming with old+limbic primary, verbatim relatability-fuel designation, one-line prescription-seed per input, confidence-tagging of inferences); recon collection (four axes — theme/intent/valence/brain-layer — with the valence taxonomy: pain·fear, desire·aspiration, trust·distrust, delight·pride; breadth-first-then-distill); intel-sources (direct vs indirect taxonomy + Ahrefs non-substitution doctrine); keyword opportunity (fork-seeds downstream-propagation law, KD≠difficulty-to-you, lead-with-emotion read, intent→brain-layer map, opportunity-score = demand × winnability × brand-fit where winnability ≈ 100−KD tempered by DR, quick-wins = high volume × low KD × high fit).

## Scope Of The Leaf

The R0 method, knowledge only, mined from library guides + SKILL.md bodies + kits across the six intel-* skills. Output home: `.claude/skills/_shared/libraries/` (e.g. `r0-intel-method.md`), engine-free.

## Non-Goals

- Ahrefs/GSC client code, secret-env mechanics, the Ahrefs breaker/HALT exit-code mechanics (keep only the non-substitution doctrine).
- The `_shared/intel/` TS runtime (fetchers, connectors, corpus store, capability registry).
- The substrate ontology (02p) and the OCEAN scoring (02p) — cross-reference only.
- inputs/produces/handoff wiring and the skill-execution lane.
- Building the R0 phases of the 7R-audit blueprint (08s) or its skills (09s).

## Deliverables

- Engine-free R0 intel-method doc landed under `.claude/skills/_shared/libraries/` capturing every method, rubric, taxonomy, table, and interpretive norm above (incl. the body-only norms).

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 4; the 04p breakdown entry; the SKILL.md-duality and report-build Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/`; drop wiring + client code; keep doctrines/rubrics.

## Findings

- The decisive risk is under-extraction: a library-only pass misses the Ahrefs non-substitution rule (intel-sweep), KD≠difficulty + lead-with-emotion (intel-keywords), priming + relatability-fuel designation (intel-mine-voc), market-voice/gaps taxonomy (intel-mine-voc kit), the brief-intake categories (intel-ingest-brief — no library), and the saturation cutoff (intel-harvest). The leaf's sources MUST explicitly include the SKILL.md bodies + kits, not just the library docs.
- Capability reasoning (direct-vs-indirect indicator taxonomy, non-substitution) is knowledge; the capability *registry implementation* is machinery.
- The opportunity-score formula must be transcribed exactly (demand × winnability × brand-fit; winnability ≈ 100−KD tempered by DR) to be reproducible.

## Recommended Direction

Consolidate the R0 guides, kits, AND SKILL.md method bodies into one method doc, keeping procedures, rubrics, taxonomies, tables, and interpretive norms; drop inputs/produces/handoff wiring and the Ahrefs breaker/HALT exit-code mechanics (keep the non-substitution doctrine). Cross-reference 02p for the substrate/OCEAN and 01p for the brain-layer/valence ties.

## Decision Framing

- **One method doc vs per-stage docs:** Recommended: one `r0-intel-method.md` with clear sub-sections per stage (intake/harvest/VOC/distillation/recon/sources/keywords); revisit at 07s.
- **Body-mining discipline:** sources explicitly include SKILL.md bodies + kits. Settled (anti-under-extraction).
- Inherited operator-locked decisions: capability reasoning kept, registry implementation dropped.

## Detailed Checklist

### Workstream A — Intake + harvest
- [ ] Brief-intake 7 categories (business identity, offerings, audience, goals, constraints, differentiators, known assets) + the "unknown — to gather in R0 intel" hypothesis-labeling rule.
- [ ] Harvest-plan: SERP-map strategic fallback; brain-layer tagging of winners; the saturation loop; per-source depth-floor table; noveltyThreshold (<10% new docs stops a source class); depth-of-research as a trust signal.
- [ ] Harvest norms: every target locale gets its own full pass (no auto-translate); premium competitor count is 8–15 (direct + adjacent + aggregator), not 2–3 [intel-harvest SKILL.md + harvest-plan-guide.md]. (sweep G10)

### Workstream B — VOC + distillation
- [ ] VOC mining: market-voice (category-convention teardown) + gaps taxonomy (content / unanswered-questions / message / trust / whitespace).
- [ ] VOC source-selection heuristics: which source reveals which signal (competitor 3-star reviews → unmet needs + switching triggers; PAA + autocomplete → demand-side phrasing; support/sales notes → real objections) [voc-mining-guide.md]. (sweep G4)
- [ ] Vocabulary map structure (customer term ↔ brand/industry term ↔ "use in copy?") + theme ranking by frequency × intensity (not frequency alone) [voc-mining-guide.md]. (sweep G5)
- [ ] Input distillation: 16 inputs; old→limbic→new priming (old+limbic primary); verbatim relatability-fuel designation; one-line prescription-seed per input; confidence-tagging of inferences.
- [ ] OCEAN scoring rules embedded in the distillation method (distinct from 02p's ontology): always produce two profiles — brand AND audience (the match/mismatch is the point); Neuroticism-is-weakest, topical fear words (licence/safe/risk) route to the trust-ledger, not N; self-presented-directional fallback for thin/new brands (score from own-site copy + manifesto, labeled "self-presented · directional"); honor "insufficient" per trait series, not for the whole trait; the LLM may refine within the tool's range but not outside it [input-distillation-guide.md]. (sweep G1, must-fold)
- [ ] Archetype classification procedure: pick a dominant + one supporting from the 12-archetype Jungian set; OCEAN scores personality, archetype supplies the story engine for R3/R4; justify from evidence (brand narrative + customer story-language) [input-distillation-guide.md]. (sweep G2, must-fold)
- [ ] Awareness-stage read-method: the Schwartz five-stage spread (unaware → problem → solution → product → most-aware) across segments conditions message depth + channel selection [input-distillation-guide.md]. (sweep G3)

### Workstream C — Recon + sources + keywords
- [ ] Recon collection: four tagging axes (theme/intent/valence/brain-layer); valence taxonomy (pain·fear, desire·aspiration, trust·distrust, delight·pride); breadth-first-then-distill rule.
- [ ] SERP recon observation rules: the SERP-features checklist (organic, ads count, PAA, local pack, featured snippet + "claimed by whom", video, images, shopping, reviews/stars, sitelinks, knowledge panel); PAA tree expansion 1–2 chaining levels; every gap pairs with a concrete opportunity [serp-recon-guide.md]. (sweep G6)
- [ ] serp-map roll-up synthesis across all terms: feature frequency, recurring competitors, intent distribution, top opportunities ranked [serp-recon-guide.md]. (sweep G7)
- [ ] Intel-sources: direct-vs-indirect indicator taxonomy; Ahrefs non-substitution doctrine (keep doctrine, drop breaker/HALT exit-code mechanics).
- [ ] Capability graceful-degradation logic (knowledge, not the registry): Ahrefs absent → estimate authority from native SERP + visible backlinks, mark "estimate"; GSC absent → infer demand from keyword tools / SERP, mark "estimate"; halt only if no source at all; plus the mandatory snapshot per-row provenance (kind / source / date on every row) [intel-sources-guide.md]. (sweep G11)
- [ ] Keyword opportunity: fork-seeds downstream-propagation law; KD≠difficulty-to-you; lead-with-emotion read; intent→brain-layer map; opportunity-score = demand × winnability × brand-fit (winnability ≈ 100−KD tempered by DR); quick-wins = high volume × low KD × high fit.
- [ ] Keyword cost-discipline + call sequencing: each Ahrefs call ≥50 units; prefer matching-terms first, then keyword-overview only on the shortlist; top ~5 rivals for the gap; one pass per locale [keyword-opportunity-guide.md]. (sweep G8)
- [ ] KD field-name asymmetry: site-explorer uses `keyword_difficulty`, keywords-explorer uses `difficulty` (both 0–100) — read the right field per endpoint [keyword-opportunity-guide.md]. (sweep G9)

### Workstream D — Verification (preservation)
- [ ] Each R0 method reproducible from the doc (incl. all body-only norms enumerated above).
- [ ] Capability reasoning described without the registry implementation.
- [ ] No Ahrefs/GSC client code, secret-env, skill-execution lane, or handoff frontmatter present.

## Acceptance Criteria

- Each R0 method (brief intake, harvest depth-floors + novelty cutoff, market-voice/gaps, recon valence taxonomy + four axes, distillation prescription-seed + confidence, non-substitution rule, fork-seeds propagation, intent→brain-layer map, opportunity-score formula) is reproducible from the doc.
- Capability reasoning is described without the registry implementation.
- No client code, secret-env, execution lane, or handoff frontmatter in the output.

## Constraints And Exclusions

- No Ahrefs/GSC client code, no secret-env mechanics, no skill-execution lane or handoff frontmatter.
- Keep the Ahrefs non-substitution doctrine; drop the breaker/HALT exit-code mechanics.
- Cross-reference 02p (substrate/OCEAN) and 01p (brain-layer/valence); do not re-extract them.
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The full R0 intel method (intake → keyword opportunity, incl. all SKILL.md-body-only norms) exists engine-free under `_shared/libraries/`, machinery stripped, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-ingest-brief/SKILL.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-harvest/libraries/harvest-plan-guide.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-mine-voc/` (SKILL.md + kit)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-recon/` (libraries + SKILL.md)
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-sweep/SKILL.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/` (SKILL.md + kit/quickref)
- `.claude/skills/_shared/libraries/` (target landing home)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **SKILL.md duality (extended):** several R0 interpretive norms live ONLY in SKILL.md bodies / kits, not the library guide. Resolved: this leaf's sources explicitly include the relevant SKILL.md bodies + kits, engine-stripped.
- **Capability reasoning vs registry:** direct-vs-indirect taxonomy + non-substitution are knowledge; the registry implementation is machinery. Resolved: keep the reasoning, drop the implementation.
- **Ahrefs breaker vs capability doctrine:** `intel-sweep/SKILL.md` and `intel-keywords/SKILL.md` enforce an Ahrefs runtime breaker, while `intel-sweep/libraries/intel-sources-guide.md` preserves the engine-free capability taxonomy where absent Ahrefs becomes marked estimates and only total source absence halts. Resolved: this leaf keeps the capability/non-substitution doctrine as method knowledge and records the hard breaker as source-engine machinery to exclude.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the R0 intel-method core, retargeted to `_shared/libraries/`.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded two must-fold items (G1 OCEAN scoring rules embedded in the distillation method — procedural, distinct from 02p's ontology; G2 archetype classification procedure) and nine operational-precision nice-to-haves (G3 awareness-stage read; G4 VOC source heuristics; G5 vocabulary map + freq×intensity ranking; G6 SERP-features checklist + PAA depth; G7 serp-map roll-up; G8 Ahrefs cost-discipline; G9 KD field-name asymmetry; G10 harvest multi-locale + competitor count; G11 capability graceful-degradation + snapshot provenance). Sweep verdict: core R0 method complete; G1/G2 are distillation-method rules a doc-only reader would otherwise lose.

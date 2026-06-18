# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/02p-substrate-ontology/`

## User Intent Snapshot

Extract the entire AUDIENCE+CONCEPT substrate plus the OCEAN trait knowledge into engine-free canon.

- **Requested change:** Lift the whole `audience-concept-substrate.md` (§0 and §§1–10, including the §7 prescription×channel table) and the OCEAN trait lexicon + scoring rubric (trapped in TypeScript) into portable methodology.
- **Outcome sought:** A reader can reproduce every audience/concept input and its 7R feed, the §0 entry-point flip, the dependency graph + consequence rules + pipeline/branching/procedure, the §7 prescription×channel table, the OCEAN match/mismatch signal, the RawDoc evidence schema, the saturation depth-floors, and the OCEAN trait lexicon + reproducible scoring — without the source repo.
- **Why this matters now:** The substrate is the input ontology that fuels every 7R prescription; it currently lives as a pre-build *concept doc* and the OCEAN knowledge is welded into runtime TS. The `strategy` workspace's blueprint and skills cannot be built without this canon.
- **Constraints and exclusions:** No harvest TS runtime, no connectors, no corpus-store / capability-registry / OCEAN implementation code — data shapes and rubrics only.
- **Decision trigger:** Complete when §0 + §§1–10 + the OCEAN lexicon/rubric are captured engine-free and OCEAN scoring is reproducible from the doc alone.

## Observed Symptom

The substrate is a pre-build concept doc and the OCEAN knowledge is trapped in TypeScript. The §0 thesis, §2 consequence rules, §7 channel table, §8 decisions, §9 evidence schema, and §10 posture risk being skipped as "build-plan context." The OCEAN trait knowledge (lexicon + scoring) is only retrievable by reading runtime code.

Source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `concept/audience-concept-substrate.md` — the whole substrate ontology (§0–§10).
- `.claude/skills/_shared/intel/harvest/ocean-lexicon.ts` — EN/DE/HR high/low-pole trait lexicon.
- `.claude/skills/_shared/intel/harvest/ocean-signals.ts` — the evidence-bounded scoring rubric.

## Expected Behavior

A portable substrate ontology defines: every audience/concept input and its 7R feed; the §0 entry-point flip; the dependency graph + consequence rules + pipeline/branching/per-element procedure; the §7 prescription×channel table; the brand/audience OCEAN match-mismatch signal; the RawDoc evidence schema; the saturation depth-floors; and the OCEAN trait lexicon + reproducible scoring (threshold + score/half/range formulas + N-affect-only rule).

## Scope Of The Leaf

The WHOLE `audience-concept-substrate.md` plus OCEAN lexicon/signals as knowledge. This leaf is the **sole reader/owner** of `audience-concept-substrate.md` (incl. §7).

Named-surface inventory:
- **§0** entry-point-flip thesis — audience+concept replaces the SEO-audit as the factory front door; SEO demoted to one R1/R7 channel input.
- **§1** ontology — each input's 7R-feed column (geography, culture, psychology, JTBD; brand-job, tone, brand+audience OCEAN, archetype, category codes, whitespace, awareness journey, demand landscape, channel-presence, trust/objection ledger, values/worldview).
- **§2** dependency graph AND its if→then consequence rules, incl. the **VOC-overrides-assumptions-everywhere** law.
- **§3** order-of-operations pipeline.
- **§4** conditional/branching rules.
- **§5** per-element production procedure.
- **§6** intelligent-harvest source map.
- **§7** the 7R × prescription × channel table (journey-level knowledge that physically lives here; 03p cross-references it, does not re-extract).
- **§8** locked decisions — incl. brand+audience OCEAN **match/mismatch** as a first-class signal for tone and message.
- **§9** the RawDoc evidence schema and distillation tags that live EMBEDDED in the build-plan section (data shapes only).
- **§10** premium "saturation-not-sampling" posture + depth-floor table + saturation loop.
- **OCEAN lexicon** — EN/DE/HR high/low-pole words, preserving the **Neuroticism = affect-words-only** validity rule (topic-fears route to the trust-ledger; N stays least-reliable).
- **OCEAN scoring** — `MIN_HITS=3` → null-when-thin; `score = round(clamp(50 + 50×(high−low)/total, 0, 100))`; `range_half = round(clamp(35/sqrt(total), 4, 30))`; `range = [clamp(score−half,0,100), clamp(score+half,0,100)]`.
- Output home: two peer library folders under `.claude/skills/_shared/libraries/` — `audience-concept-substrate/audience-concept-substrate.md` + `ocean/ocean.md` (one combined OCEAN doc), engine-free. (Resolved at synthesis — see `## Decision`.)

## Non-Goals

- The §9 harvest TS runtime layers (fetchers, connectors, corpus-store, capability-registry, OCEAN *implementation*) — machinery, excluded.
- The intel *method* narrative (harvest/VOC/recon/keywords procedures) — owned by 04p; this leaf owns the substrate ontology + the data shapes embedded in §9, not the R0 method. §6 is captured as the source→input *map*, not expanded into 04p's method narrative.
- Re-extracting the journey sequence (03p) beyond physically carrying the §7 table that lives in this doc.
- Any skill/blueprint that consumes the substrate — phase 03.

## Deliverables

- Engine-free substrate ontology (§0 + §§1–10) landed at `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`, including the §7 prescription×channel table, with a cross-reference to `ocean/` at the OCEAN signal points (§1 brand+audience OCEAN input; §8 match/mismatch signal).
- An engine-free combined OCEAN knowledge doc at `.claude/skills/_shared/libraries/ocean/ocean.md`: the EN/DE/HR lexicon + the exact scoring rubric (threshold + three formulas + N-affect-only rule) + the `TraitSignal` output shape + the honest-limits epistemics, separated from the TS.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 2; the 02p breakdown entry; the substrate §7-ownership and §9-schema Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/`; data shapes + rubrics only, drop the TS.
- Both consultant files (`planning/claude.md`, `planning/codex.md`): two independent positions, one rebuttal each, plus Claude's operator-requested second-round rebuttal-of-rebuttal.
- Live host surface `.claude/skills/_shared/libraries/` (folder-convention scan that resolves the output-placement fork).

## Findings

- §9 is titled "Build Plan — Harvest + VOC Engine (component #1)" and is predominantly machinery; only the RawDoc shape and distillation tags are knowledge lines embedded inside it. The leaf must be worded so it cannot lift the whole of §9 — at field-list granularity, not as a section to "summarize."
- The §7 prescription×channel table physically lives in this doc but is journey-level knowledge; ownership is resolved to 02p (sole reader) with 03p cross-referencing at integration.
- OCEAN reproducibility requires transcribing the exact threshold + formulas (not a qualitative paraphrase) and preserving the Neuroticism-affect-only validity rule as a design decision.
- The §0 thesis (audience+concept replaces SEO-audit as front door) is the conceptual hinge for the whole strategy workspace; it must not be dropped as preamble.
- The OCEAN lexicon carries domain-tuned pilot seed tokens (`cove`/`dolphin`/`wild`; a FruFru-pilot Neuroticism example); these are real source content but must be flagged as re-tunable pilot examples, not universal psychometric canon.
- Host-convention finding: `.claude/skills/_shared/libraries/` is 14 per-topic folders + 1 legacy loose file (`html-artifact-fidelity.md`). Every multi-file folder groups facets of ONE topic behind an INDEX/SKILL entry point; single-doc folders are topic-named with one doc (`markdown-leak-walker/markdown-leak-walker.md`, `copywriting/joanna-wiebe-methodology.md`). No folder bundles two independent topics.

## Recommended Direction

Lift §0 + §§1–10 intact as the sole owner of `audience-concept-substrate.md`. Extract the RawDoc shape + distillation tags from WITHIN §9 while leaving §9's TS-runtime / connectors / corpus-store / orchestrator layers behind as machinery. Transcribe the EN/DE/HR trait lexicon (preserving N=affect-only; topic-fears → trust-ledger) and the exact scoring rubric as data+method, dropping the TS. Land the result as two peer engine-free library folders.

## Decision Framing

All planning forks are resolved after synthesis; none remain open for a user call.

- **§7 table home:** stays physically in the substrate doc (02p owns it); 03p cross-links. Settled.
- **OCEAN packaging:** one combined `ocean.md` (lexicon + scoring as one reproducible unit). Settled — both consultants agree the rubric is meaningless without the lexicon it counts.
- **§9 extraction boundary:** extract ONLY the §9.1 `RawDoc` shape + the §9.3 distillation tags by exact field name; everything else in §9 is machinery. Settled (anti-over-lift wording + negative grep gate required).
- **Output placement:** two peer library folders (`audience-concept-substrate/` + `ocean/`) vs one shared folder holding both docs. Settled toward two peer folders on host-convention evidence — see `## Judge Synthesis`.

## Judge Synthesis

Both consultants ran independent positions, one rebuttal round each, and — at operator request — a second-round rebuttal-of-rebuttal from Claude. Judged on the merits with authorship set aside, the two positions converged almost entirely; one placement fork remained, and it resolves on live host-convention evidence rather than taste.

**Where both sides landed (adopted as the contract):**
- Source-faithful lift of §0–§10 intact, with §7 owned here and 03p cross-referencing at 07s.
- Hard machinery boundary at §9: extract ONLY the two field-lists — §9.1 `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` and the §9.3 per-doc enrichment (`method` + distillation tags `theme, valence, brain-layer, which-input-it-feeds, confidence`); exclude connectors, corpus-store, capability-registry, orchestrator, and the component-ships list by name.
- OCEAN as one combined doc, with the exact `MIN_HITS=3` threshold and score/half/range formulas, the `TraitSignal` shape incl. `docs`/`terms`, source-filtered scoring, N=affect-only, and the honest-limits epistemics.
- Two source-faithful caveats both accept: §8's "still open" items recorded as open-at-source (not silently settled); OCEAN's domain-tuned seed tokens transcribed but flagged as re-tunable pilot examples.
- A negative verification gate (Codex's): grep the new docs for banned machinery terms used as instructions; substrate verified heading-by-heading against §0–§10, OCEAN verified field-by-field against both TS files.

**The one fork — output placement granularity.** Both sides agreed the output is foldered (not loose top-level files). They split on folder count: Codex's rebuttal landed on one folder, `audience-concept-substrate/`, holding both `audience-concept-substrate.md` and `ocean.md`; Claude's rebuttal and second round landed on two peer folders, `audience-concept-substrate/` and `ocean/`.

Resolved toward **two peer folders** on the live `_shared/libraries/` layout: every multi-file folder there groups facets of a single topic, and no folder bundles two independent topics — Codex's one-folder form would be the library's first. Codex's own premise (OCEAN will be cited by many later skills) argues for OCEAN as its own nameable home, and the host controls drift between related topics with cross-references (exactly how §7 is shared), not co-location. Trade-off accepted: the substrate doc must carry an explicit cross-reference to `ocean/` where it invokes trait scoring.

## Decision

- **Output:** two peer library folders — `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` and `.claude/skills/_shared/libraries/ocean/ocean.md`. No existing library covers either the substrate ontology or OCEAN scoring (absent primitives), and a per-topic folder is the established addition shape, so both folders are host-faithful additions, not parallel roots.
- **OCEAN packaging:** one combined `ocean.md` (lexicon + rubric together). Settled.
- **§9 boundary:** the two named field-lists only; everything else machinery. Settled.
- **§7 ownership:** 02p sole owner; 03p cross-references at 07s. Settled.
- **Cross-reference:** `audience-concept-substrate.md` links to `ocean/ocean.md` at the OCEAN match/mismatch signal (§8) and the §1 brand+audience OCEAN input.

Status: planning synthesized; phase awaits operator approval to begin implementation planning. No open fork requires a user call.

## Detailed Checklist

### Workstream A — Substrate body (§0–§8, §10)
- [ ] §0 entry-point flip thesis captured (audience+concept front door; SEO → one R1/R7 input).
- [ ] §1 every input + its 7R-feed column captured.
- [ ] §2 dependency graph + if→then consequence rules + VOC-overrides-assumptions law captured.
- [ ] §3 pipeline order-of-operations captured.
- [ ] §4 conditional/branching rules captured.
- [ ] §5 per-element production procedure captured.
- [ ] §6 intelligent-harvest source map captured as the source→input *map* (method column annotated, NOT expanded into 04p's R0 method narrative).
- [ ] §7 7R×prescription×channel table captured verbatim-faithful (owned here).
- [ ] §8 locked decisions captured — all three: keep all 7a–7h additions; brand/audience OCEAN match-mismatch as a first-class tone/message signal; harvest-first build order. (sweep G5 — name all three, not only OCEAN)
- [ ] §8 "still open" items (scrape posture/ethics, report length, channel catalogue) recorded as open-at-source, not silently converted into settled methodology.
- [ ] §10 saturation posture + per-source-class depth-floor table + saturation loop captured, incl. the concrete novelty threshold (>10% new themes → harvest deeper; else mark saturated) [§10.2]. (sweep G4)

### Workstream B — §9 embedded data shapes (anti-over-lift)
- [ ] Extract ONLY the §9.1 `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` schema and the §9.3 per-doc enrichment fields (`method` + the distillation tags `theme, valence, brain-layer, which-input-it-feeds, confidence`).
- [ ] Explicitly exclude §9's TS-runtime / connectors / corpus-store / capability-registry / orchestrator layers and the component-ships list — named, not just gestured at.

### Workstream C — OCEAN knowledge (from TS)
- [ ] Transcribe EN/DE/HR high/low-pole lexicon.
- [ ] Flag the domain-tuned seed tokens (`cove`/`dolphin`/`wild`; the FruFru-pilot N example) as re-tunable pilot examples inside a heuristic starter lexicon, not universal canon.
- [ ] Preserve N = affect-words-only validity rule; topic-fears route to trust-ledger; N is least-reliable.
- [ ] Transcribe `MIN_HITS=3` null-when-thin threshold.
- [ ] Transcribe score / range-half / range formulas exactly.
- [ ] Transcribe the `TraitSignal` output record shape — `{ trait, label, highHits, lowHits, docs, score, range, terms }` — preserving `docs` (evidence-width = count of corpus docs with ≥1 trait hit) and `terms` (distinct matched terms surfaced for auditor transparency) [ocean-signals.ts]. (sweep G1, must-fold)
- [ ] Preserve the OCEAN epistemics / honest-limits: heuristic, not a validated psychometric; poles overlap (one term can increment multiple traits); review corpora skew positive; treat output as evidence-weighted inference, never a measured constant [ocean-lexicon.ts / ocean-signals.ts headers]. (sweep G2, must-fold)
- [ ] Note that OCEAN can be scored on a source-filtered corpus subset (per-source-class profiles), which underwrites the brand-vs-audience OCEAN distinction [ocean-signals.ts sourceFilter]. (sweep G3)
- [ ] Drop the TS implementation entirely.

### Workstream D — Verification (preservation)
- [ ] OCEAN scoring reproducible from the doc alone (threshold + 3 formulas + N rule).
- [ ] Negative gate: grep the new docs for banned machinery terms used as instructions (connector / corpus-store / capability-registry / orchestrator implementation, TS runtime port); none present.
- [ ] Substrate output verified heading-by-heading against §0–§10; OCEAN verified field-by-field against both TS files.
- [ ] No TS runtime, connectors, corpus-store, capability-registry, or OCEAN implementation code present.
- [ ] §7 table present and consistent; flagged for 03p cross-reference at 07s.
- [ ] Output is two peer folders `_shared/libraries/audience-concept-substrate/` + `_shared/libraries/ocean/`; substrate doc cross-references `ocean/`.

## Acceptance Criteria

- §0 thesis, every substrate input, §2 consequence rules, §7 channel map, §8 decisions, §9-embedded evidence schema, and §10 depth-floors are captured.
- OCEAN scoring (threshold + score/half/range formulas + N-affect-only rule) is reproducible from the doc alone.
- No harvest TS runtime, connectors, or corpus-store/capability-registry/OCEAN implementation code in the output.
- Output lands engine-free as two peer library folders: `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` + `.claude/skills/_shared/libraries/ocean/ocean.md`, with the substrate doc cross-referencing `ocean/`.

## Constraints And Exclusions

- Data shapes and rubrics only — drop the TS. (Inherited operator-locked decision.)
- The leaf must not lift the whole of §9 (machinery).
- Sole owner of `audience-concept-substrate.md`; do not let 03p re-extract §7.
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The complete AUDIENCE+CONCEPT substrate (§0–§10, incl. §7) and the combined OCEAN lexicon + reproducible scoring exist engine-free as two peer folders under `_shared/libraries/` (`audience-concept-substrate/` + `ocean/`), machinery stripped, the substrate doc cross-referencing `ocean/`, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`
- `.claude/skills/_shared/libraries/` (target landing home; folder-convention scan that resolved the output-placement fork)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **OCEAN knowledge vs. code:** `ocean-lexicon.ts` / `ocean-signals.ts` carry genuine methodology inside machinery files. Resolved: lexicon + rubric is knowledge (in scope); TS implementation is machinery (excluded).
- **Substrate §7 ownership:** §7 physically lives here but is journey-level knowledge. Resolved: 02p is sole reader/owner of the whole substrate doc incl. §7; 03p cross-references at 07s.
- **Substrate §9 — schema vs build-plan machinery:** §9 is predominantly machinery; only RawDoc shape + distillation tags are knowledge. Resolved: extract only those embedded shapes (named field-lists); exclude the rest.
- **OCEAN scoring reproducibility:** only reproducible if `MIN_HITS=3` + the score/range formulas are transcribed exactly and N=affect-only is preserved. Resolved: this leaf must capture threshold, formulas, and the N rule.
- **Output placement vs library convention:** the seed implied a flat `_shared/libraries/` landing; the live surface organizes reusable knowledge as per-topic folders (14 folders, 1 legacy loose file), none bundling two topics. Resolved at synthesis: two peer folders `audience-concept-substrate/` + `ocean/`, matching the dominant convention.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the substrate-ontology core, retargeted to `_shared/libraries/`.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded two must-fold items (G1 `TraitSignal` output shape incl. `docs`/`terms`; G2 OCEAN epistemics + pole-overlap validity constraint) and three nice-to-haves (G3 source-filtered scoring; G4 §10.2 >10% novelty threshold; G5 all three §8 decisions). Sweep verdict: core §0–§10 + formulas complete; the two must-folds are TS-embedded knowledge needed to interpret/use OCEAN scores.
- Planning synthesis (Claude judge): both consultant positions + both rebuttals + Claude's operator-requested second-round rebuttal-of-rebuttal merged into one decision brief. Converged contract adopted (field-list §9 cut, combined OCEAN doc, §8 open-at-source, pilot-token re-tune flag, §6 source-map boundary, banned-term negative gate). The one fork (output placement) resolved on the live `_shared/libraries/` convention toward two peer folders `audience-concept-substrate/` + `ocean/`; no fork left for a user call.

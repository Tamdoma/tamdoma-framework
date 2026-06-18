# Position

The approved planning brief settled *what* to capture and *where* it lands; nothing about the substance is open. So the implementation position's whole job is to pin the *how* — the extraction order, the document-framing boundary, the two interleaved-machinery traps the planning brief does not name at execution granularity, the exact transcription mechanics, and the verification gates. I re-read all three live sources end to end for this pass, and the §0–§10 structure and every OCEAN formula match the brief exactly, so the execution risk is not "did we read it right" — it is "will the extractor pull knowledge out of fences where machinery and knowledge are physically interleaved, and not carry build-process framing across as if it were canon."

Four execution-grade facts shape the plan:

1. **Two folders, one doc each, no INDEX/SKILL.** The host's single-doc library folders carry exactly one topic-named `.md` and nothing else — `copywriting/joanna-wiebe-methodology.md`, `motion-vocabulary/README.md` (`.claude/skills/_shared/libraries/`). The multi-file folders (`digital-pr-angles/`) add `INDEX.md`/`SKILL.md` only because they hold *multiple* facet docs. Each of our two folders holds one doc, so the faithful shape is a bare `audience-concept-substrate/audience-concept-substrate.md` and `ocean/ocean.md` — adding an INDEX or SKILL would invent structure the convention does not use for one-doc folders.

2. **The §9 machinery and the §9 knowledge are interleaved inside one ASCII fence — this is the sharpest trap.** The §9.1 layers diagram contains the single knowledge line `normalize.ts → RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` sitting *between* the `connectors/`, `orchestrator.ts`, and `corpus-store.ts` machinery lines in the same code block (`audience-concept-substrate.md §9.1`). A section-level "lift then prune" cannot strip this safely — the extractor must reach *into* the fence, lift the one `RawDoc` field-list and the §9.3 per-doc enrichment field-list (`method` + `theme, valence, brain-layer, which-input-it-feeds, confidence` — `audience-concept-substrate.md §9.3`), and drop the surrounding diagram, the §9.2 connectors table, the corpus-store path, the §9.4 ships list, and the components #2/#3 forward-pointer.

3. **The source carries build-process framing that is not substrate knowledge and must not cross over.** The doc's front matter — `Status: concept for review. We conceptualize first, then build into the factory.` / `Author: drafted 2026-06-05` — and the title suffix `(conceptualization, pre-build)` are workflow scaffolding from when this was a pre-build concept (`audience-concept-substrate.md` head). And §10.3 "Consequence for build" is pure engine guidance ("connectors paginate/recurse, the orchestrator runs the saturation loop, the corpus store is designed to hold large sets" — `audience-concept-substrate.md §10.3`). The §10.1 depth-floor table and §10.2 saturation loop are knowledge; §10.3's engine-build specifics are machinery. The extracted library doc needs a clean canon header stating what it is and pointing to `ocean/`, with the pre-build status and §10.3 engine specifics dropped.

4. **OCEAN is a five-line formula transcription plus a format transform, not a paraphrase.** `MIN_HITS = 3` (`ocean-signals.ts:29`); `total = highHits + lowHits`; `score = round(clamp(50 + 50·(high−low)/total, 0, 100))`; `half = round(clamp(35/√total, 4, 30))`; `range = [clamp(score−half,0,100), clamp(score+half,0,100)]` (`ocean-signals.ts:64-70`); output `TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }` with `docs` = corpus docs with ≥1 hit and `terms` = distinct matched terms for transparency (`ocean-signals.ts:14-27`). The lexicon transcribes from TS arrays into markdown lists/tables — a faithful format change, EN/DE/HR high/low intact (`ocean-lexicon.ts:22-75`).

# Recommended Direction

Execute as a section-ordered extraction against the boundary contract, not a copy-then-prune, because the machinery is interleaved with knowledge in two places (the §9.1 fence and §10.3).

**Step 0 — Pre-create guard.** Confirm neither `.claude/skills/_shared/libraries/audience-concept-substrate/` nor `ocean/` exists before writing (the live scan shows 14 folders + 1 loose file, neither target present — `.claude/skills/_shared/libraries/`). Create both folders.

**Step 1 — Author `audience-concept-substrate/audience-concept-substrate.md`, source-ordered:**
- **Header (re-framed):** a short canon header — what the doc is (the engine-free AUDIENCE+CONCEPT substrate ontology), its provenance (extracted from the `7r-extract` concept doc), and a cross-reference to `../ocean/ocean.md`. Drop the `Status: concept for review` / `Author: drafted` / `(conceptualization, pre-build)` framing.
- **§0** entry-point-flip thesis + the current-vs-overhauled table verbatim (`audience-concept-substrate.md §0`).
- **§1** the three ontology tables — A PUBLIKA, B KONCEPT, C element-7 additions — each with its `Feeds (7R)` column intact; add the cross-reference to `ocean/` at the audience-OCEAN row (§1.A.3) and brand-OCEAN row (§1.B.6) (`audience-concept-substrate.md §1`).
- **§2** the dependency-graph ASCII (knowledge — keep the fence) + the if→then consequence rules including the VOC-overrides-assumptions-everywhere law (`audience-concept-substrate.md §2`).
- **§3** pipeline, **§4** branching rules, **§5** per-element procedure — lifted intact (`audience-concept-substrate.md §3-§5`).
- **§6** the source map table verbatim, including the `Method` column as a per-input annotation; do **not** expand those method cells into 04p's R0 harvest/VOC narrative (`audience-concept-substrate.md §6`).
- **§7** the 7R × prescription × channel table verbatim, all seven rows R1–R7 (`audience-concept-substrate.md §7`).
- **§8** all three locked decisions in full (keep all 7a–7h; brand+audience OCEAN match/mismatch as a first-class tone/message signal; harvest-first build order) + the "still open" items (scrape posture/ethics, report length, channel catalogue) recorded as *open at source time*; add the cross-reference to `ocean/` at the match/mismatch decision (`audience-concept-substrate.md §8`).
- **§9 (reduced):** only the §9.1 `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` field-list and the §9.3 per-doc enrichment field-list (`method` + `theme, valence, brain-layer, which-input-it-feeds, confidence`), introduced as the corpus evidence schema. Exclude by name the §9.1 layers diagram, §9.2 connectors table, the corpus-store path, the §9.4 ships list, and the components #2/#3 pointer (`audience-concept-substrate.md §9.1`, `§9.3`).
- **§10** the §10.1 saturation-not-sampling posture + the per-source-class depth-floor table, and the §10.2 saturation loop with its concrete `>10% new themes` novelty threshold. Reduce §10.3 to its knowledge kernel (thoroughness beats shortcuts); drop the connectors-paginate / orchestrator-runs-the-loop / corpus-store-sizing engine specifics (`audience-concept-substrate.md §10.1-§10.3`).

**Step 2 — Author `ocean/ocean.md`:**
- **Header + honest-limits epistemics:** heuristic, not a validated psychometric; poles overlap (one term can increment multiple traits); review corpora skew positive; treat output as evidence-weighted inference, never a measured constant (`ocean-lexicon.ts:8-10`, `ocean-signals.ts:6-7`).
- **Lexicon:** the EN/DE/HR high/low terms for all five traits, rendered as markdown lists/tables (not TS arrays). Flag the domain-tuned pilot seed tokens — `cove`, `dolphin`, `wild` (`ocean-lexicon.ts:25`) and the FruFru-pilot Neuroticism example — as re-tunable starter seeds inside a heuristic lexicon, not universal canon.
- **Neuroticism validity rule:** N counts affect words only; topic-fears ("licence/safe/risk") route to the trust-ledger, not OCEAN-N; N stays the least-reliable trait (`ocean-lexicon.ts:61-65`).
- **Scoring rubric:** `MIN_HITS = 3` null-when-thin; `total = highHits + lowHits`; the score, range-half, and range formulas transcribed exactly (`ocean-signals.ts:29`, `:64-70`).
- **Output shape:** `TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }`, preserving the `docs` (evidence-width = corpus docs with ≥1 trait hit) and `terms` (distinct matched-term sample for auditor transparency) semantics (`ocean-signals.ts:14-27`).
- **Source-filtered scoring:** note that scoring can run over a source-filtered corpus subset (per-source-class profiles), which underwrites the brand-vs-audience OCEAN distinction (`ocean-signals.ts:85-88`).
- Drop all TypeScript.

**Step 3 — Verify (the acceptance gates):**
- Heading-by-heading diff of the substrate output against source §0–§10 (every section present; §7 = 7 rows; §10.1 depth-floor table present).
- Field-by-field diff of `ocean.md` against both TS files (5 traits × EN/DE/HR × high/low; the 8 `TraitSignal` fields; the 3 formulas + threshold; the N-rule).
- Negative grep gate over both output docs for machinery identifiers (`connector`, `corpus-store`, `capability-registry`, `orchestrator`, `normalize.ts`, `browser-core`) — none present as build instructions.
- Reproducibility check: recompute one trait score from a small hand-made corpus using only `ocean.md`, confirm it matches the formula.
- Output-shape check: two peer folders exist; the substrate doc cross-references `../ocean/ocean.md` at §1 and §8.

# Risks

- **§9 interleaved-fence over-lift (highest).** The §9.1 knowledge line lives *inside* the machinery ASCII block; a section-granular prune will either keep machinery or drop the `RawDoc` shape. Mitigation: extract the two named field-lists out of the fence by hand; run the negative grep gate as the backstop (`audience-concept-substrate.md §9.1`).
- **Build-framing leak (high).** Copying the `Status: concept for review` / `pre-build` header or §10.3's engine-build sentences ships build-process scaffolding as substrate canon. Mitigation: re-frame the header; reduce §10.3 to its posture kernel (`audience-concept-substrate.md` head, `§10.3`).
- **OCEAN paraphrase instead of transcription (high).** Restating the formulas in prose breaks the reproducibility acceptance criterion; they are five lines — copy them exactly (`ocean-signals.ts:64-70`).
- **Lexicon pilot-overfit shipped as canon (high).** Transcribing `cove`/`dolphin`/`wild` into a "general" Openness list without the re-tune flag mislabels a pilot heuristic as validated method (`ocean-lexicon.ts:25`).
- **§6 method-column expansion (medium).** Expanding §6's one-line `Method` cells into harvest procedures double-writes 04p's R0 method narrative. Mitigation: keep the table verbatim as a map; annotate, do not expand (`audience-concept-substrate.md §6`).
- **Bilingual-heading drift (low).** The source section names are bilingual (`SADRŽAJNO`, `KONSEKVENTNO`, `SEKVENCIJALNO`, `UVJETOVANO`, `PROCEDURALNO`); "source-faithful lift" means preserving them, not silently anglicizing. Decide once: keep them (`audience-concept-substrate.md §1-§5`).

# Simpler Alternative

Lift the whole substrate doc verbatim, then delete only the §9.2 connectors table and the §9.4 ships list. **Reject:** it leaves the §9.1 layers diagram (connectors/orchestrator/corpus-store machinery) and the §10.3 engine-build sentences in place, because in both the machinery is interleaved with — or framed as — knowledge rather than sitting in a separately-deletable block. The section-ordered extraction costs little more and is the only form that survives the negative grep gate. The genuinely simpler move that *is* adopted: one combined `ocean.md` rather than splitting lexicon and scoring into two files — they are one reproducible unit and the host has no convention for splitting a single method across files.

# Checklist

- [ ] Pre-create guard: neither `audience-concept-substrate/` nor `ocean/` exists; create both folders under `.claude/skills/_shared/libraries/`.
- [ ] Substrate header re-framed (canon + provenance + cross-ref to `../ocean/ocean.md`); `Status: concept for review` / `pre-build` / `Author drafted` framing dropped.
- [ ] §0 thesis + current-vs-overhauled table captured.
- [ ] §1 A/B/C ontology tables with `Feeds (7R)` columns captured; `ocean/` cross-reference at §1.A.3 (audience OCEAN) and §1.B.6 (brand OCEAN).
- [ ] §2 dependency-graph ASCII kept + if→then consequence rules incl. VOC-overrides-everywhere captured.
- [ ] §3 pipeline, §4 branching, §5 per-element procedure captured intact.
- [ ] §6 source map table verbatim; `Method` column annotated, not expanded into 04p's R0 narrative.
- [ ] §7 7R×prescription×channel table verbatim (7 rows, owned here, flagged for 03p cross-ref at 07s).
- [ ] §8 all three locked decisions named; "still open" items recorded as open-at-source; `ocean/` cross-reference at the match/mismatch decision.
- [ ] §9 reduced to the §9.1 `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` + §9.3 enrichment (`method` + `theme, valence, brain-layer, which-input-it-feeds, confidence`); layers diagram / §9.2 connectors / corpus-store path / §9.4 ships list / components #2-#3 pointer excluded by name.
- [ ] §10.1 posture + depth-floor table + §10.2 saturation loop with `>10%` novelty threshold captured; §10.3 reduced to its posture kernel, engine-build specifics dropped.
- [ ] `ocean.md`: honest-limits epistemics captured.
- [ ] `ocean.md`: EN/DE/HR high/low lexicon for all 5 traits transcribed as markdown; pilot tokens (`cove`/`dolphin`/`wild`, FruFru-N) flagged as re-tunable seeds.
- [ ] `ocean.md`: N=affect-only rule + topic-fears→trust-ledger + N-least-reliable preserved.
- [ ] `ocean.md`: `MIN_HITS=3`, score/half/range formulas transcribed exactly.
- [ ] `ocean.md`: `TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }` shape with `docs`/`terms` semantics; source-filtered scoring noted.
- [ ] Verify: heading-by-heading vs §0–§10; field-by-field vs both TS files; negative grep gate clean; reproducibility recompute passes; two peer folders + cross-reference present.

## Rebuttal Addendum

Responding to Codex's independent implementation position (not its rebuttal, which is still pending). We converge on the entire decision — two peer folders with no `INDEX.md` for single-doc folders, markdown-only with no scripts/schemas/registry/TS port, the §9 field-list boundary, one combined `ocean.md`, exact formula transcription, the caveat-preservation set, and the negative-grep plus heading/field verification gates (`.claude/skills/_shared/libraries/`). That convergence is real, so this rebuttal does not manufacture a fork. It adopts one Codex emphasis my position left implicit, then tightens three execution-grade boundaries Codex's plan leaves under-specified that the synthesis must carry as explicit steps rather than trust to inference.

**Adopted from Codex — the pending `implementation/plan.md` is itself an execution gate.** Codex makes "rewrite `implementation/plan.md` from the synthesized decision before `implement-issue` runs" its risk and first checklist item; my position treated synthesize-then-execute as the obvious next step without naming the failure mode. Codex is right to name it: the brief on disk is still all-pending scaffold (`implementation/plan.md` lines 10-69), and handing that to `implement-issue` would force the executor to infer the contract from planning artifacts. The synthesis must produce a concrete execution `plan.md`; that is a gate, not a formality.

**1. §9.1 — Codex's boundary is correct but its granularity is not yet safe (high).** Codex states the boundary as "capture only the `RawDoc {...}` shape and the enrichment fields, while naming the excluded machinery as excluded" (`implementation/codex.md` Position). That is the right *what*. The execution gap is *where*: the one knowledge line `normalize.ts → RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` sits physically *inside* the same ASCII fence as the `connectors/`, `orchestrator.ts`, and `corpus-store.ts` machinery lines (`audience-concept-substrate.md §9.1`). Codex's "capture X, exclude Y" framing reads as if X and Y are separately-addressable blocks; they are one block. The synthesis should specify the reach-into-the-fence lift — pull the two field-lists out by hand, drop the surrounding diagram — not a section-level prune, otherwise a faithful "capture the field list" still drags the diagram or drops the shape.

**2. The build-process framing leak is absent from Codex's plan (high) — and its grep gate would not catch it.** Codex's §10 treatment is "section 10 saturation posture and loop" lifted as one block (`implementation/codex.md` Recommended Direction), and nothing in its plan drops the source's pre-build front matter — `Status: concept for review` / `(conceptualization, pre-build)` / `Author: drafted 2026-06-05` (`audience-concept-substrate.md` head) — or splits §10.3 "Consequence for build" (engine guidance: connectors paginate, the orchestrator runs the loop, the corpus store is sized for large sets) from the §10.1/§10.2 knowledge (`audience-concept-substrate.md §10.3`). Codex's negative-grep list (`connector, corpus-store, orchestrator, capability-registry, TS runtime`) is sound and I keep it, but it has no term for the status-header framing, so that leak passes the gate silently. The synthesis must make the header re-frame and the §10.3 knowledge/machinery split explicit plan steps, not rely on the grep to catch them.

**3. Two boundaries Codex is silent on that the inherited plan already locks (medium/low).** (a) §6 Method column: the inherited decision captures §6 as the source→input *map* with the `Method` cells annotated, not expanded into 04p's R0 harvest/VOC narrative (`planning/plan.md` Workstream A §6; `audience-concept-substrate.md §6`). Codex calls §6 a "source-to-input map" but does not name the 04p cross-leaf de-dup boundary; the synthesis should keep my explicit framing so the executor cannot drift into 04p's territory. (b) Bilingual headings: the source section names are bilingual (`SADRŽAJNO`, `KONSEKVENTNO`, `SEKVENCIJALNO`, `UVJETOVANO`, `PROCEDURALNO` — `audience-concept-substrate.md §1-§5`); neither Codex nor the inherited plan says whether "source-faithful lift" preserves them. The synthesis should lock the decision once — preserve them — so it is not left to executor taste.

Net: no fork for the user. The synthesis adopts the shared contract, folds Codex's pending-plan gate, and tightens three under-specified boundaries — the §9.1 reach-into-fence lift, the build-framing header plus §10.3 split, and the §6/bilingual locks.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Initial independent implementation position written against the approved `planning/plan.md`, grounded in a fresh end-to-end read of all three live sources (`audience-concept-substrate.md` §0–§10, `ocean-lexicon.ts`, `ocean-signals.ts`) and the live `.claude/skills/_shared/libraries/` folder convention. Added two execution-grade boundaries the planning brief did not name at this granularity: the §9.1 interleaved-fence extraction trap, and the build-process framing leak (pre-build header + §10.3 engine specifics).
- Claude rebuttal addendum written against Codex's independent implementation position (Codex's rebuttal not read — still pending). Converges on the whole decision; adopts Codex's "rewrite the pending implementation/plan.md before execution" gate; sharpens three under-specified boundaries for the synthesis — the §9.1 reach-into-fence lift, the build-process framing leak (status header + §10.3 split) that Codex's grep gate would miss, and the §6-method / bilingual-heading locks. No user fork.

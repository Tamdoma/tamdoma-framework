# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/02p-substrate-ontology/`

## Inherited Intent Snapshot

Requested change: Extract the whole AUDIENCE+CONCEPT substrate (`audience-concept-substrate.md` §0 and §§1–10, incl. the §7 prescription×channel table) and the OCEAN trait lexicon + scoring rubric (trapped in TypeScript) into engine-free, portable canon.

Execution outcome sought: Two peer library docs land under `.claude/skills/_shared/libraries/` — `audience-concept-substrate/audience-concept-substrate.md` and `ocean/ocean.md` — such that a reader reproduces every substrate input and its 7R feed, the §0 entry-point flip, the dependency graph + consequence rules + pipeline/branching/procedure, the §7 prescription×channel table, the OCEAN match/mismatch signal, the RawDoc evidence schema, the saturation depth-floors, and the OCEAN lexicon + reproducible scoring — without the source repo.

Why this implementation matters now: The substrate is the input ontology that fuels every 7R prescription. It currently lives as a pre-build *concept doc*, and the OCEAN knowledge is welded into runtime TS. The `strategy` workspace's blueprint and skills cannot be built without this canon, and the 07s coherence pass depends on it landing first.

Constraints and exclusions: No harvest TS runtime, no connectors, no corpus-store / capability-registry / orchestrator, no OCEAN implementation code — data shapes and rubrics only. 02p is the sole owner of `audience-concept-substrate.md` (incl. §7); 03p cross-references §7 at 07s and does not re-extract it. §6 is captured as the source→input *map*, not expanded into 04p's R0 method narrative.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a markdown-only extraction — no scripts, schemas, registries, package metadata, or skills.

Execution trigger: Approved. Planning is synthesized and approved to implement; both implementation consultants converged with no open fork. Run `implement-issue` against this brief.

## Implementation Scope

Two engine-free markdown docs, each in its own per-topic library folder under `.claude/skills/_shared/libraries/`:

- `audience-concept-substrate/audience-concept-substrate.md` — the complete engine-free substrate ontology, source-ordered §0–§10, with §9 reduced to two named field-lists and the pre-build/engine framing stripped.
- `ocean/ocean.md` — one combined OCEAN reference: honest-limits epistemics, EN/DE/HR lexicon, the `TraitSignal` shape, the threshold + three formulas, source-filtered scoring, and the N=affect-only rule — transcribed out of TypeScript.

No other surface is touched. No INDEX.md or SKILL.md is added (single-doc folders do not carry them in this host).

## Non-Goals

- The §9 harvest TS runtime layers (fetchers, connectors, corpus-store, capability-registry, orchestrator, OCEAN *implementation*) — machinery, excluded by name.
- The intel *method* narrative (harvest/VOC/recon/keywords procedures) — owned by 04p. §6 is the source→input *map* only.
- Re-extracting the journey sequence (03p) beyond physically carrying the §7 table that lives in this doc.
- Any skill/blueprint that consumes the substrate — phase 03.
- Any INDEX.md / SKILL.md / scripts / schemas / registries / package metadata / runtime source files.

## Deliverables

- `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` — engine-free substrate ontology (§0 + §§1–10, incl. §7), pre-build framing re-framed to canon, §9 reduced to the two field-lists, cross-referencing `../ocean/ocean.md` at §1 (brand+audience OCEAN input) and §8 (match/mismatch signal).
- `.claude/skills/_shared/libraries/ocean/ocean.md` — engine-free combined OCEAN doc: EN/DE/HR lexicon + exact scoring rubric (threshold + three formulas + N-affect-only rule) + `TraitSignal` output shape + honest-limits epistemics, TS dropped.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Markdown-only addition; the host's single-doc library folders carry exactly one topic-named `.md` and nothing else, so the faithful shape is two bare folders each holding one doc.

## Risks

Severity-ordered, each paired with its mitigation:

- **§9.1 interleaved-fence over-lift (highest).** The one knowledge line `normalize.ts → RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` sits physically *inside* the same ASCII fence as the `connectors/`, `orchestrator.ts`, and `corpus-store.ts` machinery lines (`audience-concept-substrate.md §9.1`). A section-granular "lift then prune" either keeps machinery or drops the `RawDoc` shape. Mitigation: reach *into* the fence and extract the two named field-lists by hand; drop the surrounding diagram; the negative grep gate is the backstop.
- **Build-process framing leak (high).** Copying the source front matter (`Status: concept for review` / `(conceptualization, pre-build)` / `Author: drafted 2026-06-05`) or §10.3 "Consequence for build" engine sentences ships build-process scaffolding as substrate canon. The negative grep gate has no term for the status-header framing, so it will not catch this. Mitigation: re-frame the header to canon; split §10.3 into its knowledge kernel (kept) and engine specifics (dropped) as explicit steps.
- **OCEAN paraphrase instead of transcription (high).** Restating the formulas in prose breaks the reproducibility acceptance criterion. They are five lines — copy them exactly (`ocean-signals.ts:64-70`).
- **Lexicon pilot-overfit shipped as canon (high).** Transcribing `cove`/`dolphin`/`wild` (`ocean-lexicon.ts:25`) and the FruFru-pilot Neuroticism example into "general" lists without the re-tune flag mislabels a pilot heuristic as validated method. Mitigation: transcribe faithfully **and** flag as re-tunable starter seeds.
- **Negative-grep false positive on source-faithful exclusions (medium).** The gate scans for machinery terms used as *build instructions*, but the new docs legitimately name those terms as exclusions/provenance ("connectors are excluded", "orchestrator wording was not ported"). Mitigation: the gate's failing condition is machinery language that tells the framework to **build, wire, run, or register** components — not machinery terms appearing only as explicit exclusions or provenance notes. Confirm each surviving hit is an exclusion, not an instruction.
- **§6 method-column expansion (medium).** Expanding §6's one-line `Method` cells into harvest procedures double-writes 04p's R0 method narrative. Mitigation: keep the table verbatim as a map; annotate, do not expand.
- **Bilingual-heading drift (low).** The source section names are bilingual (`SADRŽAJNO`, `KONSEKVENTNO`, `SEKVENCIJALNO`, `UVJETOVANO`, `PROCEDURALNO`). "Source-faithful lift" means preserving them, not silently anglicizing. Decision locked: preserve them.

## Ordered Execution Structure

Execute as a section-ordered extraction against the boundary contract, not a copy-then-prune — the machinery is interleaved with knowledge in two places (the §9.1 fence and §10.3).

### Step 0 — Pre-create guard
- [x] Confirm neither `.claude/skills/_shared/libraries/audience-concept-substrate/` nor `.claude/skills/_shared/libraries/ocean/` exists (the live scan shows 14 folders + 1 loose file, neither target present).
- [x] Create both folders.

### Step 1 — Author `audience-concept-substrate/audience-concept-substrate.md` (source-ordered)
- [x] **Header (re-framed):** short canon header — what the doc is (the engine-free AUDIENCE+CONCEPT substrate ontology), its provenance (extracted from the `7r-extract` concept doc), and a cross-reference to `../ocean/ocean.md`. Drop the `Status: concept for review` / `Author: drafted 2026-06-05` / `(conceptualization, pre-build)` framing.
- [x] **§0** entry-point-flip thesis + the current-vs-overhauled table (audience+concept replaces the SEO-audit as the factory front door; SEO demoted to one R1/R7 channel input).
- [x] **§1** the three ontology tables — A PUBLIKA, B KONCEPT, C element-7 additions — each with its `Feeds (7R)` column intact; add the cross-reference to `../ocean/ocean.md` at the audience-OCEAN row (§1.A.3) and the brand-OCEAN row (§1.B.6).
- [x] **§2** the dependency-graph ASCII (knowledge — keep the fence) + the if→then consequence rules, incl. the VOC-overrides-assumptions-everywhere law.
- [x] **§3** pipeline order-of-operations, **§4** conditional/branching rules, **§5** per-element production procedure — lifted intact; bilingual section names preserved (`SADRŽAJNO`/`KONSEKVENTNO`/`SEKVENCIJALNO`/`UVJETOVANO`/`PROCEDURALNO`).
- [x] **§6** the source-map table verbatim, including the `Method` column as a per-input annotation; do **not** expand those method cells into 04p's R0 harvest/VOC narrative.
- [x] **§7** the 7R × prescription × channel table verbatim, all seven rows R1–R7 (owned here; flagged for 03p cross-ref at 07s).
- [x] **§8** all three locked decisions in full (keep all 7a–7h additions; brand+audience OCEAN match/mismatch as a first-class tone/message signal; harvest-first build order) + the "still open" items (scrape posture/ethics, report length, channel catalogue) recorded as *open at source time*; add the cross-reference to `../ocean/ocean.md` at the match/mismatch decision.
- [x] **§9 (reduced — reach into the fence):** carry ONLY the §9.1 `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` field-list and the §9.3 per-doc enrichment field-list (`method` + the distillation tags `theme, valence, brain-layer, which-input-it-feeds, confidence`), introduced as the corpus evidence schema. Exclude by name the §9.1 layers diagram, the §9.2 connectors table, the corpus-store path, the §9.4 ships list, and the components #2/#3 forward-pointer.
- [x] **§10** the §10.1 saturation-not-sampling posture + the per-source-class depth-floor table, and the §10.2 saturation loop with its concrete `>10% new themes → harvest deeper; else mark saturated` novelty threshold. Reduce §10.3 to its knowledge kernel (thoroughness beats shortcuts); drop the connectors-paginate / orchestrator-runs-the-loop / corpus-store-sizing engine specifics.

### Step 2 — Author `ocean/ocean.md`
- [x] **Header + honest-limits epistemics:** heuristic, not a validated psychometric; poles overlap (one term can increment multiple traits); review corpora skew positive; treat output as evidence-weighted inference, never a measured constant.
- [x] **Lexicon:** the EN/DE/HR high/low terms for all five traits, rendered as markdown lists/tables (not TS arrays). Flag the domain-tuned pilot seed tokens — `cove`, `dolphin`, `wild` — and the FruFru-pilot Neuroticism example as re-tunable starter seeds inside a heuristic lexicon, not universal canon.
- [x] **Neuroticism validity rule:** N counts affect words only; topic-fears ("licence/safe/risk") route to the trust-ledger, not OCEAN-N; N stays the least-reliable trait.
- [x] **Scoring rubric:** `MIN_HITS = 3` null-when-thin; `total = highHits + lowHits`; `score = round(clamp(50 + 50·(high−low)/total, 0, 100))`; `half = round(clamp(35/√total, 4, 30))`; `range = [clamp(score−half, 0, 100), clamp(score+half, 0, 100)]` — transcribed exactly.
- [x] **Output shape:** `TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }`, preserving the `docs` (evidence-width = count of corpus docs with ≥1 trait hit) and `terms` (distinct matched-term sample for auditor transparency) semantics.
- [x] **Source-filtered scoring:** note that scoring can run over a source-filtered corpus subset (per-source-class profiles), which underwrites the brand-vs-audience OCEAN distinction.
- [x] Drop all TypeScript.

### Step 3 — Verify (acceptance gates)
- [x] Heading-by-heading diff of the substrate output against source §0–§10 (every section present; §7 = 7 rows; §10.1 depth-floor table present; bilingual headings preserved).
- [x] Field-by-field diff of `ocean.md` against both TS files (5 traits × EN/DE/HR × high/low; the 8 `TraitSignal` fields; `MIN_HITS=3` + the 3 formulas; the N-rule).
- [x] Negative grep gate over both output docs for machinery identifiers (`connector`, `corpus-store`, `capability-registry`, `orchestrator`, `normalize.ts`, `browser-core`, `TypeScript runtime`, `TS runtime`). Failing condition: any hit that tells the framework to **build, wire, run, or register** a component. Passing condition: surviving hits appear only as explicit exclusions or provenance notes.
- [x] Reproducibility recompute: recompute one trait score from a small hand-made corpus using only `ocean.md`; confirm it matches the formula.
- [x] Output-shape check: two peer folders exist; the substrate doc cross-references `../ocean/ocean.md` at §1 and §8.

## Review Addendum

### Review - Claude

- Last review date: 2026-06-18
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent check-issue contract review against the live `worktree-substrate-ontology` surface (`c33028a5`, 3 files / +354). Re-ran the dominant-risk lanes this turn against the live sources and verified every deliverable, gate, and regression item. No required fixes.

#### Fix Checklist
- [x] No required-fix items — the implementation fully satisfies the execution contract.

Verified this review (re-run live, not inherited from the implementation QA pass):

- **Implementation surface / scope (PASS).** Commit `c33028a5` adds exactly the three intended files — `audience-concept-substrate/audience-concept-substrate.md` (+248), `ocean/ocean.md` (+104), and two `reference-index.md` rows — and nothing else. Worktree status clean; `git diff main...HEAD` shows only these three files. No TS/scripts/schemas/registries, no `INDEX.md`/`SKILL.md`, no INDEX-shaped overscope. Regression checklist items 1–4 and 8 all hold.
- **Negative grep gate (PASS).** Scanned both docs for `connector|corpus-store|capability-registry|orchestrator|normalize.ts|browser-core|TypeScript runtime|TS runtime`. ocean.md: 0 hits. substrate: 2 hits (provenance line 7, §9 exclusion line 215) — both explicit exclusion/provenance notes that state outright "nothing here instructs the framework to build, wire, run, or register any of it." No build/wire/run/register instruction survives.
- **OCEAN field-by-field vs live sources (PASS).** Re-counted every lexicon list against `ocean-lexicon.ts`: O 19/9, C 24/14, E 17/16, A 19/11, N 26/21 — exact, EN/DE/HR intact. All three formulas + `MIN_HITS=3` match `ocean-signals.ts:29,68-70` character-for-character; the 8 `TraitSignal` fields and the `docs`/`terms`/`score=null` semantics match `:14-27`; the N-affect-only rule (topic-fears → trust-ledger, FruFru pilot, N least reliable) matches `ocean-lexicon.ts:61-65`; source-filtered scoring matches `:85-88`. Pilot tokens (`cove`/`dolphin`/`wild`, FruFru-N) flagged re-tunable. Reproducibility recompute re-checked: a 3-hit all-high Openness corpus → `score=100`, `half=round(35/√3)=20`, `range=[80,100]`, matching the transcribed formula.
- **Heading-by-heading §0–§10 (PASS).** Every source section present and source-ordered (§0 Rezime, §1 SADRŽAJNO, §2 KONSEKVENTNO, §3 SEKVENCIJALNO, §4 UVJETOVANO, §5 PROCEDURALNO, §6 harvest map, §7, §8, §9, §10). §7 = 7 rows R1–R7. §10.1 depth-floor table present (8 source classes). Bilingual headings preserved verbatim.
- **§9 reduced + build-framing leak (PASS).** §9 carries only `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` + the §9.3 enrichment field-list (`method` + `theme, valence, brain-layer, which-input-it-feeds, confidence`); the layers diagram, §9.2 connectors table, corpus-store path, §9.4 ships list, and components #2/#3 pointer are excluded by name. No `Status: concept for review` / `pre-build` / `Author: drafted` framing crossed over; §10.3 reduced to its thoroughness kernel with engine specifics explicitly dropped. Regression items 6–7 hold.
- **Cross-references / output shape (PASS).** Two peer folders exist; the substrate doc cross-references `../ocean/ocean.md` at §1.A.3 (audience OCEAN), §1.B.6 (brand OCEAN), and §8 (match/mismatch) — plus the header; ocean.md back-links the substrate at the same three anchors. §7 lives only here (no 03p duplication); §6 method column annotated, not expanded (item 5 holds).
- **Anchor capture (PASS).** `## Grounding Anchors` and `## Doc/Code Tensions` present and current in this plan; both indexed files carry well-formed three-column `grounding.index` rows (`reference-index.md` lines 174–175), correctly placed in the `_shared/libraries/` block. No vocabulary drift in the deliverables.

Residual note (not a fix item): the `worktree-substrate-ontology` branch copy of this `plan.md` still shows the pre-implementation checkbox/Review-Addendum state. That is the expected inert-snapshot behavior of this framework's main-controlled issue folder — the finalize/merge step skips issue-folder paths, so the canonical plan.md (this one, in `main`) is authoritative and the worktree copy is reconciled at merge. Same posture as the merged 01p sibling.

No blocking issues. No repair items. Check complete: the leaf is merge-ready and holds at `C-ready`, awaiting operator approval to finalize and advance to `D-merge`.

## Regression Checklist

- [x] No unrelated file under `.claude/skills/_shared/libraries/` changed; only the two new folders/docs added.
- [x] No INDEX.md or SKILL.md created for either new folder.
- [x] No TS, scripts, schemas, registries, or package metadata created anywhere.
- [x] The legacy loose file (`html-artifact-fidelity.md`) and existing folders are untouched.
- [x] `audience-concept-substrate.md` is the sole copy of §7; no §7 duplication into a 03p surface.
- [x] §6 method column is annotated, not expanded into 04p's R0 method narrative (no cross-leaf double-write).
- [x] The pre-build status header and §10.3 engine specifics are absent from the canon doc.
- [x] Both new docs match the host's plain-headings/tables/concise-contract style (no elaborate new template).

## Rollout Notes

Low risk: additive markdown only, no runtime surface, no existing file modified. No migration, no rollback machinery needed; reverting is deleting the two new folders. The downstream consumer is the 07s coherence pass and later phase-03 skills, which cross-reference these docs rather than import code.

## Done Means

The complete AUDIENCE+CONCEPT substrate (§0–§10, incl. §7) and the combined OCEAN lexicon + reproducible scoring exist engine-free as two peer folders under `_shared/libraries/` (`audience-concept-substrate/` + `ocean/`), machinery stripped, pre-build/engine framing removed, the substrate doc cross-referencing `ocean/` at §1 and §8, all verification gates green, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`
- `.claude/skills/_shared/libraries/` (target landing home; folder-convention scan)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **§9.1 schema vs interleaved machinery:** the `RawDoc` knowledge line sits inside the same ASCII fence as connectors/orchestrator/corpus-store. Resolved: reach-into-fence extraction of the two named field-lists, not a section-level prune.
- **Pre-build framing vs canon:** the source carries `Status: concept for review` / `(conceptualization, pre-build)` / `Author drafted` front matter and a §10.3 "Consequence for build" engine block. Resolved: re-frame the header to canon; split §10.3 into kept knowledge kernel vs dropped engine specifics — neither caught by the negative grep gate, so both are explicit plan steps.
- **OCEAN knowledge vs code:** `ocean-lexicon.ts` / `ocean-signals.ts` carry genuine methodology inside machinery files. Resolved: lexicon + rubric is knowledge (in scope); TS implementation is machinery (excluded).
- **Negative-grep instructional vs provenance:** machinery terms may legitimately appear as named exclusions. Resolved: the gate fails only on build/wire/run/register instructions, not on exclusion or provenance mentions.
- **Substrate §7 ownership:** §7 physically lives here but is journey-level knowledge. Resolved: 02p sole owner; 03p cross-references at 07s.
- **§6 vs 04p method:** §6's method column and 04p's R0 narrative can both claim the harvest procedures. Resolved: 02p annotates the source→input map; 04p owns the method narrative.
- **Bilingual headings:** "source-faithful lift" is silent on language. Resolved: preserve the bilingual section names.
- **Source-relative anchors:** seed/source anchors resolve under `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`, not this target repo.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis (Claude judge): both implementation consultant positions + both rebuttal addendums merged into this execution brief. Both sides fully converged on the capture contract; no fork left for a user call. Folded Codex's "rewrite the pending implementation/plan.md before execution" gate (now satisfied by this brief) and Codex's grep instructional-vs-provenance distinction; folded Claude's three boundary sharpenings (the §9.1 reach-into-fence lift, the build-framing header + §10.3 split, and the §6-method / bilingual-heading locks); merged both negative-grep term lists. Replaced the all-pending scaffold (former lines 10–69) with the concrete file targets, source-ordered execution steps, verification gates, regression checklist, and rollout notes.
- 2026-06-18 — Check-issue contract review (agent: Claude; LLM: claude-opus-4-8, Claude Code session). Reviewed the live `worktree-substrate-ontology` surface (`c33028a5`). Re-ran the dominant-risk lanes live — negative grep gate (ocean 0 hits / substrate 2 exclusion-only hits), OCEAN field-by-field vs `ocean-lexicon.ts` + `ocean-signals.ts` (lexicon counts and all three formulas exact), heading-by-heading §0–§10 (§7 = 7 rows, bilingual headings intact), §9-reduced + build-framing-leak, cross-reference/output-shape, and anchor-capture (reference-index rows 174–175). All gates and all 8 regression items PASS; zero required fixes. Verdict: merge-ready, held at `C-ready` awaiting operator approval. No lifecycle transition written (composed target equals current phase).

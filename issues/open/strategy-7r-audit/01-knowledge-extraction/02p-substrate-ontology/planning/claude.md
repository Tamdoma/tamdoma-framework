# Position

This is the heaviest and most error-prone leaf in phase 01, and the danger is not "will we capture enough" — it is "will we capture *faithfully* and *only* what is knowledge." I read the two live sources end to end and the brief's contracts hold up exactly, so the real planning work is pinning down four boundaries the brief currently states correctly but loosely.

1. **The §9 over-lift trap is the top risk, and it is sharper than "don't lift §9."** §9 is titled "Build Plan — Harvest + VOC Engine (component #1)" and is ~95% machinery (`audience-concept-substrate.md §9`). The knowledge inside it is exactly two field-lists: the normalize-stage `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` (`audience-concept-substrate.md §9.1`), and the corpus-store per-doc enrichment that adds `method` plus the five distillation tags `theme, valence, brain-layer, which-input-it-feeds, confidence` (`audience-concept-substrate.md §9.3`). Everything else in §9 — the layers diagram, the §9.2 connectors capability table, the corpus-store path, the "what ships in component #1" list, and the components #2/#3 forward-pointer — is engine and must stay behind. Naming the cut at field-list granularity is what makes the anti-over-lift wording enforceable instead of aspirational.

2. **OCEAN is fully reproducible from the doc — I verified every formula against the live code, so we can state this as fact, not hope.** Threshold `MIN_HITS = 3` (`ocean-signals.ts:29`); `total = highHits + lowHits`; `score = round(clamp(50 + 50·(high−low)/total, 0, 100))`; `half = round(clamp(35/√total, 4, 30))`; `range = [clamp(score−half,0,100), clamp(score+half,0,100)]` (`ocean-signals.ts:64-70`). The output record is `TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }`, where `docs` is the count of corpus docs with ≥1 trigger hit (the "n quotes" evidence width) and `terms` is the distinct matched-term sample surfaced for auditor transparency (`ocean-signals.ts:14-27`). Transcribe these verbatim; a qualitative paraphrase cannot satisfy the reproducibility acceptance criterion.

3. **The lexicon is silently overfit to one pilot, and a naive transcription would ship that overfit as universal canon.** The Openness high-pole list mixes general trait words with brand-specific seed tokens — `cove`, `dolphin`, `wild` — that clearly come from a coastal/boat-charter pilot (`ocean-lexicon.ts:25`); the Neuroticism comment likewise names the "FruFru pilot" validity bug (`ocean-lexicon.ts:61-65`). The portable doc must transcribe the EN/DE/HR terms faithfully **and** flag the domain-tuned tokens as per-brand seed examples to be re-tuned, otherwise the library reads as a validated universal lexicon when it is a heuristic starter kit. This is the lexicon's own honest-limits posture (heuristic, not a validated psychometric; poles overlap; review corpora skew positive — `ocean-lexicon.ts:8-10`), and preserving it is the G2 must-fold.

4. **Output is a foldered library, not two loose files.** Every knowledge library under the target home is a folder — `copywriting/joanna-wiebe-methodology.md`, `digital-pr-angles/` with its own `INDEX.md` — and only one legacy file sits loose at the top level (`.claude/skills/_shared/libraries/`). No existing primitive covers a loose top-level knowledge `.md`, so the leaf should create the folder `audience-concept-substrate/` and land both docs inside it, matching the host convention rather than inventing a parallel placement.

# Recommended Direction

Make 02p the sole owner of the entire substrate doc — including the §7 prescription×channel table, which 03p only cross-references at 07s (`audience-concept-substrate.md §7`). Produce a foldered library at `.claude/skills/_shared/libraries/audience-concept-substrate/` containing two engine-free docs:

- **`audience-concept-substrate.md`** — §0 entry-point flip through §10 saturation posture, lifted intact, with the §7 table verbatim-faithful. From §9, carry **only** the two field-lists named above; explicitly exclude the connectors, corpus-store, orchestrator, and ships-list as machinery (`audience-concept-substrate.md §9`). Capture §8's three locked decisions in full — keep all 7a–7h additions, brand+audience OCEAN match/mismatch as a first-class tone/message signal, harvest-first build order — and record §8's "still open" items (scrape posture/ethics, report length, channel catalogue) as *open at source time*, not as settled (`audience-concept-substrate.md §8`).
- **`ocean.md`** — the EN/DE/HR high/low lexicon, the `MIN_HITS`/score/half/range rubric transcribed exactly, the `TraitSignal` output shape, the N=affect-only rule with its topic-fears-route-to-trust-ledger rationale, the source-filtered (per-source-class) scoring path that underwrites the brand-vs-audience distinction (`ocean-signals.ts:85-88`), and the honest-limits epistemics. One combined doc, because the rubric is meaningless without the lexicon it counts — they are a single reproducible unit.

Drop all TypeScript. Keep §6's per-input source map as substrate ontology, but transcribe its "Method" column as the substrate's own annotation of *which method yields this input* — do **not** expand it into the R0 harvest/VOC method narrative, which is 04p's (`audience-concept-substrate.md §6`).

# Risks

- **Over-lift of §9 (highest).** The single most likely failure is treating §9 as a section to "summarize" rather than two field-lists to "extract." Mitigation: the implementation contract must enumerate the included field-lists and the excluded layers by name (`audience-concept-substrate.md §9.1`, `§9.3`).
- **Lexicon overfit shipped as canon (high).** Transcribing `cove`/`dolphin`/`wild` into a "general" Openness lexicon without a re-tune flag mislabels a pilot heuristic as validated method (`ocean-lexicon.ts:25`).
- **OCEAN irreproducibility (high).** Paraphrasing instead of transcribing the threshold and three formulas breaks the acceptance criterion; the formulas are five lines — transcribe them (`ocean-signals.ts:64-70`).
- **§6/04p double-write (medium).** §6's method column and 04p's R0 method narrative can both claim the harvest procedures. Mitigation: 02p captures the source→input map; 04p owns the method narrative. Name the seam in the brief.
- **§7 double-ownership (medium).** Earlier drafts claimed §7 for both 02p and 03p, breaking `files_disjoint`. Keep 02p sole owner; 03p cross-links only (`SERIES.md` phase-01 claim).
- **§0 dropped as preamble (medium).** The entry-point flip is the conceptual hinge for the whole strategy workspace, not throat-clearing (`audience-concept-substrate.md §0`).

# Simpler Alternative

Land one flat `audience-concept-substrate.md` at the top of `_shared/libraries/` (mirroring the lone legacy `html-artifact-fidelity.md`) with OCEAN folded in as a final section, skipping the folder. **Reject:** it fights the host's foldered-library convention, couples two independently-citable knowledge units into one file, and gives 03p/07s a worse cross-reference target than a named folder. The folder costs nothing and matches every non-legacy library.

A second tempting simplification — "describe the OCEAN rubric qualitatively, transcribe only the lexicon" — is already rejected by the acceptance criterion (reproducibility), and the formulas are too short to justify the loss.

# Checklist

- [ ] §0 thesis + §§1–10 captured, incl. §2 consequence rules (VOC-overrides-assumptions law) and the §1 per-input 7R-feed columns (`audience-concept-substrate.md §1-§2`).
- [ ] §7 prescription×channel table captured verbatim-faithful; flagged for 03p cross-reference at 07s; 02p sole owner.
- [ ] §9: only the `RawDoc` normalize shape + the corpus-store enrichment (`method` + five distillation tags) lifted; connectors/corpus-store/orchestrator/ships-list excluded by name.
- [ ] §8 all three locked decisions named; "still open" items recorded as open-at-source.
- [ ] §10 saturation posture + per-source-class depth-floor table + the >10% novelty threshold loop captured (`audience-concept-substrate.md §10.2`).
- [ ] §6 per-input source map captured as ontology; method column annotated, not expanded into 04p's R0 narrative.
- [ ] OCEAN: EN/DE/HR lexicon transcribed; domain-tuned seed tokens (`cove`/`dolphin`/`wild`) flagged as re-tunable; N=affect-only + topic-fears→trust-ledger preserved.
- [ ] OCEAN: `MIN_HITS=3`, score/half/range formulas, and `TraitSignal { …, docs, …, terms }` transcribed exactly; source-filtered scoring path noted; honest-limits epistemics preserved.
- [ ] Output is the folder `_shared/libraries/audience-concept-substrate/` with `audience-concept-substrate.md` + `ocean.md`; no TS, connectors, corpus-store, capability-registry, or OCEAN implementation present.

## Rebuttal Addendum

Codex and I agree on almost everything that matters, and I want to say that plainly before the one place we diverge: source-faithful extraction, a hard machinery boundary, two engine-free docs, OCEAN kept whole rather than split, §7 owned here with 03p cross-referencing, all three §8 decisions, §10.2's novelty threshold, the exact formulas, the `TraitSignal.docs`/`terms` evidence fields, source-filtered scoring, and N=affect-only. Codex independently transcribed the same formulas I verified, which is strong corroboration that the OCEAN rubric is reproducible from the source. There is no real fork on *what* to capture.

The one substantive disagreement is **output placement granularity**, and on the live host evidence I think Codex's conclusion does not follow from Codex's own premise.

- **Codex's loose-file form copies the lone outlier, not the convention.** Codex recommends two top-level files, `_shared/libraries/audience-concept-substrate.md` and `_shared/libraries/ocean.md`, and the checklist guards against "a parallel methodology root." I checked the directory: of 15 entries under `.claude/skills/_shared/libraries/`, fourteen are per-topic *folders* (`copywriting/`, `digital-pr-angles/`, `motion-vocabulary/`, `markdown-leak-walker/`, …) and exactly one is a loose top-level file (`html-artifact-fidelity.md`). `copywriting/joanna-wiebe-methodology.md` is the direct analog — a single methodology `.md` living inside its own library folder. So the loose-file form matches the single legacy exception; the folder form matches the dominant primitive (`.claude/skills/_shared/libraries/`).

- **Codex's anti-parallel-root guard is correct, and a library folder honors it.** I agree we must not introduce a new organizing root (no `knowledge-pack/`, no `strategy-knowledge/` parent). But a single library folder sitting *as a peer to* `copywriting/` and `digital-pr-angles/` is not a parallel root — it is the existing house shape. The guard and my folder proposal do not conflict; Codex collapsed "no parallel root" into "no folder," and those are different claims.

- **Codex's strongest point actually argues against Codex's own placement.** Codex's Simpler-Alternative reasoning is that OCEAN "will likely be cited by multiple later skills and integration docs," which is exactly why it should be one doc. I accept that premise fully — and it is precisely what pushes OCEAN toward being its *own* foldered library rather than a loose sibling. A broadly-cited reusable reference wants a stable, nameable home (`_shared/libraries/ocean/`), matching how every other reusable primitive here is foldered. Loose files give downstream 03p/07s a weaker citation target than a named folder.

This also makes me **refine my own independent position**: rather than nest `ocean.md` inside the substrate folder (which would bury an independently-reusable reference under a substrate-specific name), the cleaner host-fit is **two peer library folders** — `_shared/libraries/audience-concept-substrate/` and `_shared/libraries/ocean/` — each a folder, matching the dominant convention and honoring Codex's reusability point. No existing library covers either the substrate ontology or OCEAN scoring, so both are genuinely absent primitives, and a per-topic folder is the established addition shape (`.claude/skills/_shared/libraries/`).

One thing in Codex's position is better than mine and should survive synthesis: the **negative verification check**. Codex's "search the new docs for banned machinery terms used as instructions (connector/corpus-store/capability-registry/orchestrator implementation, TS runtime port)" is a sharper, testable form of my anti-over-lift §9 risk. Fold it into the implementation contract as an explicit grep-style gate (`audience-concept-substrate.md §9`).

Net: adopt Codex's whole capture contract unchanged; resolve placement to two peer library *folders* rather than two loose files; carry Codex's banned-term negative check into verification.

## Addendum Log

- Initial independent planning position written against `planning/plan.md` during series materialization.
- Strengthened against live source: verified every OCEAN formula and the `TraitSignal` shape against `ocean-signals.ts`, the N-rule/epistemics against `ocean-lexicon.ts`, and §0–§10 against `audience-concept-substrate.md`; added four host-grounded findings (field-list-granular §9 cut, lexicon pilot-overfit re-tune flag, §6/04p method seam, foldered-library output convention).
- Rebuttal addendum written against Codex's independent position: agreement on the full capture contract recorded; the one fork (output placement) resolved on host evidence toward two peer library folders; refined own placement from one shared folder to two peer folders in light of Codex's OCEAN-reusability argument; credited Codex's banned-machinery-term negative check for synthesis.

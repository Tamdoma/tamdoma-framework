# Position

Codex's implementation position is to treat this leaf as a document extraction job with two new shared library homes, not as a runtime build. The implementation brief is still a pending scaffold, so the execution contract must first be synthesized from the approved planning brief before `implement-issue` runs. The planning decision is already precise enough to drive that synthesis: create `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` and `.claude/skills/_shared/libraries/ocean/ocean.md`, with no connectors, corpus store, orchestrator, capability registry, or TypeScript port.

The target surface should follow the existing shared-library convention: reusable knowledge lives under per-topic folders, and the target folders do not exist yet, so these are additive topic libraries rather than edits to an existing primitive. `.claude/skills/_shared/libraries/`

The extraction boundary is the critical invariant. `audience-concept-substrate.md` is a full source document, but section 9 mixes knowledge with machinery; implementation should capture only the `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` shape and the per-doc enrichment fields `method`, `theme`, `valence`, `brain-layer`, `which-input-it-feeds`, and `confidence`, while naming the excluded machinery as excluded source context. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

The OCEAN document must be reproducible from text alone: transcribe the multilingual high/low-pole lexicon, the `TraitSignal` shape, `MIN_HITS = 3`, the score formula, the range-half formula, source-filtered scoring, and the Neuroticism affect-only rule. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

# Recommended Direction

Author the implementation plan as a two-workstream document, then execute it as a tightly scoped markdown addition.

Workstream 1 should create `audience-concept-substrate/audience-concept-substrate.md` as the complete engine-free substrate canon. It should preserve the source's section order and table-heavy structure: the section 0 front-door flip, section 1 ontology tables, section 2 dependency graph and consequence rules, sections 3-5 production flow, section 6 source-to-input map, section 7 7R prescription/channel table, section 8 locked decisions plus still-open items, the section 9 field-list extraction only, and section 10 saturation posture and loop. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

Workstream 2 should create `ocean/ocean.md` as one combined OCEAN reference. The doc should include the heuristic caveat, overlap/skew caveat, pilot-token caveat, EN/DE/HR high/low poles per trait, the `TraitSignal` output shape, the null-when-thin rule, `score = round(clamp(50 + 50 * (high - low) / total, 0, 100))`, `range_half = round(clamp(35 / sqrt(total), 4, 30))`, `range = [clamp(score - half, 0, 100), clamp(score + half, 0, 100)]`, and the source-filter note for brand-vs-audience profiles. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

The substrate doc should cross-reference `../ocean/ocean.md` only where OCEAN is conceptually invoked: the brand/audience OCEAN input, the match/mismatch signal, and any scoring/rubric handoff. That keeps the two libraries peer-level while still making the knowledge graph easy for later skills to follow. `.claude/skills/_shared/libraries/`

The implementation should not create scripts, schemas, registries, package metadata, skills, or runtime source files. Existing shared-library examples are mostly plain markdown methodology or contract docs, so a markdown-only addition matches the host surface. `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`; `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`

# Risks

- The biggest risk is over-lifting section 9. The source contains a real TS build plan, but this leaf's output is knowledge canon only; copying the component shipping list would turn a canon leaf into a runtime implementation proposal. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`
- The second risk is under-lifting the OCEAN scoring. A qualitative personality summary is not enough; without threshold, formulas, output shape, source filtering, and Neuroticism limits, downstream skills cannot reproduce the signal. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`
- The third risk is flattening source caveats into universal doctrine. The OCEAN lexicon identifies itself as heuristic and explicitly warns that poles overlap and review corpora skew positive; the implementation must carry those limits forward. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`
- A smaller risk is format drift. If the new docs use an elaborate new template, they will feel unlike the host's existing shared libraries; plain headings, tables, and concise contract language are the better fit. `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`; `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md`
- The current implementation `plan.md` is not execution-ready because it still contains pending scaffold text. The next synthesis should rewrite it before implementation, not ask `implement-issue` to infer the contract from planning artifacts.

# Simpler Alternative

A simpler implementation would create one combined `audience-concept-substrate.md` and append OCEAN inside it. I do not recommend that path because the planning synthesis settled OCEAN as an independently reusable peer library, and the live library surface favors topic folders over bundled unrelated topics. `.claude/skills/_shared/libraries/`

The narrow acceptable simplification is to avoid an extra `INDEX.md` for either new folder. Existing shared libraries do not require an index when a folder has a single obvious document, and the two planned folders each have one canonical doc. `.claude/skills/_shared/libraries/`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution, replacing all pending scaffold language with concrete file targets, source inputs, boundaries, and verification steps.
- [ ] Create `.claude/skills/_shared/libraries/audience-concept-substrate/`.
- [ ] Create `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`.
- [ ] Preserve the source document's major section order: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9-data-shapes-only, and 10.
- [ ] Carry the section 7 7R prescription/channel table in the substrate doc.
- [ ] Carry all three section 8 locked decisions and record the still-open items as open-at-source.
- [ ] Extract only the section 9 field lists named in the planning brief; do not port or recommend connectors, corpus store, orchestrator, capability registry, or TS runtime.
- [ ] Create `.claude/skills/_shared/libraries/ocean/`.
- [ ] Create `.claude/skills/_shared/libraries/ocean/ocean.md`.
- [ ] Transcribe the OCEAN EN/DE/HR high/low lexicon by trait.
- [ ] Preserve the OCEAN heuristic limits, pole-overlap warning, review-corpus skew warning, pilot-token caveat, and Neuroticism affect-only rule.
- [ ] Include `TraitSignal { trait, label, highHits, lowHits, docs, score, range, terms }`.
- [ ] Include `MIN_HITS = 3`, null-when-thin behavior, score formula, half/range formula, and source-filtered scoring note.
- [ ] Add narrow cross-references from substrate to `../ocean/ocean.md` where OCEAN scoring or match/mismatch is invoked.
- [ ] Verify target folders exist and no unrelated library files changed.
- [ ] Verify substrate coverage heading-by-heading against `audience-concept-substrate.md`.
- [ ] Verify OCEAN coverage field-by-field against `ocean-lexicon.ts` and `ocean-signals.ts`.
- [ ] Run a negative grep over the new docs for machinery terms used as implementation instructions: connector, corpus-store, orchestrator, capability-registry, TypeScript runtime, TS runtime.
- [ ] Confirm any machinery terms that remain are source-faithful exclusions, not implementation steps.

## Rebuttal Addendum

Claude's independent implementation position is materially compatible with Codex's position and improves the execution contract in two useful ways: it turns the section 9 boundary from a general warning into a line-level extraction rule, and it catches section 10.3 as another place where engine-build wording can leak into canon. I would adopt both refinements in synthesis. The source confirms that the `RawDoc` field list is embedded between connector, orchestrator, and corpus-store lines in the section 9.1 diagram, so a copy-then-prune pass is too coarse; implementation should extract the two named field lists by hand and drop the surrounding machinery. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

I also agree with Claude's one-doc-folder refinement. The live shared-library surface has topic folders such as `copywriting/` and `motion-vocabulary/` with one canonical markdown file, while multi-file libraries such as `digital-pr-angles/` carry an index only because they expose multiple facet docs. That means the execution plan should not add `INDEX.md` or `SKILL.md` for either new folder unless the implementation itself creates multiple docs, which this leaf should not do. `.claude/skills/_shared/libraries/`

The strongest synthesis should therefore keep Codex's original structure but add Claude's extraction mechanics: two peer folders, one markdown doc each, no runtime files, no index scaffolding, and a source-ordered substrate extraction that re-frames the pre-build concept header into canon. The substrate doc should carry section 0 through section 8 and section 10's knowledge posture, but section 9 and section 10.3 require manual reduction: keep `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }`, keep the per-doc enrichment fields `method`, `theme`, `valence`, `brain-layer`, `which-input-it-feeds`, and `confidence`, keep the saturation posture/depth floors/novelty loop, and drop connector, capability-registry, orchestrator, corpus-store, and build-shipping instructions as implementation machinery. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

On OCEAN, Claude's position reinforces rather than contradicts Codex's. The implementation plan should require exact transcription of `MIN_HITS = 3`, `total = highHits + lowHits`, the score formula, the range-half formula, the final range formula, the `TraitSignal` fields, source-filtered scoring, the heuristic caveats, and the Neuroticism affect-only rule. A qualitative OCEAN summary would fail the planning brief's reproducibility criterion. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

The only caution I would add to Claude's verification wording is that the negative grep gate must distinguish forbidden *instructional* machinery from source-faithful exclusions. The new docs may need to say "connectors are excluded" or "orchestrator wording was not ported"; that is acceptable if the terms appear only as explicit exclusions or provenance notes. The failing condition is machinery language that tells the framework to build, wire, run, or register those components.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning brief, source anchors, and live shared-library surface; recommends first rewriting the pending implementation plan, then executing two markdown-only peer library additions.
- Codex rebuttal addendum added against Claude's independent implementation position; adopts the line-level section 9 and section 10.3 extraction refinements while preserving the two peer one-doc library shape.

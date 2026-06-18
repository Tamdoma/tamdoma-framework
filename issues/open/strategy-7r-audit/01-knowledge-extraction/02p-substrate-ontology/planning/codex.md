# Position

Codex recommends treating this leaf as a source-faithful knowledge extraction with a hard machinery boundary. The planning brief is already correctly scoped: `audience-concept-substrate.md` is the sole source for the substrate ontology, and the two OCEAN TypeScript files are source carriers for lexicon and scoring knowledge, not runtime to port. The target repo already has a shared library home for reusable methodology material, so the extraction should land under `.claude/skills/_shared/libraries/` without introducing a new knowledge-pack directory or workflow surface. `.claude/docs/reference-index.md`; `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/skills/_shared/libraries/`

The strongest plan is to produce exactly two engine-free methodology documents: one substrate document and one OCEAN document. The substrate document should preserve the conceptual order of section 0 through section 10, including the section 7 prescription-by-channel table, while section 9 should be mined only for the `RawDoc` evidence shape and the distillation tags. The OCEAN document should combine the multilingual trait lexicon, the Neuroticism validity rule, the output record shape, the score formulas, and the honest epistemic limits into one reproducible reference. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

The main planning risk is not missing the broad outline; the current brief already names the outline well. The risk is losing small contract-bearing details during extraction: section 0's front-door flip, section 2's consequence rules, section 8's three locked decisions, section 10.2's novelty threshold, the `TraitSignal.docs` and `TraitSignal.terms` evidence fields, source-filtered scoring, and the warning that OCEAN is a heuristic rather than a psychometric measure. Those details are what make the eventual docs reproducible instead of merely descriptive. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

# Recommended Direction

Use the plan as written, with one sharpening: make the deliverable shape explicit before implementation starts.

Recommended output:

- `.claude/skills/_shared/libraries/audience-concept-substrate.md`
- `.claude/skills/_shared/libraries/ocean.md`

The substrate document should be a methodology reference, not a copied concept note. It should keep the original section progression because that progression is itself methodological: section 0 explains why the factory front door changes; section 1 defines inputs; section 2 defines causal dependencies; sections 3 through 6 explain production flow; section 7 maps each 7R element to prescription and channel; section 8 freezes design decisions; section 9 contributes only data shapes; section 10 defines the research-depth posture. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

The OCEAN document should be one document, not split across lexicon and scoring, because scoring is not meaningful without the lexicon and the lexicon is not operationally useful without its scoring and evidence-width semantics. It should include the five-trait EN/DE/HR high/low terms, the `MIN_HITS=3` null-when-thin threshold, the score and range formulas, the `TraitSignal` record shape, the ability to score source-filtered corpora, and the limits: heuristic, overlapping poles, positive-review skew, and Neuroticism as affect-only rather than topic-fear detection. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

Planning should preserve three boundaries:

- Section 7 is owned here because it physically lives in the substrate source; later journey integration should cross-reference it rather than re-extract it.
- Section 9 is not owned as machinery; only `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` and post-distillation tags such as theme, valence, brain-layer, which-input-it-feeds, and confidence belong in the methodology.
- OCEAN TypeScript is not ported; only its data tables, formulas, output shape, source-filter behavior, and validity notes become portable knowledge.

# Risks

1. Over-lifting section 9 would smuggle the old engine into the target. The source section is titled as a build plan and includes connectors, corpus store, orchestrator, capability registry, and runtime layering. The implementation plan must require a negative check that those runtime layers do not appear as target implementation instructions in the output. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

2. Under-lifting section 9 would lose the evidence contract. The `RawDoc` shape and distillation tags are small, but they define how claims remain auditable. They should be extracted as data-shape knowledge even though their surrounding section is machinery-heavy. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

3. Splitting OCEAN into disconnected lexicon and scoring docs would make reproducibility weaker. The score only means something relative to the exact high/low poles, the evidence-width range, the `docs` evidence count, and the `terms` transparency field. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

4. Treating Neuroticism as a general fear detector would reintroduce a known validity bug. The lexicon source explicitly keeps N to affect words because safety/risk/license topics can appear in reassuring brand copy and belong in the trust ledger instead. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`

5. Producing a prose summary instead of an execution-grade reference would fail the user intent. The downstream strategy workspace needs canon that another reader can use without source access, so the deliverables need tables, formulas, data shapes, rules, and verification cues, not just narrative explanation. `issues/open/7r-framework.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

# Simpler Alternative

A simpler acceptable alternative is a single `.claude/skills/_shared/libraries/audience-concept-substrate.md` with an OCEAN appendix. It would reduce file count and guarantee the substrate and OCEAN knowledge cannot drift apart.

Codex does not recommend that as the primary path because OCEAN is a reusable scoring reference that will likely be cited by multiple later skills and integration docs. Keeping it in `ocean.md` makes the method easier to reference while still keeping the implementation small and engine-free. `.claude/skills/_shared/libraries/`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

# Checklist

### Planning Contract

- [ ] Name the two intended deliverables before implementation starts: `audience-concept-substrate.md` and `ocean.md`.
- [ ] Keep the target home as `.claude/skills/_shared/libraries/`; do not create a parallel methodology root.
- [ ] Preserve the settled source ownership: 02p reads all of `audience-concept-substrate.md`; 03p cross-references section 7 later.
- [ ] Preserve the settled machinery exclusion: no connectors, corpus-store, capability-registry, orchestrator, or OCEAN runtime implementation.

### Substrate Extraction

- [ ] Capture section 0 as the front-door flip: audience and concept replace SEO audit as the entry point; SEO becomes one R1/R7 input.
- [ ] Capture section 1's audience and concept ontology with each input's 7R feed.
- [ ] Capture section 2's dependency graph and all if-then consequence rules, including the VOC-overrides-assumptions law.
- [ ] Capture sections 3 through 5 as ordered method: pipeline, branching rules, and per-element procedure.
- [ ] Capture section 6 as the harvest source map without turning it into connector implementation.
- [ ] Capture section 7's 7R prescription-by-channel table in this leaf.
- [ ] Capture all three section 8 locked decisions, not only OCEAN.
- [ ] Extract from section 9 only the `RawDoc` shape and distillation tags; exclude the rest of the build plan.
- [ ] Capture section 10's premium saturation posture, source-class depth floors, saturation loop, and novelty threshold.

### OCEAN Extraction

- [ ] Transcribe the full EN/DE/HR high- and low-pole lexicon for O, C, E, A, and N.
- [ ] Preserve the Neuroticism affect-only rule and route topic fears to the trust ledger.
- [ ] Preserve the honest-limits note: heuristic, not psychometric; poles can overlap; review corpora skew positive; output is evidence-weighted inference.
- [ ] Capture `MIN_HITS=3` and null-when-thin behavior.
- [ ] Capture the score formula: `round(clamp(50 + 50 * (high - low) / total, 0, 100))`.
- [ ] Capture the range-half formula: `round(clamp(35 / sqrt(total), 4, 30))`.
- [ ] Capture the range formula: `[clamp(score - half, 0, 100), clamp(score + half, 0, 100)]`.
- [ ] Capture the full `TraitSignal` shape, including `docs` and `terms`.
- [ ] Capture source-filtered scoring as the mechanism that supports brand-vs-audience OCEAN comparisons.

### Verification

- [ ] Verify the substrate output against every source heading from section 0 through section 10.
- [ ] Verify the OCEAN output against both TypeScript files for every term list, formula, field, and caveat.
- [ ] Search the new docs for banned machinery terms used as instructions: connector implementation, corpus-store implementation, capability-registry implementation, orchestrator implementation, TS runtime port.
- [ ] Confirm that OCEAN scoring can be reproduced from the Markdown alone.
- [ ] Confirm that the section 7 table exists in the substrate deliverable and is marked for later 03p/07s cross-reference.

## Rebuttal Addendum

Claude's independent position improves the plan in one important host-fit area: the deliverables should be two documents inside a dedicated shared-library folder, not two loose top-level Markdown files. My independent pass was right about the logical split, but the local library surface mostly organizes reusable knowledge as named folders, with `html-artifact-fidelity.md` as the lone legacy loose file. The stronger implementation target is therefore `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` plus `.claude/skills/_shared/libraries/audience-concept-substrate/ocean.md`. `.claude/skills/_shared/libraries/`

I also accept Claude's sharper section 9 boundary. The plan already says to extract only the RawDoc shape and distillation tags, but the implementation contract should name the exact included field lists and the excluded machinery by source section: include `RawDoc { url, source, lang, fetchedAt, text, meta, confidence }` from section 9.1 and the section 9.3 per-document enrichment fields `method`, `theme`, `valence`, `brain-layer`, `which-input-it-feeds`, and `confidence`; exclude connectors, corpus-store implementation, orchestrator, capability-registry, and the component-shipping list. That makes the boundary testable instead of merely advisory. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

Claude is also right to add two source-faithful caveats that my pass implied but did not make operational enough. First, section 8's non-blocking open items should be recorded as open-at-source, not silently converted into settled methodology. Second, OCEAN should transcribe domain-tuned seed terms such as `cove`, `dolphin`, and `wild`, but mark them as re-tunable pilot-derived examples inside a heuristic starter lexicon rather than universal psychometric canon. That preserves the source while preventing downstream overconfidence. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`

I would keep my original two-document knowledge shape and OCEAN packaging judgment. The substrate and OCEAN knowledge remain independently citable but tightly related; placing them in one folder gives us both properties. I would not add a `SKILL.md`, runtime adapter, registry entry, or broader library scaffold in this leaf unless implementation finds an existing required registration point, because the issue asks for engine-free canon and the current shared-library surface already supports plain methodology documents. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/skills/_shared/libraries/`

Net recommendation after reading Claude: synthesize toward Claude's foldered-library placement and field-list granularity, Codex's two-doc OCEAN-combined knowledge split, and the shared boundary that this leaf extracts canon only. The synthesis should update the implementation-facing checklist to require the folder path, section 9 exact include/exclude list, section 8 open-at-source note, section 6 source-map-not-method-narrative boundary, and OCEAN pilot-token re-tune warning. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

### Rebuttal Of Rebuttal

Claude's rebuttal of my rebuttal lands one real improvement: OCEAN should not be buried inside an `audience-concept-substrate/` folder if we are also saying it is independently reusable. The host library surface is overwhelmingly foldered, with `html-artifact-fidelity.md` as the only loose top-level Markdown exception, so two peer library folders fit the local convention better than either two loose files or one substrate folder containing both references. `.claude/skills/_shared/libraries/`

I therefore revise the placement recommendation to:

- `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`
- `.claude/skills/_shared/libraries/ocean/ocean.md`

That revision preserves the useful part of my earlier argument, which was the two-document knowledge split, while accepting Claude's stronger host-fit argument about folder granularity. It also preserves the anti-parallel-root guard: these are ordinary peers under the existing shared-library home, not a new knowledge root, runtime package, skill, registry surface, or scaffold. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `.claude/skills/_shared/libraries/`

I also accept Claude's refinement that the negative verification check should survive synthesis as an explicit implementation gate. The plan should require a grep-style review that banned machinery terms are not used as target implementation instructions, while still allowing source-faithful mentions where the docs explain why section 9's connectors, corpus-store, orchestrator, capability registry, component-shipping list, and TypeScript runtime are excluded. This keeps the section 9 field-list extraction auditable without flattening the source's machinery boundary into silence. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`

My final planning stance after the deeper debate is: adopt two peer foldered libraries, keep the full agreed capture contract, and carry both caveats into synthesis: section 8 open items remain open-at-source, and OCEAN pilot terms remain transcribed but explicitly re-tunable. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-lexicon.ts`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/intel/harvest/ocean-signals.ts`

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent planning position added from `planning/plan.md`, configured grounding docs, the target shared-library surface, and the three live source anchors for substrate and OCEAN knowledge.
- Codex rebuttal added after reading Claude's independent planning position; accepted the foldered-library placement correction and sharpened the section 9, section 8, section 6, and OCEAN pilot-token boundaries.
- Codex deeper-debate addendum added after reading Claude's rebuttal; revised placement to two peer foldered libraries and preserved the agreed capture and negative-verification contract.

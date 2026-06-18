# Position

The implementation pass should treat the synthesized planning brief as the real source of truth and treat the current implementation brief as a scaffold that still needs synthesis before execution. The lifecycle is already in `I-draft`, but `implementation/plan.md` still says "Pending planning approval" throughout, so implementation synthesis must first rewrite that brief into an execution-grade contract rather than letting an implementer work from the placeholder.

The implementation itself is a documentation extraction, not a runtime build. The correct deliverable is the concept directory `.claude/skills/_shared/libraries/r0-intel-method/`, with seven stage files plus a lightweight `INDEX.md`; this matches the live shared-library convention, where `_shared/libraries` is mostly concept directories and only one top-level flat markdown exception exists. `.claude/skills/_shared/libraries/`; `.claude/docs/reference-index.md`

The main implementation risk is not file creation. It is content loss. The source method is split across `SKILL.md` bodies, library guides, and kit quickrefs; several required norms are only visible in skill bodies or kits, so the implementer must re-read each source into a source ledger before writing target prose. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-ingest-brief/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-mine-voc/kit/quickref.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/kit/quickref.md`

# Recommended Direction

Use a two-step implementation shape.

First, synthesis should rewrite `implementation/plan.md` from the planning decision into a concrete execution plan: exact target files, exact source ledger, stage-by-stage extraction order, verification commands, and preservation checks. The plan should name the scaffold repair explicitly because the file currently has no executable checklist.

Second, implementation should create only the agreed concept directory and markdown files:

- `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`
- `.claude/skills/_shared/libraries/r0-intel-method/brief-intake.md`
- `.claude/skills/_shared/libraries/r0-intel-method/harvest-to-saturation.md`
- `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`
- `.claude/skills/_shared/libraries/r0-intel-method/input-distillation.md`
- `.claude/skills/_shared/libraries/r0-intel-method/recon.md`
- `.claude/skills/_shared/libraries/r0-intel-method/intel-sources.md`
- `.claude/skills/_shared/libraries/r0-intel-method/keyword-opportunity.md`

Do not add `SKILL.md`, scripts, runtime registry code, Ahrefs/GSC clients, secret-env mechanics, validators, generated tests, or handoff frontmatter. The source `intel-sweep` and `intel-keywords` skills contain Ahrefs breaker mechanics, but the portable method should keep the non-substitution and estimate-labeling doctrine while naming the breaker-vs-doctrine split as machinery-vs-method. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-sweep/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-sweep/libraries/intel-sources-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/SKILL.md`

Implementation should preserve the source partition rather than blending everything into a long essay. Brief intake, harvest, VOC, distillation, recon, source reasoning, and keyword opportunity are separate source-method stages, and separate target files make the extraction auditable against those source surfaces. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-ingest-brief/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-harvest/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-recon/SKILL.md`

The `INDEX.md` should be a map, not a synthesis engine. It should list components, source coverage, and the R0 spine from brief intake to keyword opportunity, including the normalized host destination for produced client intelligence: `.spec/shared/business/`. That destination is resolved by `businessDir()` and documented as the shared business-data home, while the reusable methodology belongs in `_shared/libraries`. `.claude/hooks/infrastructure/paths.ts`; `.claude/docs/framework-overview.md`; `.claude/skills/_shared/business-data-discovery.md`

# Risks

1. The scaffold implementation brief can mislead execution. If synthesis does not replace the pending placeholders, the implementer has no executable contract even though the lifecycle says `I-draft`.

2. A library-only extraction will miss required method rules. The brief-intake categories and unknown-labeling rule live in `intel-ingest-brief/SKILL.md`; OCEAN application, prescription seeds, relatability fuel, and old/limbic/new priming are distributed across `intel-mine-voc/SKILL.md`, `input-distillation-guide.md`, and the quickref. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-ingest-brief/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-mine-voc/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-mine-voc/libraries/input-distillation-guide.md`

3. Machinery can leak into the method docs. Source files include handoff validation, runtime commands, capability registry calls, env mechanics, and HALT paths; these should be recorded only when needed to explain a method split, not copied as execution requirements. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-harvest/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-sweep/SKILL.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/SKILL.md`

4. Formula fidelity is easy to damage. `keyword-opportunity.md` must preserve the source framing: opportunity score is analyst judgement, with demand as volume on a log-scaled basis, winnability as `(100 - KD)` tempered by DR, and fit as brand-job relevance. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/libraries/keyword-opportunity-guide.md`

5. Cross-library ownership can drift. This leaf should document OCEAN application inside distillation, but should cross-reference 02p for the measurement primitive instead of re-transcribing lexicon and scoring internals. The planning brief already assigns 07s to arbitrate the final seam.

# Simpler Alternative

The smallest acceptable implementation is still the eight-file concept directory, because the seven stage files are the settled decision and the source method is genuinely stage-partitioned. A single flat `r0-intel-method.md` would be simpler to create, but it would discard the host-fit decision and make source-ledger verification harder.

The simplification I would allow is inside prose density: each stage file can be compact and table-driven where the source is rubric-like, as long as the acceptance-critical rules are present and source-mapped. Do not add a separate generated ledger artifact unless implementation synthesis explicitly makes it part of the deliverable; a source map inside `INDEX.md` is enough.

# Checklist

- [ ] Before implementation, rewrite `implementation/plan.md` from its pending scaffold into an execution-grade implementation brief.
- [ ] Create `.claude/skills/_shared/libraries/r0-intel-method/` and only the eight agreed markdown files.
- [ ] Build a source ledger in the implementation plan or `INDEX.md` that names every source file actually mined.
- [ ] Re-read the exact source set before prose extraction: all six `intel-*` `SKILL.md` bodies, all listed library guides, and all relevant kit quickrefs.
- [ ] Extract brief intake from `intel-ingest-brief/SKILL.md`, including the seven categories and unknown-labeling rule.
- [ ] Extract harvest saturation from `intel-harvest/SKILL.md` and `harvest-plan-guide.md`, including locale-per-pass, competitor depth, source-class depth floors, saturation loop, `noveltyThreshold`, SERP map, and trust-signal framing.
- [ ] Extract VOC mining and input distillation from `intel-mine-voc` sources, including gaps taxonomy, source heuristics, vocabulary map, frequency x intensity ranking, 16 inputs, OCEAN application, archetype, awareness, prescription seeds, confidence labels, and relatability fuel.
- [ ] Extract recon from `intel-recon` sources, including SERP feature checklist, PAA expansion, roll-up synthesis, four tagging axes, valence taxonomy, and breadth-first discipline.
- [ ] Extract intel-source reasoning from `intel-sweep`, preserving direct/indirect taxonomy, row provenance, estimate labeling, and the breaker-vs-doctrine split.
- [ ] Extract keyword opportunity from `intel-keywords`, preserving one pass per locale, cost discipline, KD field asymmetry, intent-to-brain-layer map, fork-seeds, and exact opportunity-score framing.
- [ ] Add `.spec/shared/business/` as R0's produced-intel destination in the method spine, with a cross-reference to `.claude/skills/_shared/business-data-discovery.md`.
- [ ] Verify no `SKILL.md`, scripts, runtime registry code, clients, validators, secret-env mechanics, handoff frontmatter, or HALT execution lane appears in the new concept directory.
- [ ] Verify every stage file is reproducible on its own and the `INDEX.md` source map can trace each major rule back to a source file.

## Rebuttal Addendum

Claude's implementation position usefully sharpens the execution contract, and I would fold most of it into synthesis. In particular, the `INDEX.md` naming point is stronger than my initial phrasing: the live multi-doc shared-library folders use `INDEX.md` as the entry document, while the observed `README.md` and bare markdown forms are single-doc patterns. That makes `INDEX.md` not just acceptable, but the right host-shaped entry point for this seven-component concept. `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md`; `.claude/skills/_shared/libraries/`

I also agree that `digital-pr-angles/` is the nearest local pattern for implementation shape: component markdown files plus a source/provenance index. The important qualification is exactly the one Claude names: do not copy its `SKILL.md` or any skill machinery into this leaf. The synthesis should say "reuse the index-plus-components layout, minus execution surfaces by explicit constraint," not "clone the digital-pr-angles folder." `.claude/skills/_shared/libraries/digital-pr-angles/`

Claude's source ledger is a material improvement over my first pass because it includes the quickrefs for `intel-ingest-brief`, `intel-recon`, and `intel-sweep`. The narrow existence check confirms those surfaces exist in the source tree, so implementation synthesis should adopt Claude's fuller ledger and require each component writer to re-read the relevant source files before writing. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-ingest-brief/kit/quickref.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-recon/kit/quickref.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-sweep/kit/quickref.md`

The only place I would tighten Claude's plan is around the implementation-plan repair. Claude assumes the implementation job can now "execute in four ordered phases," but the actual `implementation/plan.md` is still a pending scaffold. The synthesis pass must first rewrite that plan into the canonical execution brief and only then proceed to authoring. Otherwise an implementer could follow the consultant file instead of the judge file, which violates the consult workflow's file roles. `issues/open/strategy-7r-audit/01-knowledge-extraction/04p-intel-method/implementation/plan.md`; `issues/open/strategy-7r-audit/01-knowledge-extraction/04p-intel-method/planning/plan.md`

I would also keep the verification language method-focused rather than grep-only. A forbidden-content scan is good for obvious leakage, but it cannot prove that the docs preserved body-only method norms, the opportunity-score honesty label, or the OCEAN application/measurement boundary. Synthesis should include both negative checks (no `SKILL.md`, no client code, no handoff/frontmatter, no breaker/HALT execution lane) and positive fidelity checks against the source ledger. `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-keywords/libraries/keyword-opportunity-guide.md`; `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/intel-mine-voc/libraries/input-distillation-guide.md`

Net: Claude's position should mostly win on execution detail, while Codex's scaffold-repair warning should remain the first gate. The merged implementation plan should be: repair `implementation/plan.md`; adopt the fuller source ledger; write the seven component docs in R0 order; write `INDEX.md` last using the host index-plus-components pattern; verify both machinery exclusion and method fidelity.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position written for `I-draft`; `implementation/plan.md` is still a pending scaffold, so this position recommends implementation synthesis repair the execution brief before code/document edits.
- Codex implementation rebuttal written against Claude's independent implementation position; adopts the `INDEX.md`/`digital-pr-angles` pattern refinement and fuller source ledger, while preserving the scaffold-repair gate before execution.

# Position

The implementation phase should start by converting the pending `implementation/plan.md` scaffold into a real execution contract, then execute the coherence pass as a bounded documentation integration over the already-landed library surfaces. The current implementation brief still says "Pending planning approval," while the planning synthesis now contains the actual contract: top-level `7r-methodology.md` spine, in-place cross-reference fixes, OKF concept-doc frontmatter, vocabulary normalization, and a machinery-exclusion audit.

The live repo supports that shape. Shared methodology knowledge already lives under `.claude/skills/_shared/libraries/`, and the configured reference index already catalogs the relevant 7R bundle files rather than a nested `7r-methodology/` folder, so file moves would create unnecessary index churn. `.claude/docs/reference-index.md`

The highest-risk implementation fact is that two docs currently carry the 7R prescription table: `audience-concept-substrate.md` owns the ontology-level `7R x prescription x channel` map, while `report-structure.md` carries a report-render table with the same row set. The execution plan should make the substrate table the canonical owner and convert the report table into an explicit projection, not leave two equal-looking owners. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/report-structure.md`

The OKF work is additive metadata, not a restructuring project. The persuasion-doctrine component docs already show the local precedent: YAML frontmatter with `type`, `title`, `description`, `tags`, and `timestamp`, followed by body prose and citations, while the host-style uppercase `INDEX.md` remains plain markdown. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/relatability-model.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/three-brain-blueprint.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`

# Recommended Direction

Rewrite `implementation/plan.md` from the synthesized planning brief before execution. The rewritten plan should not preserve the pending scaffold language; it should become the concrete issue contract with these ordered lanes:

1. Update the implementation intent, scope, risks, ordered execution, regression checklist, rollout notes, grounding anchors, and done means from the planning synthesis.
2. Create `.claude/skills/_shared/libraries/7r-methodology.md` as a top-level host-style spine, not an `INDEX.md`, and register it in `.claude/docs/reference-index.md`.
3. Build a short cross-reference ledger, then promote existing forward references to real relative links. Start with `7r-journey-canon.md` and `r0-intel-method/INDEX.md`, because both still name 01p/02p/07s-style unresolved targets. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`
4. Resolve the prescription-table ownership seam: `audience-concept-substrate.md` owns the canonical ontology table; `report-structure.md` references it as the report-render projection; `r1-r7-execution-method.md` should point at both by role rather than acting like the sole owner. `.claude/skills/_shared/libraries/r1-r7-execution-method.md`
5. Add OKF frontmatter to the thirteen bare concept docs only. Do not rename or reformat any `INDEX.md`, and do not move top-level single-file docs into folders.
6. Normalize shared terminology only where the docs actually diverge; put the canonical term table in the new spine and record only true doc/code tensions in the implementation plan.
7. Run the machinery-exclusion audit against the seed's exclusion list, with a provenance-aware rule: boundary notes may name stripped machinery, but executable wiring, skill frontmatter, hook/orchestrator logic, runtime client code, and brand visual-shell artifacts must not be taught as methodology. `issues/open/7r-framework.md`
8. Verify final state: links resolve, reference-index paths still exist plus the new spine row, OKF frontmatter parses, concept docs keep their current locations, no excluded machinery remains, and `r1-r7-execution-method.md` still reads cleanly as one file or the implementer stops for a planning correction.

# Risks

1. The pending implementation scaffold is the dominant process risk. If execution starts from it directly, the implementer has no concrete ordered contract and may improvise from the planning brief instead of from the phase's execution plan.
2. The prescription table can drift if the implementation merely cross-links the duplicate tables without naming the canonical owner.
3. A naive machinery scan can false-positive on allowed OKF keys or provenance notes, while a too-soft scan can miss real engine instructions. The plan needs explicit scan classes and a human read-through of boundary paragraphs.
4. OKF standardization can accidentally become file-shape churn. The implementation should add frontmatter in place and leave `INDEX.md` plus the top-level spine host-style.
5. The `r1-r7-execution-method.md` shape is still a verification gate. If it becomes unreadable after coherence links and terminology edits, the implementer should stop for planning correction rather than silently splitting or moving it.

# Simpler Alternative

The simplest viable path is to keep the implementation plan narrowly mechanical: add the spine, add frontmatter, repair only the known forward-reference stubs, declare the prescription-table owner, register the spine row, and run the exclusion audit. Do not attempt a full prose polish of every library doc unless a concrete link, term, OKF, or machinery finding requires it.

# Checklist

- [ ] Rewrite `implementation/plan.md` out of pending scaffold form before implementation execution.
- [ ] Preserve the planning decisions: top-level `7r-methodology.md`, no file moves, hybrid OKF/host-index convention, and in-place edits only.
- [ ] Add the spine row to `.claude/docs/reference-index.md` without disturbing existing rows for the six bundles.
- [ ] Add OKF frontmatter to the thirteen bare concept docs and leave the three persuasion-doctrine docs unchanged except if verification proves a concrete inconsistency.
- [ ] Promote forward stubs to resolved links and keep a ledger of source, target, anchor, and status.
- [ ] Make `audience-concept-substrate.md` section 7 the canonical prescription owner and mark `report-structure.md` as the projection.
- [ ] Put canonical terms in the spine; record only true unresolved divergences in `implementation/plan.md`.
- [ ] Run targeted machinery scans plus human review of boundary/provenance paragraphs.
- [ ] Verify parseable frontmatter, link resolution, reference-index coverage, no file moves, clean machinery audit, and single-file readability for `r1-r7-execution-method.md`.

## Rebuttal Addendum

Claude's independent implementation position improves the execution plan in one material way: the OKF sweep cannot remain "the thirteen bare concept docs only." The parent seed and reference index both show the 06p craft boundary includes `conversion-copy.md`, `seo-conversion-manual.md`, and `usability-readability.md`, and those three live docs are bare concept docs today. The implementation synthesis should replace my count-based wording with an inventory-driven rule: standardize every bare concept doc that belongs to the 7R methodology pack, including those three report-craft docs, while still excluding unrelated `_shared/libraries` canon. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/conversion-copy.md`; `.claude/skills/_shared/libraries/seo-conversion-manual.md`; `.claude/skills/_shared/libraries/usability-readability.md`

That concession needs a boundary. "Discover every bare concept doc on disk" is too broad if it means a raw sweep of all `_shared/libraries`; the scoped discovery source should be the planning brief plus the parent seed's 06p/07s membership and the configured reference-index rows for the 7R pack. Otherwise a coherence issue for the 7R methodology could silently become an OKF migration for unrelated shared libraries. The smallest safe synthesis is: enumerate the 7R-pack surfaces from the seed/reference index, classify only those as already-OKF or bare, then update Workstream E from "thirteen" to the discovered 7R-pack bare-doc set. `issues/open/7r-framework.md`; `.claude/docs/reference-index.md`

Claude is also right that the substrate/OCEAN seam is not a stub to author. The live substrate doc is nested at `audience-concept-substrate/audience-concept-substrate.md`, and the implementation plan should use that real path rather than the shorthand in the planning brief. The ledger should mark substrate<->OCEAN as resolved-on-entry and reserve promotion work for actual stubs such as `7r-journey-canon.md` and deferred-coherence notes in `r0-intel-method/INDEX.md`. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/7r-journey-canon.md`

I would still keep the implementation-plan migration as the first durable phase action. Claude says the planning brief is execution-ready; substantively, yes, but the active `implementation/plan.md` is still a pending scaffold. The lifecycle contract wants implementation synthesis to turn that scaffold into the executable issue plan before `implement-issue` runs. So the synthesis should not treat the body-before-metadata order as a substitute for rewriting the implementation brief; it should encode that order inside the rewritten brief. `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/implementation/plan.md`

On ordering, I accept discovery-first and mostly accept spine-last. The spine carries final seams and canonical terms, so finalizing it after cross-reference and vocabulary work avoids churn. The only caution is not to make physical commit splitting a requirement of the issue contract; diff-type separation is useful review hygiene, but the actual implementation acceptance should be based on verifiable final state: scoped inventory complete, OKF frontmatter parseable, reference-index row added, no file moves, links green, terminology-only body edits, and machinery audit clean.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position: recommended first rewriting the pending implementation scaffold into a concrete execution brief, then executing the coherence pass as bounded in-place documentation integration with a top-level spine, OKF concept-doc frontmatter, explicit prescription-table ownership, targeted cross-reference promotion, and provenance-aware machinery audit.
- Codex rebuttal addendum: accepted Claude's live-inventory correction that the OKF bare-doc set must include the 06p craft docs (`conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md`) and the substrate/OCEAN resolved-on-entry path correction; narrowed discovery to the 7R-pack boundary and kept implementation-plan migration as the first durable phase action.

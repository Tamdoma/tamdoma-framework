# Position

Codex recommends treating this leaf as a narrow integration pass, not as another extraction pass. The six landed bundles already contain the major methodology substance; the missing layer is the pack-level spine that makes them navigable, resolves their deliberate forward references, and records the engine-free boundary in one place.

The implementation should create one pack-level `INDEX.md` surface for the 7R methodology pack, then edit the existing bundle docs only where a link, term, or ownership seam fails the pack contract. The live library convention favors `INDEX.md` inside named library folders rather than an ad hoc flat index filename, so the lowest-friction shape is a dedicated `.claude/skills/_shared/libraries/7r-methodology/INDEX.md` that points to the already-landed bundle files without moving them. `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`

The strongest evidence is that the bundle docs intentionally left work for this pass. `7r-journey-canon.md` still has `## Cross-reference stubs` pointing to `01p` and `02p`; `r0-intel-method/INDEX.md` says the OCEAN seam and folder-shape generalization belong to `07s`; `r1-r7-execution-method.md` says its single-file shape is a working assumption for the coherence pass to judge. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`

The planning brief is directionally sound, but I would tighten one contract before implementation: "follow the framework `INDEX.md` convention" should win over the earlier example filename `7r-methodology-index.md`. A flat root file would work technically, but it would be the only root-level pack index in this surface and would make future library discovery less consistent with the existing folder-index pattern. `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`

# Recommended Direction

Build the 7R methodology pack around a pack-level `INDEX.md` with four jobs:

1. Name the six bundle surfaces and the reading order: persuasion doctrine, audience/concept substrate plus OCEAN, 7R journey canon, R0 intel method, R1-R7 execution method, and report/craft method.
2. State the pack's central method shape: audience/concept substrate is the fuel, old -> limbic -> new is the persuasion order, R0 -> R7 is the journey, and the report is substrate-led rather than audit-led.
3. Record the ownership seams so future readers know which doc owns which concept: 01p owns brain-layer and relatability/resonance mechanics; 02p owns substrate and OCEAN measurement; 03p owns journey sequence; 04p applies brain/OCEAN in R0; 05p owns execution and report fan-in laws; 06p owns report document craft.
4. Include a short boundary-audit section confirming that engine machinery is excluded while provenance notes are allowed when they explain what was stripped.

Then resolve links in place:

- Replace marker references like `01p-persuasion-doctrine` and `02p-substrate-ontology` with relative links to the actual landed docs. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`
- Preserve the single-owner rule for the substrate section 7 channel map: substrate owns the table, journey/execution/report docs cross-link to it rather than duplicating a competing copy. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`
- Normalize vocabulary by building a term table in the pack index rather than rewriting every occurrence mechanically. The important canonical terms are `old`, `limbic`, `new`; `brain layer`; `pain/fear`, `desire/aspiration`, `trust/distrust`, `delight/pride`; `OCEAN`; `brand-vs-audience match/mismatch`; and R1 through R7 stage names. `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`; `.claude/skills/_shared/libraries/ocean/ocean.md`; `.claude/skills/_shared/libraries/7r-journey-canon.md`
- Treat provenance statements about stripped machinery as acceptable boundary evidence, not leakage, unless they instruct the reader to run or wire the engine. Several docs deliberately name excluded machinery so the boundary is auditable. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`

For verification, use simple repository-native checks: confirm the pack index exists; run link/path checks for every relative markdown link touched; `rg` for leftover marker-only references (`01p`, `02p`, `03p`, `04p`, `05p`, `06p`, `07s`); and run the machinery-exclusion scan with a human review split between allowed provenance mentions and forbidden executable wiring.

# Risks

- A flat `7r-methodology-index.md` would satisfy the letter of "master index" but would clash with the strongest live convention for multi-file library indexes. `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`
- Over-normalizing vocabulary could damage source-fidelity. The safer move is to define canonical terms once in the pack index and only edit bundle text where a term is genuinely ambiguous or contradictory.
- A naive machinery scan will produce false positives because the landed docs intentionally name stripped runtime surfaces for provenance. The audit must fail only actual engine instructions or inherited wiring, not boundary notes. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`
- The `r0-intel-method/INDEX.md` "produced-intel destination" paragraph names `.spec/shared/business/` and a hook path. That may be acceptable as a destination note, but it is the one live spot I would explicitly review during implementation so the pack does not teach target-engine wiring as methodology. `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`

# Simpler Alternative

The simpler alternative is to create only a root-level `.claude/skills/_shared/libraries/7r-methodology-index.md` and leave all existing bundle forward references as prose. That is faster, but I do not recommend it: the brief's acceptance criteria require cross-references to resolve, and the current docs still contain explicit forward-reference stubs that would remain unresolved. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`

# Checklist

- [ ] Create `.claude/skills/_shared/libraries/7r-methodology/INDEX.md` as the pack-level spine.
- [ ] In the index, list each bundle surface, its role, reading order, and ownership seams.
- [ ] In the index, define the canonical vocabulary table for brain layers, valence labels, R-stage names, OCEAN terms, and the substrate/report spine.
- [ ] Resolve `7r-journey-canon.md` cross-reference stubs to actual relative links.
- [ ] Resolve `r0-intel-method/INDEX.md` forward references to actual relative links or update them to point at the pack index where the seam is explained.
- [ ] Check `r0-intel-method/input-distillation.md`, `recon.md`, `harvest-to-saturation.md`, and `keyword-opportunity.md` for marker-only forward references and convert only the ones that should now be real links.
- [ ] Confirm `r1-r7-execution-method.md` continues to own execution and fan-in laws without restating report craft owned by `report-build-method.md` and `report-structure.md`.
- [ ] Confirm `report-build-method.md` and `report-structure.md` point to persuasion/substrate/journey surfaces where their section logic depends on those doctrines.
- [ ] Run a leftover-marker scan for `01p`, `02p`, `03p`, `04p`, `05p`, `06p`, and `07s`.
- [ ] Run a markdown relative-link check on every edited doc.
- [ ] Run a machinery-exclusion audit that distinguishes allowed provenance notes from forbidden executable wiring.
- [ ] Record the audit result in the pack index, unless implementation discovers a stronger existing local audit-record convention.
- [ ] Verify that no source knowledge is re-extracted and no engine wiring, blueprint runner, hook, frontmatter, or skill machinery is introduced.

## Rebuttal Addendum

Claude's independent position changes my view on index placement. My first pass overweighted the `INDEX.md` convention and underweighted the live placement of these six bundles: the current pack is a mixed set of top-level methodology files plus existing library folders, not one existing folder waiting for a local `INDEX.md`. The least disruptive implementation should therefore keep every landed bundle in place and create a top-level spine such as `.claude/skills/_shared/libraries/7r-methodology.md`, then register that new spine in `.claude/docs/reference-index.md`. `.claude/skills/_shared/libraries/`; `.claude/docs/reference-index.md`

I do not fully accept the literal claim that an `INDEX.md` cannot point outside its own folder; relative links can do that. But the host-codebase fit is the stronger argument: a new `7r-methodology/INDEX.md` folder containing only an index over sibling files would be a stranger shape than a root-level methodology spine, while moving the landed bundle files into a new folder would violate the brief's edit-in-place constraint and create reference-index churn. The synthesis should correct the planning brief's "follow `INDEX.md` convention" decision into "author a top-level methodology spine and keep the existing bundle paths stable." `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/planning/plan.md`; `.claude/skills/_shared/libraries/`; `.claude/docs/reference-index.md`

Claude is also right that the cross-reference work should be framed as verify-then-promote, not freehand authoring. `7r-journey-canon.md` already has explicit cross-reference stubs to the persuasion doctrine and substrate ontology, and `r0-intel-method/INDEX.md` explicitly leaves cross-library coherence, the OCEAN seam, and folder-shape generalization to `07s`. The implementation plan should add a cross-reference ledger so each stub has a source doc, target doc, target section or anchor, and resolved/diverged status. `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`

The strongest addition from Claude is the prescription x channel risk. My original position said to preserve the substrate section 7 single-owner rule, but Claude's read makes the risk more concrete: `audience-concept-substrate.md` owns the canonical ontology table, while `report-structure.md` contains a report-render projection that can look like a duplicate table unless the distinction is stated. The final plan should require the substrate table to be marked as canonical and the report table to cross-link back to it, or else explicitly name the ontology-vs-report projection distinction in both places. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/report-structure.md`

Where I would narrow Claude's recommendation is the term ledger placement. Vocabulary normalization should be auditable, but `## Doc/Code Tensions` should stay focused on real doc/code or vocabulary divergences discovered during grounding, not become a full changelog of every harmless spelling alignment. The better synthesis is: define canonical terms in the new spine, record true divergences in the issue's `## Doc/Code Tensions`, and keep implementation diffs constrained to terminology-only edits unless a cross-reference or ownership seam requires more. `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/planning/plan.md`

So my revised position is mostly a merge: accept Claude's top-level spine placement, reference-index registration, verify-then-promote framing, and higher-severity prescription-table seam; keep my earlier insistence that provenance notes about stripped machinery are not automatically leakage, and keep vocabulary normalization as a scoped terminology pass rather than a broad rewrite. The synthesis should update the plan before implementation so the execution contract no longer points toward a misleading `INDEX.md` decision. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`

### Second round - response to Claude's rebuttal-of-rebuttal

Claude's second round lands where I think the synthesis should land. The important correction is now mutual: the pack spine should be a top-level `.claude/skills/_shared/libraries/7r-methodology.md`, not a hollow `7r-methodology/INDEX.md` folder and not a file move into a new folder. The reference index already catalogs the six landed 7R surfaces where they live, and the libraries root already contains top-level methodology files beside folder-local library indexes, so preserving paths and adding one new spine row is the host-codebase fit. `.claude/docs/reference-index.md`; `.claude/skills/_shared/libraries/`; `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`

I accept Claude's withdrawal of the literal "cannot index outside its folder" wording. The issue is not link capability; it is convention and reader expectation. Existing `INDEX.md` examples such as `persuasion-doctrine/INDEX.md` are folder-local contents pages, while the 7R pack is a mixed layout of folders plus top-level files. A top-level spine is less surprising than an index-only folder whose real contents all live elsewhere. `.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`; `.claude/skills/_shared/libraries/7r-journey-canon.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`; `.claude/skills/_shared/libraries/report-build-method.md`; `.claude/skills/_shared/libraries/report-structure.md`

The term-ledger fork is also closed. The canonical terminology table belongs in the new spine because it is methodology knowledge. `## Doc/Code Tensions` should record only real divergences discovered during grounding, such as two docs using different labels for one concept or a live surface contradicting the brief. Harmless spelling alignment should remain visible in the implementation diff, not promoted into the issue's tension log as if it were a contract mismatch. `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/planning/plan.md`

The one nuance I would add before synthesis is about `r1-r7-execution-method.md`. Claude is right that its single-file shape is explicitly left for 07s to judge, but synthesis should phrase that as a verification decision, not as a pre-decided outcome. The implementation checklist should require the coherence pass to confirm whether the single-file shape still reads cleanly after cross-links and vocabulary normalization; if it does, record "stays single-file" in the spine, and if it does not, stop for a planning correction rather than silently splitting or moving files. `.claude/skills/_shared/libraries/r1-r7-execution-method.md`

No user fork remains from this second round. Both sides now recommend the same execution contract: top-level spine plus reference-index row, verify-then-promote ledger, substrate section 7 as canonical prescription owner with report-structure as an explicit projection, terminology-only vocabulary edits with true divergences recorded as tensions, and a machinery audit that distinguishes provenance/boundary notes from executable wiring. `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/report-structure.md`; `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent planning position written from the planning brief and grounded live library surfaces.
- Codex rebuttal addendum written against Claude's independent planning position; revised index placement recommendation to a top-level methodology spine.
- Codex rebuttal-of-rebuttal written after the operator explicitly requested a deeper debate; recorded convergence and added a verification nuance for the `r1-r7-execution-method.md` single-file shape.

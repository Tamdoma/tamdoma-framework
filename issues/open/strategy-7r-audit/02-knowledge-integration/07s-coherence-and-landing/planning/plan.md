# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `02-knowledge-integration`
Issue root: `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/`

## User Intent Snapshot

Cohere the six extracted bundles into one portable methodology pack and finalize them as committed `_shared/libraries` canon.

- **Requested change:** Build a master index/spine over the six bundles, resolve every cross-reference, normalize vocabulary, run the machinery-exclusion audit, and confirm the bundles read as one coherent methodology landed in `.claude/skills/_shared/libraries/`.
- **Outcome sought:** One indexed methodology pack whose cross-references resolve (relatability→resonance, substrate→7R feed, macro 7R ↔ micro page self-similarity), whose vocabulary is consistent, and which contains zero excluded machinery.
- **Why this matters now:** The six extraction leaves run in parallel and write disjoint files; without a sequential coherence pass they risk dangling cross-references, inconsistent terms, and leaked machinery before the machinery-build phase consumes them.
- **Constraints and exclusions:** Integration only — does not re-extract source knowledge and does not introduce engine wiring.
- **Decision trigger:** Complete when all cross-references resolve, terminology is consistent across bundles, the exclusion audit finds no machinery, and a master index exists.

## Observed Symptom

Independently extracted bundles risk dangling cross-references, inconsistent terms, and leaked machinery. Each leaf authored its own doc against its own sources; nothing yet guarantees the set coheres as one methodology.

## Expected Behavior

One indexed methodology pack under `.claude/skills/_shared/libraries/` whose cross-references resolve, whose vocabulary is consistent across the six bundles, and which contains zero excluded machinery — readable as one methodology, ready for the machinery-build phase to consume.

## Scope Of The Leaf

Coherence + finalization of the landed libraries (this phase has a dependency barrier: runs only after all 01 extraction leaves complete).

Named-surface inventory:
- **Master index/spine** over the six bundles — a new `_shared/libraries/7r-methodology-index.md` (or equivalent) that names every doc and its role.
- **Cross-reference resolution** in place: relatability→resonance gate (01p), substrate→7R feed (02p §1 7R-feed columns into the journey), the §7 prescription×channel table cross-link (02p ↔ 03p), and the macro 7R ↔ micro six-part-page self-similarity (03p ↔ 01p).
- **Vocabulary consistency** — normalize shared terms across the six docs (e.g. brain-layer names, valence taxonomy labels, R-stage names, OCEAN trait names).
- **Machinery-exclusion audit** — walk every landed doc against the seed's out-of-scope list; confirm no orchestrator/handoff/hook logic, no intel TS runtime, no skill frontmatter/wiring, no blueprint bindings, no brand visual shell, no meta authoring knowledge leaked in.

## Non-Goals

- Re-extracting any source knowledge (the six leaves own that).
- Introducing engine wiring of any kind.
- Building the workspace/blueprint/skills (phase 03) or the reference audit (phase 04).

## Deliverables

- A master index/spine doc under `.claude/skills/_shared/libraries/`.
- Edited bundle docs with all cross-references resolved and vocabulary normalized.
- A short machinery-exclusion audit record (text) confirming zero leaked machinery against the seed's out-of-scope list.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (the 07s coherence-pack breakdown entry; the acceptance criteria; the full out-of-scope list).
- The six landed extraction bundles (01p–06p outputs) in `_shared/libraries/`.
- The framework's existing `_shared/libraries/` index conventions (e.g. `INDEX.md` files in `humanizer-contract/`, `image-slot-coverage/`).

## Findings

- The framework already uses `INDEX.md` files inside multi-file library folders (e.g. `humanizer-contract/INDEX.md`); the master index should follow that convention rather than inventing a new index format.
- The macro↔micro self-similarity (the 7R journey shape mirrors the six-part page blueprint) is an explicit coherence claim in the seed acceptance criteria and must be stated, not merely implied.
- The §7 prescription×channel table is owned by 02p; 03p only cross-references it — coherence must confirm that single-owner cross-link resolves and is not duplicated.

## Recommended Direction

Build the index and spine, walk every cross-reference, normalize shared terms in place, and run a final exclusion audit against the out-of-scope list. Follow the framework's `INDEX.md` convention for the master index. State the macro↔micro self-similarity and the substrate→7R feed explicitly.

## Decision Framing

- **Index format:** follow the framework `INDEX.md` convention. Settled.
- **Edit-in-place vs new coherence doc:** cross-reference/vocabulary fixes are applied in place to the bundle docs; only the index is net-new. Settled.
- Inherited operator-locked decisions: integration only; no re-extraction; no wiring.

## Detailed Checklist

### Workstream A — Master index
- [ ] Author `_shared/libraries/7r-methodology-index.md` naming every bundle doc + its role + reading order.
- [ ] Follow the framework `INDEX.md` convention.

### Workstream B — Cross-reference resolution
- [ ] Resolve relatability→resonance gate cross-link (01p docs).
- [ ] Resolve substrate→7R feed (02p §1 columns → 03p journey).
- [ ] Resolve the §7 prescription×channel cross-link (02p owner ↔ 03p reference); confirm no duplication.
- [ ] State the macro 7R ↔ micro six-part-page self-similarity (03p ↔ 01p).
- [ ] De-dupe the report-build seam: 05p owns the reality-stage *synthesis method* (7R×channel prescription, voc-spine, honesty law); 06p owns the report *structure/craft* (synthesis map, 17-section spine, services catalog, language/headline/`.foryou`, branding). Confirm the two land in disjoint docs with a single cross-link. (sweep)
- [ ] De-dupe the OCEAN seam: 02p owns the OCEAN ontology + lexicon + scoring formulas; 04p captures the OCEAN *scoring rules embedded in the distillation method* (two-profile mandate, N→trust-ledger, self-presented-directional). Confirm 04p references 02p's formulas rather than restating them. (sweep)

### Workstream C — Vocabulary normalization
- [ ] Normalize brain-layer names, valence taxonomy labels, R-stage names, OCEAN trait names across all six docs.
- [ ] Confirm no term means two things across docs.

### Workstream D — Machinery-exclusion audit
- [ ] Walk every landed doc against the seed out-of-scope list (orchestrator/handoff/hook, intel TS runtime, skill frontmatter/wiring, blueprint bindings, brand shell, meta authoring).
- [ ] Record the audit result (zero machinery) as a text note.

### Workstream E — Verification
- [ ] All cross-references resolve (no dangling links).
- [ ] Terminology consistent across bundles.
- [ ] Exclusion audit finds no machinery.
- [ ] The pack reads as one methodology.

## Acceptance Criteria

- All cross-references resolve, terminology is consistent across bundles, and the exclusion audit finds no machinery; the pack reads as one methodology.
- The macro (7R journey) ↔ micro (six-part page) self-similarity and the substrate→7R feed are preserved and stated.
- A master index/spine exists following the framework `INDEX.md` convention.

## Constraints And Exclusions

- Integration only — does not re-extract source knowledge or introduce engine wiring.
- Edit cross-references/vocabulary in place; only the index is net-new.

## Done Means

The six bundles read as one coherent, indexed methodology pack in `_shared/libraries/`; cross-references resolve, vocabulary is consistent, and the exclusion audit is clean — ready for the machinery-build phase.

## Grounding Anchors

- `.claude/skills/_shared/libraries/` (the landed 01p–06p bundles + target index conventions)
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (target index convention reference)
- `issues/open/7r-framework.md` (out-of-scope list for the exclusion audit)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Index convention:** the framework uses `INDEX.md` inside library folders; the master index must follow this, not invent a new format. Resolved.
- **§7 single-owner cross-link:** must resolve to 02p without duplication in 03p. Resolved (verified at coherence).
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series; this leaf is the seed's coherence-pack leaf, now also finalizing the libraries' committed `_shared/libraries` landing.
- The planning-time 5-agent leftover sweep surfaced two cross-leaf seams for this coherence pass to de-dupe: the 05p/06p report-build boundary (synthesis method vs structure/craft) and the 02p/04p OCEAN boundary (ontology+formulas vs distillation-method scoring rules). Both added to Workstream B.

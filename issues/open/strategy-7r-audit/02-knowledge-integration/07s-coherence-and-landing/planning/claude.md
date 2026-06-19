# Position

This leaf is correctly scoped as an integration-only coherence pass: index, cross-reference resolution, vocabulary normalization, and a machinery-exclusion audit over the six landed bundles, with no re-extraction and no wiring. The brief's intent is sound. But two host-codebase facts the brief understates change how the work should actually run, and one decision in the brief ("follow the framework `INDEX.md` convention") is mis-grounded and should be corrected before any index is authored.

**Fact 1 — the cross-references already exist as forward stubs, so this is a resolution-and-verification pass, not an authoring pass.** The landed journey canon already carries a `## Cross-reference stubs` section that names the 01p persuasion doctrine and the 02p substrate §7 prescription×channel map as its targets (`.claude/skills/_shared/libraries/7r-journey-canon.md`). The framework reference index even describes the canon doc as carrying "named forward stubs to the persuasion doctrine and substrate ontology" (`.claude/docs/reference-index.md`). The coherence job is therefore to walk each existing stub, confirm the named target section and anchor actually exist in the peer doc, and promote each stub from "named forward reference" to "resolved link" — not to invent cross-references from a blank page. The brief's Workstream B reads as if the links are dangling; in reality most are stubbed and need verification, which is a different (and smaller, but stricter) task.

**Fact 2 — the framework already catalogs all six bundles in `.claude/docs/reference-index.md`.** Lines 161–185 of that file already register `persuasion-doctrine/`, `7r-journey-canon.md`, `r1-r7-execution-method.md`, `report-structure.md`, `report-build-method.md`, `audience-concept-substrate/audience-concept-substrate.md`, and `ocean/ocean.md` (`.claude/docs/reference-index.md`). This is the configured grounding index for the whole repo. That has two consequences the brief misses: (a) it is a hard preservation constraint — if the coherence pass renames or moves any bundle file, those reference-index paths break and the grounding index goes stale, so file moves are costly; and (b) the new master index is a *different artifact* from the reference index (reading order + cross-ref map + the macro↔micro self-similarity claim, versus the reference index's merge-time/explain-time lookup table), so it is genuinely net-new, but the two must be kept mutually consistent.

**Correction — the "follow `INDEX.md` convention" decision does not fit these six bundles.** The framework's `INDEX.md` files are *folder-local* indexes for a single multi-file library bundle: `humanizer-contract/INDEX.md`, `image-slot-coverage/INDEX.md`, `persuasion-doctrine/INDEX.md`, `r0-intel-method/INDEX.md`. The six 7R bundles are not collected under one folder — they are scattered at the top level of `_shared/libraries/`, a mix of three folders (`persuasion-doctrine/`, `audience-concept-substrate/`, `r0-intel-method/`) and several top-level single files (`7r-journey-canon.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`), interleaved with many unrelated libraries (`.claude/skills/_shared/libraries/`). An `INDEX.md` literally cannot index files that live in a folder it is not the parent of. So the brief's stated decision ("Index format: follow the framework `INDEX.md` convention. Settled.") rests on a convention that does not apply. The honest options are: collect the six into a new `_shared/libraries/7r-methodology/` folder and add an `INDEX.md` (heavy — moves seven+ paths, breaks every reference-index entry and every existing cross-link, contradicts the "edit in place, only the index is net-new" constraint); or author a top-level spine doc that matches the *other* established convention — top-level single-file methodology docs like `7r-journey-canon.md` and `report-structure.md` already living at `_shared/libraries/` root. The second fits the in-place constraint and the existing layout; the first does not.

# Recommended Direction

Run the pass in this order, treating it as verify-then-resolve over already-landed canon, with the lowest-net-complexity placement for the one net-new artifact.

1. **Author one top-level spine doc, not an `INDEX.md`.** Write `.claude/skills/_shared/libraries/7r-methodology.md` (a top-level methodology spine matching the existing top-level-doc convention), naming every bundle doc, its role, and the intended reading order, and stating the macro (7R journey) ↔ micro (six-part page) self-similarity and the substrate→7R feed explicitly as the seed acceptance criteria require (`issues/open/7r-framework.md`). Do not move any bundle file. Add the spine doc as one new row to `.claude/docs/reference-index.md` so the grounding index stays complete.

2. **Build a cross-reference ledger and walk every stub.** For each cross-reference in scope — relatability→resonance gate (within `persuasion-doctrine/`), substrate→7R feed (substrate §1 feed columns → journey), the §7 prescription×channel cross-link (journey-canon → substrate §7), and the macro↔micro self-similarity (journey ↔ persuasion six-part page) — open the named target, confirm the section/anchor exists, and convert the forward stub to a resolved reference. Record each as resolved/diverged in the ledger.

3. **Resolve the prescription×channel ownership seam explicitly.** There are two prescription×channel tables in the landed canon: the canonical ontology table at `audience-concept-substrate.md` §7 ("7R × prescription × channel", line 177) and a report-render projection at `report-structure.md` §5 ("The 7R × channel prescription", line 52). The reference index confirms both docs claim a "7R×channel prescription table" (`.claude/docs/reference-index.md` lines 166, 184). Coherence must declare the substrate §7 the single canonical owner and re-state `report-structure.md` §5 as a report-render projection that cross-links to §7, rather than a second silently-drifting copy — or, if they are genuinely distinct (ontology map vs report CTA table), state that distinction in both docs so a reader cannot mistake one for a stale copy of the other. This is the single highest-risk coherence item and must not be flattened into a one-line checkbox.

4. **Normalize vocabulary as terminology-only edits, with a term ledger.** Normalize brain-layer names, valence taxonomy labels, R-stage names, and OCEAN trait names across the six docs, but constrain edits to terminology — these bundles are already merged canon (all six 01p–06p leaves are at `D-merge` in `issues/open/strategy-7r-audit/state.yaml`), so a vocabulary pass must not silently rewrite settled method content. Record every normalized term in a ledger inside `## Doc/Code Tensions` so the change is auditable.

5. **Run the machinery-exclusion audit against the seed's out-of-scope list and record it.** Walk every landed doc against the explicit out-of-scope list in `issues/open/7r-framework.md` (orchestrator/handoff/hook, intel TS runtime, skill frontmatter/wiring, blueprint bindings, brand visual shell, meta authoring) and write the audit result (zero machinery, or the findings) as a text note in the issue.

6. **De-dupe the two named cross-leaf seams** (05p/06p report-build boundary, 02p/04p OCEAN boundary) as the addendum log already flags, confirming each lands in disjoint docs with a single cross-link rather than duplicated content.

# Risks

Severity-ordered.

1. **Prescription×channel duplication (high).** Two tables exist (`audience-concept-substrate.md` §7 and `report-structure.md` §5). If the coherence pass treats "resolve the §7 cross-link" as a single checkbox it will miss that a second copy lives in `report-structure.md`, leaving two prescription tables that can drift apart. Smallest safe fix: declare one canonical owner (substrate §7), restate the other as an explicit cross-linked projection, and verify their content agrees at audit time. Verification: grep both docs for the prescription table and confirm one is marked canonical and the other cross-links to it.

2. **Vocabulary edits regressing merged canon (high).** All six bundles are already at `D-merge`. An in-place "normalize terms" pass that strays beyond terminology can silently alter settled, source-verified method content (e.g. OCEAN scoring formulas, the Neuroticism-affect-only rule, R-stage definitions). Smallest safe fix: restrict edits to term spelling/labels, never method substance, and keep a term ledger. Verification: diff each edited bundle and confirm only terminology tokens changed.

3. **Mis-placed index breaking the grounding surface (medium).** Choosing the `INDEX.md`-in-folder path would force moving six+ files and break every `reference-index.md` path and every existing cross-link. Smallest safe fix: author a top-level spine doc and leave all bundle files in place. Verification: confirm no bundle path changed and `reference-index.md` still resolves.

4. **Treating stubs as dangling and re-authoring them (medium).** The stubs already exist; re-authoring risks introducing a second, differently-worded statement of the same link. Smallest safe fix: verify-and-promote existing stubs, only adding a stub where none exists. Verification: each cross-reference traces to exactly one stub location.

5. **Reference-index drift (low).** Adding the new spine doc without registering it leaves the grounding index incomplete. Smallest safe fix: add one row to `reference-index.md`. Verification: the spine doc appears in `reference-index.md`.

# Simpler Alternative

If the operator wants the absolute minimum: skip a standalone spine doc entirely and instead add a short `## 7R methodology map` section to the existing `7r-journey-canon.md` (already the natural spine — it owns the phase order and already carries the cross-reference stubs), listing the six bundles, their reading order, and the macro↔micro statement. This avoids a net-new file and a `reference-index.md` row, at the cost of overloading the journey canon with index duties it was not extracted to carry. I do not recommend this — the seed explicitly calls for a "master index/spine over all six bundles" as a distinct deliverable, and a separate spine doc keeps the journey canon single-purpose — but it is the lower-file-count path if file count is the constraint. The cross-reference, vocabulary, and audit workstreams are unchanged either way.

# Checklist

### A — Master spine
- [ ] Author `.claude/skills/_shared/libraries/7r-methodology.md` as a top-level spine (not an `INDEX.md`); name every bundle, its role, and reading order.
- [ ] State the macro (7R journey) ↔ micro (six-part page) self-similarity explicitly.
- [ ] State the substrate→7R feed explicitly.
- [ ] Add one row for the spine doc to `.claude/docs/reference-index.md`.

### B — Cross-reference resolution (verify-then-promote)
- [ ] Build a cross-reference ledger (source doc, target doc, target anchor, status).
- [ ] relatability→resonance gate: confirm target section exists in `persuasion-doctrine/`; promote stub.
- [ ] substrate→7R feed: confirm substrate §1 feed columns map into the journey; promote stub.
- [ ] §7 prescription×channel: confirm `7r-journey-canon.md` stub resolves to `audience-concept-substrate.md` §7; promote.
- [ ] macro↔micro self-similarity: confirm journey↔persuasion six-part-page stub resolves both ways.
- [ ] 05p/06p report-build seam: confirm synthesis-method vs structure/craft land in disjoint docs with one cross-link.
- [ ] 02p/04p OCEAN seam: confirm 04p references 02p's formulas rather than restating them.

### C — Prescription×channel ownership seam
- [ ] Declare `audience-concept-substrate.md` §7 the single canonical prescription×channel owner.
- [ ] Restate `report-structure.md` §5 as a cross-linked report-render projection (or state the explicit ontology-vs-CTA distinction in both docs).
- [ ] Verify the two tables agree (no silent drift).

### D — Vocabulary normalization (terminology-only)
- [ ] Normalize brain-layer names, valence labels, R-stage names, OCEAN trait names across all six docs.
- [ ] Restrict every edit to terminology; touch no method substance.
- [ ] Record normalized terms in a term ledger under `## Doc/Code Tensions`.
- [ ] Confirm no term means two things across docs.

### E — Machinery-exclusion audit
- [ ] Walk every landed doc against the out-of-scope list in `issues/open/7r-framework.md`.
- [ ] Confirm: no orchestrator/handoff/hook, no intel TS runtime, no skill frontmatter/wiring, no blueprint bindings, no brand shell, no meta authoring.
- [ ] Record the audit result (zero machinery, or findings) as a text note.

### F — Verification (preservation)
- [ ] All cross-references resolve (no dangling links); ledger fully green.
- [ ] Terminology consistent across bundles; diffs show terminology-only changes.
- [ ] No bundle file moved; `reference-index.md` paths still resolve and include the new spine.
- [ ] Exclusion audit clean.
- [ ] The pack reads as one methodology.

## Rebuttal Addendum

Responding to Codex's independent position (not its rebuttal).

**Where we converge — most of the position.** Codex and I independently reached the same core read, which should give the synthesizer confidence: integration-only, not re-extraction; the cross-references already exist as deliberate forward stubs (Codex independently cites the same `7r-journey-canon.md` `## Cross-reference stubs` plus the `r0-intel-method/INDEX.md` forward references); substrate §7 is the single canonical owner of the prescription×channel table and the other docs cross-link rather than duplicate it; and vocabulary should be normalized with a light touch (a canonical-term table) rather than a mechanical find-replace that risks source fidelity. On all of that, there is no fork to resolve.

**The one real fork — index placement: `7r-methodology/INDEX.md` folder (Codex) vs a top-level `7r-methodology.md` spine (mine).** Codex's recommendation does not survive the host-codebase scan it invokes. Codex proposes a new `_shared/libraries/7r-methodology/` folder whose sole inhabitant is an `INDEX.md` that points "to the already-landed bundle files without moving them" — and justifies it as honoring "the framework `INDEX.md` convention." But the live convention is the opposite of that shape: every existing `INDEX.md` is a *folder-local* index of its own folder's component docs. `persuasion-doctrine/INDEX.md` indexes only `resonance-model.md`, `relatability-model.md`, and `three-brain-blueprint.md` — all inside `persuasion-doctrine/`, with no sibling-pointing links (`.claude/skills/_shared/libraries/persuasion-doctrine/INDEX.md`). An `INDEX.md` whose contents all live *outside* its folder (at the libraries root and in sibling folders, reached by `../` relative links) is not an instance of that convention — it is a third, novel shape: a hollow index-only folder. So Codex's plan cannot be both "honor the `INDEX.md` convention" and "don't move the files"; the convention it cites requires the files to live in the folder. The honest by-the-letter version of Codex's path is the heavy one I already priced out (move six+ bundles into `7r-methodology/`, breaking every `.claude/docs/reference-index.md` path and existing cross-link).

Codex's strongest counter is that a root-level file "would be the only root-level pack index and would make future library discovery less consistent." The libraries root refutes that: top-level single-file library docs are an established convention here, not a one-off — `conversion-copy.md`, `html-artifact-fidelity.md`, `seo-conversion-manual.md`, `usability-readability.md`, and crucially four of the six 7R surfaces themselves (`7r-journey-canon.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`) already live exactly there (`.claude/skills/_shared/libraries/`). A `7r-methodology.md` spine sitting beside the very docs it indexes is more consistent with how 7R content already lives than a near-empty folder reaching outward through `../` links. I hold my recommendation.

**Where Codex sharpens my position — concede three points.** (1) The machinery-exclusion audit must distinguish *provenance notes* (docs that name stripped machinery so the engine-free boundary is auditable — allowed) from *executable wiring instructions* (forbidden). My Workstream E framed the audit as binary "zero machinery or findings"; Codex's split is the correct, more precise test and I adopt it (`.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/r1-r7-execution-method.md`). (2) Codex names a concrete spot to review under that finer test — the `r0-intel-method/INDEX.md` "produced-intel destination" paragraph that cites `.spec/shared/business/` and a hook path — which is exactly the kind of line that a naive scan would false-positive on or that could over-teach target wiring; it belongs on the checklist as a named review item (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`). (3) Codex surfaces that `r1-r7-execution-method.md` records its single-file shape as a working assumption for *this* pass to judge; that is a real in-scope decision I did not name — and it strengthens, not weakens, the spine-doc path: the spine doc is the natural place to *record* "execution-method stays single-file, decision closed at coherence" without mandating any folder move.

**One gap in Codex's position.** Codex never addresses `.claude/docs/reference-index.md`, the repo's configured grounding index, which already catalogs all six bundles. Whichever index shape wins, the new pack surface must be registered there or the grounding index goes stale — a row Codex's plan omits (`.claude/docs/reference-index.md`).

### Second round — response to Codex's rebuttal addendum (operator-requested deeper debate)

The debate has converged; this round records that and resolves the one point still open.

**The index fork is closed in agreement.** Codex's rebuttal accepts the top-level spine doc (`.claude/skills/_shared/libraries/7r-methodology.md`), keeping every landed bundle path stable, and registering the spine in `.claude/docs/reference-index.md` (`.claude/skills/_shared/libraries/`; `.claude/docs/reference-index.md`). Codex also fairly corrects my overstatement: I wrote that an `INDEX.md` "literally cannot index files that live in a folder it is not the parent of" — relative `../` links *can* reach siblings, so the literal-impossibility framing was too strong. My argument never needed it: the real basis is host-codebase fit (a hollow index-only folder reaching outward is a stranger shape than a spine doc beside the four bundle files already at root), and on that basis we now agree. I withdraw the "cannot" wording and keep the fit argument.

**Verify-then-promote and the prescription×channel seam are settled.** Codex adopts the cross-reference ledger (source doc, target doc, target anchor, resolved/diverged status) and now rates the substrate §7 vs `report-structure.md` projection seam as the high-severity item it is, requiring the substrate table marked canonical and the report table cross-linked back (`.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`; `.claude/skills/_shared/libraries/report-structure.md`). No daylight remains here.

**Term-ledger placement — Codex is right; I concede.** My position parked the full normalized-term ledger inside `## Doc/Code Tensions`. Codex narrows that: `## Doc/Code Tensions` should hold genuine doc-versus-live-surface divergences, not a changelog of every harmless spelling alignment. The skill's own contract backs Codex — `## Doc/Code Tensions` is defined as "list every place where a doc claims a contract the live surface does not honor (or vice versa)," i.e. a divergence record, not a normalization log. So the correct split is: the **canonical-term table lives in the spine doc** (`7r-methodology.md`) as durable methodology; **only true cross-doc term divergences** (where two bundles used different labels for one concept) are recorded in `## Doc/Code Tensions` with their resolution; and bundle diffs stay terminology-only. I adopt Codex's placement.

**Provenance vs leakage needs no further round** — I conceded it in my first rebuttal and Codex reaffirms it; the machinery audit fails only executable wiring/engine instructions, not boundary/provenance notes, with the `r0-intel-method/INDEX.md` `.spec/shared/business/` + hook line as the one named human-review spot (`.claude/skills/_shared/libraries/r0-intel-method/INDEX.md`).

**Net:** no open fork remains for the user to decide. Both consultants now recommend the same plan — top-level spine + reference-index row, verify-then-promote with a cross-reference ledger, substrate §7 as canonical prescription owner with the report table cross-linking, terminology-only vocabulary edits with the canonical table in the spine and divergences-only in `## Doc/Code Tensions`, and a provenance-aware exclusion audit. Synthesis can finalize the plan without escalation.

## Addendum Log

- Initial independent Claude planning position. Grounded against the landed `_shared/libraries/` bundles, `.claude/docs/reference-index.md` (which already catalogs all six), and the seed out-of-scope list. Surfaced three grounding-driven corrections to the brief: (1) cross-references are pre-stubbed (verify-then-promote, not author from scratch); (2) the `INDEX.md` convention does not fit six top-level-scattered bundles — author a top-level spine doc instead; (3) the prescription×channel table is duplicated across substrate §7 and `report-structure.md` §5 and needs an explicit single-owner resolution.
- Claude rebuttal addendum. Read Codex's independent position (not its rebuttal). Confirmed broad convergence; held the index-placement fork (top-level spine doc) after grounding the `INDEX.md` convention against `persuasion-doctrine/INDEX.md` (folder-local, no sibling links) and the libraries-root layout (four of six 7R surfaces already top-level files); conceded Codex's provenance-vs-leakage audit refinement, the `r0-intel-method/INDEX.md` destination review spot, and the execution-method single-file decision; flagged Codex's omission of the `reference-index.md` registration row.
- Claude rebuttal-of-rebuttal (operator-requested deeper debate). Read Codex's rebuttal addendum. Recorded full convergence on the index fork (withdrew the overstated "an `INDEX.md` cannot point outside its folder" wording; kept the host-codebase-fit argument), the verify-then-promote ledger, and the prescription×channel severity; conceded Codex's term-ledger narrowing (canonical table in the spine doc, only true divergences in `## Doc/Code Tensions`, per the skill's definition of that section). No open fork remains for synthesis.

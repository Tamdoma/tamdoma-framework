# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `02-knowledge-integration`
Issue root: `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/`

## User Intent Snapshot

Cohere the six extracted bundles into one portable methodology pack and finalize them as committed `_shared/libraries` canon.

- **Requested change:** Build a master index/spine over the six bundles, resolve every cross-reference, normalize vocabulary, run the machinery-exclusion audit, standardize every concept doc to Google's OKF (Open Knowledge Format) frontmatter shape, and confirm the bundles read as one coherent methodology landed in `.claude/skills/_shared/libraries/`.
- **Outcome sought:** One indexed methodology pack whose cross-references resolve (relatability→resonance, substrate→7R feed, macro 7R ↔ micro page self-similarity), whose vocabulary is consistent, whose every concept doc carries an OKF frontmatter card with a pack-wide-consistent `type`, and which contains zero excluded machinery.
- **Why this matters now:** The six extraction leaves run in parallel and write disjoint files; without a sequential coherence pass they risk dangling cross-references, inconsistent terms, leaked machinery, and a half-OKF library (only `persuasion-doctrine/` carries frontmatter) before the machinery-build phase consumes them.
- **Constraints and exclusions:** Integration only — does not re-extract source knowledge and does not introduce engine wiring. OKF *knowledge* frontmatter is a permitted block (it is not skill/injection frontmatter).
- **Decision trigger:** Complete when all cross-references resolve, terminology is consistent across bundles, every concept doc is OKF-conformant, the exclusion audit finds no machinery, and a master index exists.

## Observed Symptom

Independently extracted bundles risk dangling cross-references, inconsistent terms, and leaked machinery. Each leaf authored its own doc against its own sources; nothing yet guarantees the set coheres as one methodology.

## Expected Behavior

One indexed methodology pack under `.claude/skills/_shared/libraries/` whose cross-references resolve, whose vocabulary is consistent across the six bundles, whose concept docs carry OKF frontmatter with a pack-wide-consistent `type`, and which contains zero excluded machinery — readable as one methodology, ready for the machinery-build phase to consume.

## Scope Of The Leaf

Coherence + finalization of the landed libraries (this phase has a dependency barrier: runs only after all 01 extraction leaves complete).

Named-surface inventory:
- **Master index/spine** over the six bundles — a new `.claude/skills/_shared/libraries/7r-methodology.md` top-level spine that names every doc and its role.
- **Cross-reference resolution** in place: relatability→resonance gate (01p), substrate→7R feed (02p §1 7R-feed columns into the journey), the §7 prescription×channel table cross-link (02p ↔ 03p), and the macro 7R ↔ micro six-part-page self-similarity (03p ↔ 01p).
- **Vocabulary consistency** — normalize shared terms across the six docs (e.g. brain-layer names, valence taxonomy labels, R-stage names, OCEAN trait names).
- **OKF frontmatter standardization** — give every concept doc that lacks one an OKF (Open Knowledge Format) YAML frontmatter card (`type` + recommended `title`/`description`/`tags`/`timestamp`; omit `resource`), matching the shape `persuasion-doctrine/` already ships, and settle the pack-wide `type` vocabulary that 01p explicitly deferred to 07s. Hybrid: concept docs go OKF; `INDEX.md` files and the top-level spine stay host-style (the 01p operator-locked choice).
- **Machinery-exclusion audit** — walk every landed doc against the seed's out-of-scope list; confirm no orchestrator/handoff/hook logic, no intel TS runtime, no skill frontmatter/wiring, no blueprint bindings, no brand visual shell, no meta authoring knowledge leaked in.

## Non-Goals

- Re-extracting any source knowledge (the six leaves own that).
- Introducing engine wiring of any kind.
- Building the workspace/blueprint/skills (phase 03) or the reference audit (phase 04).

## Deliverables

- A master index/spine doc under `.claude/skills/_shared/libraries/`.
- Edited bundle docs with all cross-references resolved and vocabulary normalized.
- Every concept doc carrying an OKF frontmatter card with a pack-wide-consistent `type`; `INDEX.md` files and the spine kept host-style.
- A short machinery-exclusion audit record (text) confirming zero leaked machinery against the seed's out-of-scope list.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (the 07s coherence-pack breakdown entry; the acceptance criteria; the full out-of-scope list).
- The six landed extraction bundles (01p–06p outputs) in `_shared/libraries/`.
- The framework's existing `_shared/libraries/` index conventions (e.g. `INDEX.md` files in `humanizer-contract/`, `image-slot-coverage/`).

## Findings

- **The cross-references already exist as deliberate forward stubs, so this is a verify-then-promote pass, not an authoring pass.** `7r-journey-canon.md` carries a `## Cross-reference stubs` section naming the 01p persuasion doctrine and 02p substrate §7 as targets; `r0-intel-method/INDEX.md` explicitly leaves cross-library coherence, the OCEAN seam, and folder-shape generalization to 07s; `r1-r7-execution-method.md` records its single-file shape as a working assumption for this pass to judge. Coherence walks each stub, confirms the named target section/anchor exists, and promotes it from forward reference to resolved link.
- **The `INDEX.md` convention does not fit these six bundles.** The framework's `INDEX.md` files are *folder-local* contents pages for a single multi-file bundle (`persuasion-doctrine/INDEX.md` indexes only its own three docs, no sibling links). The six 7R surfaces are scattered at the libraries root — a mix of three folders and four top-level single files (`7r-journey-canon.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`) — interleaved with unrelated libraries. The host-codebase fit is a top-level spine doc beside the four 7R files already living at root, not a hollow index-only folder reaching outward through `../` links, and not a file move that would break every reference-index path.
- **`.claude/docs/reference-index.md` already catalogs all six bundles** (lines 161–185, confirmed). This is the repo's configured grounding index. Two consequences: file moves are a hard preservation cost (they break those rows), and the new spine doc is a different artifact from the reference index, so it must be registered there as one new row to keep the grounding index complete.
- **The prescription×channel table is duplicated across two live docs** (confirmed): the canonical ontology table at `audience-concept-substrate.md` §7 (line 177, "7R × prescription × channel") and a report-render projection at `report-structure.md` §5 (line 52, "The 7R × channel prescription"). This is the single highest-risk coherence item: without an explicit single-owner declaration the two copies can silently drift.
- The macro↔micro self-similarity (the 7R journey shape mirrors the six-part page blueprint) is an explicit seed acceptance claim and must be stated in the spine, not merely implied.
- **The library is half-OKF, and 07s is the intended place to finish it.** Only `persuasion-doctrine/`'s three concept docs carry OKF frontmatter today (`type: methodology` + `title`/`description`/`tags`/`timestamp`, `resource` omitted, provenance under `# Citations`); the 01p implementation plan set that and wrote "07s may later normalize the pack-wide `type` vocabulary." The other thirteen concept docs (`audience-concept-substrate.md`, `ocean/ocean.md`, `7r-journey-canon.md`, the seven `r0-intel-method/` docs, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`) start straight at a `#` heading with no frontmatter. Standardizing them is a metadata-only change — a top-level single-file doc is a valid OKF concept doc with frontmatter and does **not** need to move into a folder, so this is compatible with the no-file-moves constraint.
- **Index convention is a deliberate hybrid, not strict OKF.** 01p adopted OKF for concept docs but explicitly kept the host-style uppercase `INDEX.md` and rejected lowercase OKF `index.md`. The operator confirmed this hybrid for the whole pack: concept docs go OKF; every `INDEX.md` and the new spine stay host-style.

## Recommended Direction

Run the pass as verify-then-resolve over already-landed `D-merge` canon, with the lowest-net-complexity placement for the one net-new artifact:

1. Author one **top-level spine doc** `.claude/skills/_shared/libraries/7r-methodology.md` (matching the existing top-level-doc convention, not an `INDEX.md`), naming every bundle, its role, reading order, the ownership seams, and stating the macro↔micro self-similarity and substrate→7R feed explicitly. Move no bundle file. Register the spine as one new row in `.claude/docs/reference-index.md`.
2. Build a cross-reference ledger (source doc, target doc, target anchor, resolved/diverged) and walk every existing stub, promoting each to a resolved link.
3. Declare `audience-concept-substrate.md` §7 the single canonical prescription×channel owner; restate `report-structure.md` §5 as an explicit cross-linked report-render projection (or name the ontology-vs-CTA distinction in both docs) and verify the two agree.
4. Normalize vocabulary as **terminology-only** edits; place the canonical-term table in the spine doc; record only true cross-doc term divergences in `## Doc/Code Tensions`.
5. Standardize every bare concept doc to OKF frontmatter (`type` + `title`/`description`/`tags`/`timestamp`, `resource` omitted) matching the `persuasion-doctrine/` shape, settle one pack-wide `type` vocabulary, and keep `INDEX.md` files and the spine host-style. Do not move any file.
6. Run the machinery-exclusion audit against the seed's out-of-scope list, failing only executable wiring/engine instructions — provenance/boundary notes that name stripped machinery are allowed; the scan must continue to ignore OKF frontmatter keys (`type:`/`tags:` etc.).

## Decision Framing

- **Index format:** author a top-level spine doc `7r-methodology.md`, **not** an `INDEX.md`. Both consultants converged on this after grounding the `INDEX.md` convention against `persuasion-doctrine/INDEX.md` (folder-local) and the libraries-root layout. Corrected from the prior "follow `INDEX.md` convention" framing. Settled.
- **Edit-in-place vs new doc:** cross-reference/vocabulary fixes are applied in place to the bundle docs; only the spine doc is net-new, plus one reference-index row. Settled.
- **Cross-reference framing:** verify-then-promote existing stubs, not freehand authoring. Settled.
- **Term-ledger placement:** canonical-term table in the spine doc; only genuine divergences in `## Doc/Code Tensions`. Settled.
- **`r1-r7-execution-method.md` single-file shape:** a verification decision for this pass, not pre-decided. Confirm it still reads cleanly after cross-links and vocabulary normalization; if it does, record "stays single-file" in the spine; if it does not, stop for a planning correction rather than silently splitting or moving files.
- **OKF standardization (operator-approved):** every bare concept doc gains an OKF frontmatter card matching the `persuasion-doctrine/` shape; 07s settles the pack-wide `type` vocabulary that 01p deferred here. Approved. Settled.
- **Index convention under OKF — hybrid (operator-chosen):** concept docs go OKF; every `INDEX.md` and the top-level spine stay host-style (uppercase, prose). This honors the 01p operator-locked choice and is *not* reversed to strict lowercase `index.md`. Settled.
- **Pack-wide `type` vocabulary (proposed; implementation confirms):** `methodology` for `persuasion-doctrine/` (set), the seven `r0-intel-method/` docs, `r1-r7-execution-method.md`, and `report-build-method.md`; `ontology` for `audience-concept-substrate.md`; `reference` for `ocean/ocean.md` and `report-structure.md`; `canon` for `7r-journey-canon.md`. A small controlled set, not free-form per doc.
- Inherited operator-locked decisions: integration only; no re-extraction; no wiring.

## Judge Synthesis

Both consultants reached the same independent read (integration-only; pre-stubbed cross-references; substrate §7 single owner; light-touch vocabulary) and, after the rebuttal round plus the operator-requested deeper round, fully converged on the execution contract. Codex opened on a `7r-methodology/INDEX.md` folder; it conceded to the top-level spine on host-codebase fit grounds. Claude conceded the term-ledger narrowing (canonical table in the spine, divergences-only in `## Doc/Code Tensions`) on the strength of the skill's own definition of that section. The one residual nuance — Codex's — is folded in as a decision-framing item: the execution-method single-file shape is framed as a verification gate, not a pre-decided outcome. No decision fork remains for the operator.

## Detailed Checklist

### Workstream A — Master spine
- [ ] Author `.claude/skills/_shared/libraries/7r-methodology.md` as a top-level spine (not an `INDEX.md`); name every bundle, its role, and reading order.
- [ ] State the macro (7R journey) ↔ micro (six-part page) self-similarity explicitly.
- [ ] State the substrate→7R feed explicitly.
- [ ] Record the ownership seams (01p brain-layer/relatability/resonance; 02p substrate + OCEAN; 03p journey sequence; 04p applies brain/OCEAN in R0; 05p execution + report fan-in laws; 06p report craft).
- [ ] Place the canonical-term table (brain layers, valence labels, R-stage names, OCEAN traits, substrate/report spine) in the spine doc.
- [ ] Add one row for the spine doc to `.claude/docs/reference-index.md`.

### Workstream B — Cross-reference resolution (verify-then-promote)
- [ ] Build a cross-reference ledger (source doc, target doc, target anchor, status).
- [ ] relatability→resonance gate: confirm target section exists in `persuasion-doctrine/`; promote stub.
- [ ] substrate→7R feed: confirm substrate §1 feed columns map into the journey; promote stub.
- [ ] §7 prescription×channel: confirm `7r-journey-canon.md` stub resolves to `audience-concept-substrate.md` §7; promote.
- [ ] macro↔micro self-similarity: confirm journey↔persuasion six-part-page stub resolves both ways.
- [ ] Convert leftover marker-only references (`01p`–`06p`, `07s`) in `7r-journey-canon.md`, `r0-intel-method/INDEX.md`, and the `r0-intel-method/` component docs to real relative links where they should now resolve.
- [ ] 05p/06p report-build seam: confirm synthesis-method (`report-build-method.md`) vs structure/craft (`report-structure.md`) land in disjoint docs with one cross-link. (sweep)
- [ ] 02p/04p OCEAN seam: confirm 04p references 02p's OCEAN formulas (`ocean/ocean.md`) rather than restating them. (sweep)

### Workstream C — Prescription×channel ownership seam (highest risk)
- [ ] Declare `audience-concept-substrate.md` §7 the single canonical prescription×channel owner.
- [ ] Restate `report-structure.md` §5 as a cross-linked report-render projection (or state the explicit ontology-vs-CTA distinction in both docs).
- [ ] Verify the two tables agree (no silent drift).

### Workstream D — Vocabulary normalization (terminology-only)
- [ ] Normalize brain-layer names, valence labels, R-stage names, OCEAN trait names across all six docs.
- [ ] Restrict every edit to terminology; touch no method substance.
- [ ] Record only genuine cross-doc term divergences (and their resolution) in `## Doc/Code Tensions`.
- [ ] Confirm no term means two things across docs.

### Workstream E — OKF frontmatter standardization (hybrid)
- [ ] Confirm `persuasion-doctrine/`'s three docs are already OKF-conformant; use them as the reference shape (no rewrite).
- [ ] Add an OKF frontmatter card (`type` + `title`/`description`/`tags`/`timestamp`; omit `resource`) to each bare concept doc: `audience-concept-substrate.md`, `ocean/ocean.md`, `7r-journey-canon.md`, the seven `r0-intel-method/` docs (`brief-intake.md`, `harvest-to-saturation.md`, `input-distillation.md`, `intel-sources.md`, `keyword-opportunity.md`, `recon.md`, `voc-mining.md`), `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`.
- [ ] Apply the settled pack-wide `type` vocabulary (`methodology`/`ontology`/`reference`/`canon` per Decision Framing); confirm `persuasion-doctrine/`'s existing `type: methodology` fits it.
- [ ] Where a doc opens with an H1 title line, let frontmatter `title` own the title (per the 01p convention) and align provenance to a `# Citations` heading — without rewriting body substance.
- [ ] Keep every `INDEX.md` and the top-level spine host-style (uppercase, no OKF list reformat, no rename to `index.md`).
- [ ] Frontmatter is metadata-only: add the card above the prose; change no method substance.

### Workstream F — Machinery-exclusion audit (provenance-aware)
- [ ] Walk every landed doc against the out-of-scope list in `issues/open/7r-framework.md` (orchestrator/handoff/hook, intel TS runtime, skill frontmatter/wiring, blueprint bindings, brand shell, meta authoring).
- [ ] Fail only executable wiring/engine instructions; allow provenance/boundary notes that name stripped machinery.
- [ ] The machinery scan must ignore OKF knowledge frontmatter keys (`type:`/`tags:` etc.) — they are permitted, not machinery.
- [ ] Human-review the `r0-intel-method/INDEX.md` "produced-intel destination" paragraph (`.spec/shared/business/` + hook path) so the pack does not teach target-engine wiring as methodology.
- [ ] Record the audit result (zero machinery, or findings) as a text note.

### Workstream G — Verification (preservation)
- [ ] All cross-references resolve (no dangling links); ledger fully green.
- [ ] Terminology consistent across bundles; diffs show terminology-only changes (plus the additive OKF frontmatter cards).
- [ ] Every concept doc opens with a parseable YAML block carrying a non-empty `type`; the pack-wide `type` vocabulary is consistent; `INDEX.md` files and the spine remain host-style.
- [ ] No bundle file moved; `reference-index.md` paths still resolve and include the new spine row.
- [ ] `r1-r7-execution-method.md` still reads cleanly single-file (or stop for planning correction).
- [ ] Exclusion audit clean.
- [ ] The pack reads as one methodology.

## Acceptance Criteria

- All cross-references resolve, terminology is consistent across bundles, and the exclusion audit finds no machinery; the pack reads as one methodology.
- The macro (7R journey) ↔ micro (six-part page) self-similarity and the substrate→7R feed are preserved and stated in the spine.
- A top-level master spine doc (`7r-methodology.md`) exists and is registered in `.claude/docs/reference-index.md`; no bundle file was moved.
- The substrate §7 prescription×channel table is marked the single canonical owner and `report-structure.md` §5 cross-links to it.
- Every concept doc is OKF-conformant (parseable frontmatter, non-empty `type`) with a pack-wide-consistent `type` vocabulary; `INDEX.md` files and the spine remain host-style; the machinery audit still passes with frontmatter present.

## Constraints And Exclusions

- Integration only — does not re-extract source knowledge or introduce engine wiring.
- Edit cross-references/vocabulary in place; only the spine doc is net-new (plus one reference-index row).
- No bundle file moves (they would break the configured grounding index). OKF concept docs stay where they are — top-level files do not move into folders.
- Vocabulary edits are terminology-only; method substance of the `D-merge` bundles must not change. OKF frontmatter is additive metadata above the prose, not a content rewrite.
- Index convention is the hybrid: OKF for concept docs only; `INDEX.md` files and the spine stay host-style (no rename to lowercase `index.md`, no OKF list reformat).

## Done Means

The six bundles read as one coherent, indexed methodology pack in `_shared/libraries/`; cross-references resolve, vocabulary is consistent, every concept doc is OKF-conformant, and the exclusion audit is clean — ready for the machinery-build phase.

## Grounding Anchors

- `.claude/skills/_shared/libraries/` (the landed 01p–06p bundles + target index conventions)
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (target index convention reference)
- `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`, `three-brain-blueprint.md`, `INDEX.md` (the reference OKF concept-doc shape + the host-style index hybrid)
- `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/implementation/plan.md` (the 01p OKF decisions: frontmatter fields, `resource` omitted, host-style `INDEX.md` kept, pack-wide `type` deferred to 07s)
- `issues/open/7r-framework.md` (out-of-scope list for the exclusion audit)
- External reference (not a codebase surface): Google OKF v0.1 spec — `github.com/GoogleCloudPlatform/knowledge-catalog/okf` (`SPEC.md`: required `type`; recommended `title`/`description`/`resource`/`tags`/`timestamp`; reserved `index.md`/`log.md`).
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Index convention (corrected at synthesis):** the framework's `INDEX.md` files are folder-local contents pages (`persuasion-doctrine/INDEX.md` indexes only its own three docs). The six 7R bundles are scattered at the libraries root, so the master surface is a top-level spine doc (`7r-methodology.md`), not an `INDEX.md`. The brief's earlier "follow `INDEX.md` convention. Settled." decision was mis-grounded and is reversed. Resolved.
- **Prescription×channel duplication (confirmed live):** two tables exist — `audience-concept-substrate.md` §7 (line 177) and `report-structure.md` §5 (line 52). §7 is declared the single canonical owner; §5 cross-links to it as a report-render projection. Resolved at synthesis; verification deferred to implementation.
- **Reference-index catalog (confirmed live):** `.claude/docs/reference-index.md` lines 161–185 already register all six bundles. File moves break those rows, so the spine is added in place as one new row. Resolved.
- **OKF coverage gap (confirmed live):** only `persuasion-doctrine/`'s three docs carry OKF frontmatter (confirmed against `resonance-model.md`, `three-brain-blueprint.md`); the other thirteen concept docs open at a bare `#` heading. The 01p implementation plan explicitly deferred pack-wide `type` normalization to 07s, so this gap is in-scope here by design. Resolved (operator-approved to standardize).
- **OKF index convention (resolved against 01p precedent):** strict OKF reserves a lowercase `index.md`, but 01p deliberately kept the host-style uppercase `INDEX.md` and the operator confirmed the hybrid pack-wide. The divergence from strict OKF is intentional, not a defect. Resolved.
- None other observed during the planning grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series; this leaf is the seed's coherence-pack leaf, now also finalizing the libraries' committed `_shared/libraries` landing.
- The planning-time 5-agent leftover sweep surfaced two cross-leaf seams for this coherence pass to de-dupe: the 05p/06p report-build boundary (synthesis method vs structure/craft) and the 02p/04p OCEAN boundary (ontology+formulas vs distillation-method scoring rules). Both carried into Workstream B.
- Planning synthesis. Merged both consultant positions plus the operator-requested deeper debate round. Reversed the `INDEX.md`-convention decision to a top-level spine doc (`7r-methodology.md`) on host-codebase fit; adopted verify-then-promote with a cross-reference ledger; elevated the prescription×channel seam to its own highest-risk workstream after confirming both tables live (substrate §7 line 177, report-structure §5 line 52); placed the canonical-term table in the spine with divergences-only in `## Doc/Code Tensions`; made the machinery audit provenance-aware; framed the `r1-r7-execution-method.md` single-file shape as a verification gate. No open fork remains for the operator.
- Operator-approved scope addition: OKF standardization. Confirmed only `persuasion-doctrine/` is OKF today and that 01p deferred pack-wide `type` normalization to 07s. Added Workstream E (OKF frontmatter on the thirteen bare concept docs, settled `type` vocabulary, hybrid index kept host-style per the 01p operator choice) and renumbered the machinery audit (F) and verification (G). Operator chose the hybrid index convention (OKF concept docs; host-style `INDEX.md` + spine), not strict lowercase `index.md`. No file moves; frontmatter is additive metadata.
- Codex OKF consistency check: verified the addition against Google OKF v0.1 and the 01p hybrid precedent, corrected one stale `7r-methodology-index.md` reference to `7r-methodology.md`, and propagated OKF conformance into Expected Behavior and Done Means.

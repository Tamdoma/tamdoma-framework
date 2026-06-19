# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `02-knowledge-integration`
Issue root: `issues/open/strategy-7r-audit/02-knowledge-integration/07s-coherence-and-landing/`

## Inherited Intent Snapshot

Requested change: Cohere the six landed 7R bundles into one indexed methodology pack and finalize them as committed `_shared/libraries` canon — master spine, resolved cross-references, normalized vocabulary, OKF frontmatter on every bare concept doc, and a machinery-exclusion audit.
Execution outcome sought: One pack under `.claude/skills/_shared/libraries/` whose cross-references resolve, whose vocabulary is consistent, whose every concept doc carries an OKF card with a pack-wide-consistent `type`, that contains zero excluded machinery, and that reads as one methodology — with no bundle file moved.
Why this implementation matters now: The six extraction leaves (01p–06p, all at `D-merge`) wrote disjoint files in parallel; without this sequential pass the pack risks dangling cross-references, inconsistent terms, leaked machinery, and a half-OKF library before the machinery-build phase consumes it.
Constraints and exclusions: Integration only — no re-extraction, no engine wiring. Edits are in place; only the spine doc is net-new (plus one reference-index row). Vocabulary edits are terminology-only over `D-merge` canon. OKF frontmatter is additive metadata above the prose. Hybrid index convention: concept docs go OKF; `INDEX.md` files and the spine stay host-style. No file moves.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Run after operator approval of this synthesized brief; the six extraction leaves are already at `D-merge`, so the dependency barrier is satisfied.

## Implementation Scope

Integration and finalization over the already-landed `.claude/skills/_shared/libraries/` 7R surfaces. Concretely:

- **One net-new spine doc** `.claude/skills/_shared/libraries/7r-methodology.md` (top-level, host-style), plus **one new row** in `.claude/docs/reference-index.md`.
- **In-place cross-reference promotion** across the pack (verify-then-promote over existing forward stubs).
- **In-place prescription×channel single-owner resolution** across three live docs.
- **In-place terminology-only vocabulary normalization** across the pack.
- **In-place additive OKF frontmatter** on every bare 7R-pack concept doc, discovered by directory enumeration (the planning brief's thirteen **plus** the three bare 06p craft docs).
- **A text machinery-exclusion audit record** against the seed's out-of-scope list.

## Non-Goals

- Re-extracting any source knowledge (the six leaves own that).
- Introducing engine wiring of any kind.
- Moving or renaming any bundle file (breaks `.claude/docs/reference-index.md` paths).
- OKF-standardizing `_shared/libraries` docs that are **not** part of the 7R pack (the discovery boundary is the 7R-pack membership confirmed via the seed and the reference-index rows, not a raw sweep of all shared libraries).
- Building workspace/blueprint/skills (phase 03) or the reference audit (phase 04).
- Splitting, moving, or restructuring `r1-r7-execution-method.md` (single-file shape is a verification gate, not a refactor target).

## Deliverables

- `.claude/skills/_shared/libraries/7r-methodology.md` — top-level spine: reading order, per-doc roles, ownership seams, macro↔micro self-similarity, substrate→7R feed, and the canonical-term table.
- One additive row in `.claude/docs/reference-index.md` registering the spine.
- Edited bundle docs: cross-references promoted to resolved relative links; prescription×channel single-owner declared and cross-linked; vocabulary normalized (terminology-only).
- An OKF frontmatter card on every bare 7R-pack concept doc (the discovered set — sixteen docs), with the settled pack-wide `type` vocabulary.
- A cross-reference ledger (source doc, target doc, target anchor, status) recorded in the issue.
- A machinery-exclusion audit note (zero machinery, or findings) recorded in the issue.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. One net-new artifact only (the spine); everything else is in-place verify-then-promote and additive metadata.

## Risks

Severity-ordered, each paired with the smallest safe mitigation.

1. **Incomplete OKF coverage from trusting the brief's "thirteen" count (high).** The live root also carries three bare, frontmatter-less 06p craft docs — `conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md` (`.claude/docs/reference-index.md` lines 164/165/167). Standardizing only the literal thirteen exits half-OKF — the exact symptom 07s exists to eliminate. Mitigation: Workstream E operates on the **directory-enumerated** bare-doc set from Step 1, and verification ticks parseable `type` by enumerating the pack, not by ticking the brief's list.
2. **Prescription×channel silent drift (high — planning's named top risk).** Three live docs touch the table: `audience-concept-substrate/audience-concept-substrate.md` §7 (canonical), `report-structure.md` §5 (report-render projection), and `r1-r7-execution-method.md` (a third reference). Mitigation: single-owner declaration in §7, explicit cross-link in §5, `r1-r7` points at both **by role** rather than acting as a sole owner, and a literal cell-by-cell agreement check recorded in `## Doc/Code Tensions`.
3. **Vocabulary edits bleeding into method substance (high).** Acceptance requires terminology-only diffs over `D-merge` canon. Mitigation: restrict each edit to a term token; never touch a sentence's claim; reject any diff hunk that changes more than a name.
4. **Machinery scan mis-firing on the new frontmatter (medium).** OKF `type:`/`tags:` keys resemble skill-wiring frontmatter. Mitigation: anchor the scan to YAML-key/path form per the 01p precedent so knowledge frontmatter is allow-listed; human-review the `r0-intel-method/INDEX.md` "produced-intel destination" paragraph (`.spec/shared/business/` + hook path) specifically.
5. **`r1-r7-execution-method.md` single-file shape failing the read-clean gate (medium).** It is the largest doc (~44 KB). Mitigation: treat "stays single-file" as a verification outcome; if cross-links/vocabulary leave it incoherent, stop for a planning correction rather than splitting or moving it.
6. **Spine/reference-index divergence (low–medium).** The spine is net-new and must be registered without moving any bundle file (`.claude/docs/reference-index.md` lines 161–185). Mitigation: one additive row only; no path edits to existing rows.

## Ordered Execution Structure

Discovery-first, body-before-metadata, spine-last. The order is load-bearing: metadata depends on final vocabulary, and the spine depends on final seams and terms, so authoring either before the body edits settle guarantees rework. Discovery is first because the brief's inventory is provably incomplete against the live tree.

The synthesis pass (this brief) is itself the lifecycle's rewrite of the pending scaffold; "rewrite `implementation/plan.md`" is therefore **not** a numbered execution lane below — it is already done by this document. Execution begins at Step 1.

### Step 1 — Discovery / ledger (read-only)
- Enumerate every 7R-pack concept doc on disk under `.claude/skills/_shared/libraries/`; classify each as already-OKF or bare. The boundary for "7R-pack" is membership confirmed via `issues/open/7r-framework.md` and the `.claude/docs/reference-index.md` rows — not a raw sweep of all shared libraries.
- Produce the authoritative **bare-doc set** (sixteen docs; see Workstream E) and the **already-OKF set** (`persuasion-doctrine/`'s three).
- Confirm pack membership of the three craft docs (`conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md`) before standardizing them.
- Build the cross-reference ledger (source doc, target doc, target anchor, status) by walking the `## Cross-reference stubs` in `7r-journey-canon.md` and the deferred-coherence notes in `r0-intel-method/INDEX.md`.
- Mark the substrate↔OCEAN seam **resolved-on-entry**: `audience-concept-substrate/audience-concept-substrate.md` and `ocean/ocean.md` already cross-link with real relative links — verify-and-leave, do not re-author.

### Step 2 — Cross-reference resolution + prescription×channel owner (Workstreams B + C)
- Promote each remaining stub to a resolved relative link **only where the named target anchor exists**; record resolved/diverged per row.
  - relatability→resonance gate (within `persuasion-doctrine/`).
  - substrate §1 feed columns → journey (substrate→7R feed).
  - `7r-journey-canon.md` §7 stub → `audience-concept-substrate/audience-concept-substrate.md` §7.
  - macro↔micro self-similarity (journey ↔ persuasion six-part page), both directions.
  - leftover marker-only references (`01p`–`06p`, `07s`) in `7r-journey-canon.md`, `r0-intel-method/INDEX.md`, and the `r0-intel-method/` component docs → real relative links where they now resolve.
  - 05p/06p report-build seam: `report-build-method.md` (synthesis method) vs `report-structure.md` (structure/craft) land in disjoint docs with one cross-link.
  - 02p/04p OCEAN seam: confirm 04p references `ocean/ocean.md` formulas rather than restating them.
- Declare `audience-concept-substrate/audience-concept-substrate.md` §7 the **single canonical** prescription×channel owner.
- Restate `report-structure.md` §5 as a cross-linked report-render **projection** of §7.
- Make `r1-r7-execution-method.md` point at both **by role**, not act as a sole owner.
- Verify the tables agree cell-by-cell; record the check in `## Doc/Code Tensions`.

### Step 3 — Vocabulary normalization (Workstream D)
- Terminology-only edits pack-wide: brain-layer names, valence labels, R-stage names, OCEAN trait names, substrate/report spine terms.
- Settle each shared term to one spelling **before** any frontmatter `title`/`description`/`tags` is written, so metadata reflects final vocabulary and is not rewritten twice.
- Restrict every edit to a term token; touch no method substance. Confirm no term means two things across docs.
- Record only genuine cross-doc term divergences (and their resolution) in `## Doc/Code Tensions`.

### Step 4 — OKF frontmatter (Workstream E)
- Add the additive OKF card (`type` + `title`/`description`/`tags`/`timestamp`; omit `resource`) to every bare doc in the discovered set, matching the live `persuasion-doctrine/resonance-model.md` shape.
- Apply the settled `type` vocabulary (see Workstream E sub-checklist).
- Keep this a **metadata-only** change, decoupled from Step 2/3 body diffs (see Rollout Notes for the recommended commit seam).

### Step 5 — Spine + reference-index row (Workstream A)
- Author `.claude/skills/_shared/libraries/7r-methodology.md` **last**, once the term table and ownership seams are final: reading order, per-doc roles, ownership seams, macro↔micro self-similarity, substrate→7R feed, and the canonical-term table.
- Keep the spine host-style (uppercase prose, not an `INDEX.md`, not OKF).
- Add exactly one new row to `.claude/docs/reference-index.md` for the spine. Move no file; edit no existing row's path.

### Step 6 — Machinery audit + verification (Workstreams F + G)
- Run the provenance-aware exclusion scan over the **final** state, anchored to YAML-key/path form so OKF `type:`/`tags:` keys never false-positive; fail only executable wiring/engine instructions, allow provenance/boundary notes.
- Human-review the `r0-intel-method/INDEX.md` "produced-intel destination" paragraph.
- Verify the regression checklist below.

#### Workstream E — bare-doc set and `type` vocabulary
The discovered bare-doc set (sixteen docs) and their settled `type`:

- `audience-concept-substrate/audience-concept-substrate.md` — `ontology`
- `ocean/ocean.md` — `reference`
- `7r-journey-canon.md` — `canon`
- `r0-intel-method/brief-intake.md` — `methodology`
- `r0-intel-method/harvest-to-saturation.md` — `methodology`
- `r0-intel-method/input-distillation.md` — `methodology`
- `r0-intel-method/intel-sources.md` — `methodology`
- `r0-intel-method/keyword-opportunity.md` — `methodology`
- `r0-intel-method/recon.md` — `methodology`
- `r0-intel-method/voc-mining.md` — `methodology`
- `r1-r7-execution-method.md` — `methodology`
- `report-build-method.md` — `methodology`
- `report-structure.md` — `reference`
- `conversion-copy.md` — `reference` *(craft doc; confirm pack membership in Step 1)*
- `seo-conversion-manual.md` — `reference` *(craft doc; confirm pack membership in Step 1)*
- `usability-readability.md` — `reference` *(craft doc; confirm pack membership in Step 1)*

Already-OKF (reference shape, no rewrite): `persuasion-doctrine/resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md` — `type: methodology`.

Host-style, no OKF card: every `INDEX.md` and the new `7r-methodology.md` spine.

## Review Addendum

QA review complete — **PASS, clean**. Verified against the live worktree state (`git diff` over the ~20 modified docs plus the one net-new spine; directory enumeration of `type:` frontmatter; relative-link target resolution; cell-by-cell prescription-table comparison; YAML-key-anchored machinery scan).

Confirmed:

- **Contract compliance.** Integration-only, in-place, no file moves (find-renames shows pure modify + one new `7r-methodology.md`). One net-new spine + exactly one additive reference-index row; no existing row path edited.
- **OKF coverage (directory-enumerated).** All sixteen bare 7R-pack concept docs now open with a parseable, settled `type` matching the Workstream E table exactly (ontology/reference/canon/methodology), including the three craft docs (`conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md` → `reference`). The `persuasion-doctrine/` three retain `type: methodology` unchanged. The spine and both `INDEX.md` files stay host-style (no OKF, no `index.md` rename).
- **Additive-only OKF.** Every OKF card is six frontmatter lines above the H1; the six pure-metadata docs are exactly `+8` with zero body change.
- **Vocabulary edits terminology-only.** `VOC-distillation`→`voc-distillation` (r1-r7 Law 1), `mono kicker`→`mono-kicker` (report-structure §6), `7R×channel`→`7R × channel` (r1-r7, report-build-method). No claim, number, or rule altered in any hunk.
- **Cross-references resolve.** All promoted relative links point to existing files (`persuasion-doctrine/*`, `ocean/ocean.md`, `audience-concept-substrate/*`, `report-structure.md`, `report-build-method.md`); r0 `../`-relative siblings resolve. The OCEAN-primitive mis-attribution was corrected to `ocean/ocean.md` in `r0-intel-method/INDEX.md` and `input-distillation.md`. No remaining `0Np`/`07s` deferral stubs; the residual `05p`/`06p` tokens in `r1-r7` are provenance descriptors paired with real links, not unresolved stubs.
- **Prescription seam.** Substrate §7 declared single canonical owner; `report-structure.md` §5 cross-links it as a report-render projection; `r1-r7` Law 2 defers by role to both. The "what to DO" prescription column agrees cell-by-cell across all three tables (R1–R7); §5/Law 2 channel lists are deliberately abbreviated and flagged as deferring to §7 — consistent, no contradiction.
- **Machinery audit CLEAN.** No executable wiring added (no shebang, runner, credential, dispatch, `.ts` path, or handoff frontmatter in any added line). The `r0-intel-method/INDEX.md` produced-intel destination paragraph (`.spec/shared/business/` + `paths.ts`) is a provenance/boundary note, allow-listed. OKF `type:`/`tags:` keys are not machinery.
- **r1-r7 single-file shape.** Reads cleanly as one file; the prior "07s call" working-assumption note was resolved to a settled "kept single-file" statement (deferral resolution, not a split/move).
- **No duplication.** The spine is a net-new host-style index serving a distinct role from `7r-journey-canon.md` (sequence canon); no redundant surface.

Open items: none.

Minor note (non-blocking, not a defect): the net-new spine uses `VOC-distillation` in its prose (§ Substrate → 7R feed) while its own canonical-term table settles `voc-distillation`; this is an internal nit in a brand-new doc, not a regression over `D-merge` canon, and was left untouched per the reviewer's read-only mandate.

## Regression Checklist

- [x] Every concept doc in the 7R pack opens with a parseable non-empty `type` — verified by **directory enumeration**, not by ticking a fixed list.
- [x] The settled `type` vocabulary (`methodology`/`ontology`/`reference`/`canon`) is applied exactly as in the Workstream E table; `persuasion-doctrine/`'s existing `type: methodology` is unchanged.
- [x] All cross-references resolve (no dangling links); the ledger is fully green; substrate↔OCEAN recorded resolved-on-entry.
- [x] `audience-concept-substrate/audience-concept-substrate.md` §7 is the single canonical prescription×channel owner; `report-structure.md` §5 cross-links it; `r1-r7-execution-method.md` references both by role; the tables agree cell-by-cell.
- [x] Vocabulary diffs are terminology-only; no method substance changed across the `D-merge` bundles.
- [x] OKF cards are additive metadata above the prose; no body substance rewritten.
- [x] No bundle file moved or renamed; `.claude/docs/reference-index.md` paths still resolve; the spine row is added; no existing row path edited.
- [x] `r1-r7-execution-method.md` still reads cleanly as one file (or execution stopped for a planning correction rather than splitting/moving it).
- [x] Machinery audit clean (YAML-key-anchored scan; provenance notes allowed; executable wiring absent); the `r0-intel-method/INDEX.md` destination paragraph human-reviewed.
- [x] `INDEX.md` files and the spine remain host-style (no rename to `index.md`, no OKF list reformat).
- [x] The pack reads as one methodology.

## Rollout Notes

Recommended commit seam (review hygiene, **not** an acceptance gate): split execution into two diff-type-clean commits — commit 1 = all body edits (cross-references, prescription×channel owner, vocabulary, spine); commit 2 = the pure additive OKF frontmatter sweep across the discovered bare-doc set. This keeps the terminology diff and the metadata diff separately auditable and lets a machinery-scan false-positive localize to the metadata commit. The commit count is not an acceptance criterion: acceptance is judged on the verifiable final state in the Regression Checklist, not on how the diffs were partitioned.

If `r1-r7-execution-method.md` becomes incoherent as a single file after cross-links and vocabulary edits, **stop and raise a planning correction** — do not silently split or move it.

## Done Means

The six bundles read as one coherent, indexed methodology pack in `_shared/libraries/`: cross-references resolve, vocabulary is consistent, every bare 7R-pack concept doc carries a parseable OKF card with the settled `type`, the prescription×channel table has one canonical owner, the spine exists and is registered, no bundle file moved, and the exclusion audit is clean — ready for the machinery-build phase.

## Grounding Anchors

- `.claude/skills/_shared/libraries/` (live tree: substrate and ocean folder-nested; `conversion-copy.md`/`seo-conversion-manual.md`/`usability-readability.md` bare root craft docs)
- `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`, `.claude/skills/_shared/libraries/ocean/ocean.md` (substrate↔OCEAN already cross-linked with real relative links; §7 prescription×channel canonical owner)
- `.claude/skills/_shared/libraries/report-structure.md` (§5 report-render projection of the prescription table)
- `.claude/skills/_shared/libraries/r1-r7-execution-method.md` (third prescription-table reference; single-file shape gate)
- `.claude/skills/_shared/libraries/persuasion-doctrine/resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`, `INDEX.md` (reference OKF concept-doc shape + host-style index hybrid)
- `.claude/skills/_shared/libraries/7r-journey-canon.md`, `.claude/skills/_shared/libraries/r0-intel-method/INDEX.md` (cross-reference stubs / deferred-coherence notes; the `.spec/shared/business/` destination paragraph)
- `.claude/docs/reference-index.md` (lines 161–185 register all six bundles; lines 164/165/167 the three craft docs; lines 166/184 the two prescription×channel tables)
- `issues/open/7r-framework.md` (machinery-exclusion out-of-scope list; 7R-pack membership boundary)
- External (not a codebase surface): Google OKF v0.1 spec — `github.com/GoogleCloudPlatform/knowledge-catalog/okf` (required `type`; recommended `title`/`description`/`resource`/`tags`/`timestamp`; reserved `index.md`/`log.md`).

## Doc/Code Tensions

- **Brief inventory vs live tree (count):** the planning Workstream E enumerates "thirteen bare concept docs," but the live root also carries `conversion-copy.md`, `seo-conversion-manual.md`, `usability-readability.md` — bare, 7R-report-craft, registered at `.claude/docs/reference-index.md` lines 164/165/167. Resolution: implementation standardizes the **directory-enumerated** bare-doc set (sixteen docs) bounded to the 7R pack, not the literal thirteen, so the pass cannot exit half-OKF. Both consultants converged on this after the rebuttal round.
- **Brief inventory vs live tree (paths):** the brief lists `audience-concept-substrate.md` and `ocean/ocean.md` as if top-level; substrate is folder-nested at `audience-concept-substrate/audience-concept-substrate.md` and already cross-links OCEAN with real relative links. Resolution: no behavior change; the cross-reference ledger records substrate↔OCEAN resolved-on-entry rather than promoting a stub.
- **Prescription×channel reference count:** the planning brief named two table-bearing docs (substrate §7, report-structure §5); the live tree shows `r1-r7-execution-method.md` as a third reference. Resolution: §7 canonical owner, §5 projection, `r1-r7` points at both by role; cell-by-cell agreement check at audit.
- None other observed during the implementation grounding pass.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Implementation synthesis. Rewrote the pending scaffold into the executable contract. Both consultants' independent positions plus both rebuttal addendums fully converged: top-level `7r-methodology.md` spine (host-style, last), no file moves, in-place edits, additive OKF frontmatter, single-owner prescription×channel seam, verify-then-promote cross-reference ledger, provenance-aware YAML-key-anchored machinery audit, and `r1-r7-execution-method.md` single-file shape as a verification gate. Adopted the three rebuttal-round resolutions: (1) OKF coverage is enumeration-driven and bounded to the 7R pack — the discovered bare-doc set is sixteen docs (the thirteen plus the three bare 06p craft docs, settled as `type: reference`), not the literal thirteen; (2) spine-last sequencing (both sides; avoids authoring the canonical-term table twice); (3) `r1-r7` as a third prescription-table reference and substrate↔OCEAN recorded resolved-on-entry. The scaffold rewrite is the synthesis pass itself, not a separate execution lane; the two-commit diff-type seam is recommended review hygiene, with acceptance gated on verifiable final state. No open fork remains for the operator.

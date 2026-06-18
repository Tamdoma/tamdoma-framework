# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/01p-persuasion-doctrine/`

## User Intent Snapshot

Extract the brain-ordering persuasion spine into engine-free doctrine the framework can carry.

- **Requested change:** Lift the persuasion law (old → limbic → new brain ordering) and its two companion gates (relatability/recognition, the three-brain page blueprint) out of the source factory's hook-injected library files into portable methodology docs.
- **Outcome sought:** A reader can reproduce the ordering law, its rubrics, the relatability gate, the six-part page blueprint, the FCB grid, and the diffusion/chasm components without the source repo.
- **Why this matters now:** This doctrine is the spine the whole 7R journey self-references (macro 7R ↔ micro page). It currently exists only as prompt-injected library files welded to the source engine; the new `strategy` workspace cannot reuse it until it is engine-free canon.
- **Constraints and exclusions:** No library-injection wiring, no skill frontmatter, no Tamdoma brand shell, and not the `brain.svg` embed mechanics (viewBox/clip-path/region coordinates are brand-shell machinery). The three component docs are authored to Google's Open Knowledge Format (OKF) — markdown + YAML knowledge frontmatter, which is distinct from the forbidden skill/injection frontmatter.
- **Decision trigger:** This leaf is complete when the persuasion doctrine is faithfully captured as engine-free, OKF-formatted `_shared/libraries` content, ready for coherence (07s).

## Observed Symptom

The persuasion law exists only as hook-injected library files in the source repo, never as standalone doctrine. The knowledge reaches skills exclusively via prompt-injection at spawn time; there is no artifact a different framework could read to learn the ordering law on its own.

Concrete source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `.claude/skills/_shared/libraries/resonance-model.md` — the old→limbic→new ordering law, the old-brain priming checklist, and the recon-corpus tagging rubric.
- `.claude/skills/_shared/libraries/relatability-model.md` — the mirror-before-lead gate, its mechanisms, the relatability test, the anti-patterns.
- `.claude/skills/_shared/libraries/three-brain-blueprint.md` — the six-part four-brain page blueprint, the FCB grid, and the diffusion-of-innovation / chasm analysis.

This repo (`tamdoma-framework`) does **not** carry any of these three libraries in its own `.claude/skills/_shared/libraries/` (verified — it owns canon craft libs but not the 7R persuasion libs).

## Expected Behavior

A portable persuasion doctrine, landed as engine-free `_shared/libraries` content, states:
- the **old → limbic → new** ordering law, the old-brain priming checklist (self-centered, contrast, tangible, beginning-and-end, visual, emotional), and the recon-corpus tagging rubric (old+limbic = primary fuel, tagged by brain-layer / valence / signal-type);
- the **mirror-before-lead** relatability gate, its seven mechanisms, the relatability test, and its anti-patterns;
- the **six-part four-brain page blueprint** with its part→brain-system mapping and three-way trust decomposition (and the lead-with-Relevance rationale), the **FCB grid** (four quadrants' learn/feel/do copy orders), and the **diffusion-of-innovation** segments + **Moore's chasm** bridge mechanism.

## Scope Of The Leaf

A bounded persuasion-doctrine surface — knowledge only — covering three source libraries and their interpretive rules.

Named-surface inventory (source → output):
- `resonance-model.md` → resonance/ordering doctrine: old→limbic→new law; the three-layer gate-questions/drives table; the old-brain priming checklist; the recon-corpus tagging rubric.
- `relatability-model.md` → relatability doctrine: mirror-before-lead gate; the seven mechanisms; the relatability test; the anti-patterns.
- `three-brain-blueprint.md` → page-blueprint doctrine: the six-part four-brain page blueprint with part→brain mapping; the three-way trust decomposition + lead-with-Relevance rationale; the FCB grid's four learn/feel/do quadrants; the diffusion segments and chasm bridge mechanism.
- **Output home:** `.claude/skills/_shared/libraries/persuasion-doctrine/` — a single host-shaped concept directory holding the three source-preserving component docs (`resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`) plus a local contents `INDEX.md`. The three component docs are authored as OKF concept files; the `INDEX.md` stays host-style (operator choice — see Decision). Confirmed live this synthesis pass: the libraries home is directory-per-concept (14 concept folders vs the lone flat `html-artifact-fidelity.md`), so the doctrine lands as one named directory, not three flat siblings.

## Non-Goals

- The library-injection delivery mechanism, skill frontmatter, or any handoff/spawn wiring. (OKF knowledge frontmatter is a separate, permitted block — see Constraints.)
- The `brain.svg` embed mechanics (viewBox / clip-path / region coordinates) — brand-shell machinery.
- The Tamdoma brand visual shell (HUD CSS tokens, SVGs, brand doc).
- No `SKILL.md` or skill-shape file inside `persuasion-doctrine/`. Host library directories that double as skills carry a `SKILL.md` (e.g. `humanizer-contract/`, `digital-pr-angles/`); this leaf is knowledge-only, so the directory holds the component docs + `INDEX.md` and nothing skill-shaped.
- A strict-OKF lowercase `index.md` bundle index — the operator chose to keep the host-style uppercase `INDEX.md`.
- Re-extracting the substrate, journey, intel, execution, or craft knowledge owned by sibling leaves (02p–06p).
- Building any skill/blueprint that *uses* this doctrine — that is phase 03 machinery.

## Deliverables

- One engine-free concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` containing:
  - `resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md` — three source-preserving component docs, each authored as an **OKF concept file** (YAML knowledge frontmatter + structural-markdown body) carrying every in-scope law, rubric, test, table, and component in the checklist below. Source-library provenance lives under each doc's `# Citations` heading.
  - `INDEX.md` — host-style (operator choice), uppercase, no frontmatter: a contents-and-spine surface that lists the three component docs and names the old→limbic→new ordering law as the doctrine through-line. No cross-library coherence, no macro↔micro link (07s owns those), no `SKILL.md`.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope Of The Problem" item 1; the 01p breakdown entry).
- Operator-locked decisions inherited from the planning grill: knowledge → `_shared/libraries/`; no machinery in this leaf; faithful capture.
- Operator directive (this pass): the three component docs follow Google's Open Knowledge Format; keep the host `INDEX.md`.
- Source libraries listed under Grounding Anchors (read at extraction time).
- Both planning consultant positions plus rebuttal addendums (`planning/claude.md`, `planning/codex.md`).
- The live target host surface `.claude/skills/_shared/libraries/` (directory-per-concept layout and `INDEX.md` convention), re-confirmed during synthesis.
- Google's Open Knowledge Format spec (external): `github.com/GoogleCloudPlatform/knowledge-catalog` → `okf/README.md`, `okf/SPEC.md`, and the materialized sample bundle `okf/bundles/crypto_bitcoin/` (concept-file and index shapes), consulted this pass.

## Findings

- The three source libraries are the *only* representation of this doctrine; it is otherwise inaccessible except through prompt injection (seed "Sanitized Evidence Summary").
- The target framework keeps each methodology concept as its own **directory** under `.claude/skills/_shared/libraries/` (confirmed live: 14 concept directories — e.g. `humanizer-contract/`, `digital-pr-angles/`, `impeccable-design-contract/`, each carrying an `INDEX.md` — versus the single flat `html-artifact-fidelity.md`). Even single-document concepts get a folder (`copywriting/joanna-wiebe-methodology.md`, `motion-vocabulary/README.md`). So the doctrine lands as one `persuasion-doctrine/` directory with a local `INDEX.md`, not three flat top-level siblings.
- **OKF v0.1** is vendor-neutral knowledge as markdown + YAML frontmatter. The only required frontmatter field is a non-empty `type`; `title`/`description`/`tags`/`timestamp` are recommended; `resource` is *omitted for abstract ideas* (which this doctrine is). The body favors structural markdown, with `# Schema`, `# Examples`, `# Citations` as conventional headings. OKF reserves lowercase `index.md` as a directory listing; index files normally contain no frontmatter, with a bundle-root version-declaration exception that is not relevant here. That naming convention collides with the host's uppercase `INDEX.md`; the operator chose to keep the host `INDEX.md` and apply OKF to the three content docs only (see Doc/Code Tensions).
- Two honesty laws live in the source and must survive extraction: (a) brain mapping is heuristic, not anatomy; (b) every unmeasured FCB/diffusion placement is labeled directional / analyst-judgement. Page-blueprint copy is VOC-sourced / verbatim, never invented.
- The macro 7R journey is self-similar to this micro page blueprint; that cross-link is resolved at 07s, not re-stated here.

## Judge Synthesis

Both consultants converged, so the structural synthesis is a merge, not a tie-break. They agreed from the start on the substance: three source-preserving component docs (both reject a single combined `persuasion-doctrine.md`), fidelity loss — not machinery leakage — as the dominant risk, the two honesty laws and the VOC-sourced-copy rule promoted from footnotes to acceptance criteria, no staging directory (write in place), and the macro↔micro self-similarity plus cross-library vocabulary deferred to 07s.

The single structural fork was the **container**, and it is closed on live evidence. Claude's independent position tested placement against the live host surface and found it directory-per-concept (14 directories vs one flat file), so three flat siblings would be the *second* exception to the convention rather than an instance of it. Codex's first position had inferred "flat siblings" from the host's (real) granularity without testing placement; Codex's rebuttal conceded the point outright and adopted `.claude/skills/_shared/libraries/persuasion-doctrine/` with a local `INDEX.md` and the three docs inside. The operator-requested deeper round confirmed no daylight remained.

Two of Codex's catches are additive and are folded in:
- **Six-part/four-brain anti-compression caveat:** keep the source filename `three-brain-blueprint.md` for provenance, but document the model as the six-part four-brain-system page blueprint so the extractor does not compress it back into the older old→limbic→new ordering law.
- **Literal machinery-exclusion scan:** machinery exclusion becomes a first-class verification lane, checked with a concrete excluded-term scan rather than left as prose.

After synthesis the operator added an orthogonal **format** directive: the three component docs must follow OKF. This does not reopen the structural debate — it governs the file format inside the agreed directory. The one place OKF touched the agreed shape was the index-file naming collision (OKF `index.md` vs host `INDEX.md`); the operator resolved it toward the host `INDEX.md`, so OKF applies to the content docs only.

The local `INDEX.md` is a structural obligation of the directory form — every multi-file host concept carries one — so it is due in 01p, but it stays contents-and-spine only; the cross-library master index is left to 07s.

## Decision

Land the persuasion doctrine as a single host-shaped concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` containing the three source-preserving component docs (`resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`) plus a local contents-and-spine `INDEX.md`. Capture each law verbatim-faithful with its rubric/test/anti-patterns; transcribe (do not paraphrase) both honesty laws and the VOC-sourced-copy rule as first-class statements; fold the three sweep items (G1 per-R downstream map + frame-before-inform; G2 relatability-vs-resonance table; G3 cite-then-translate discipline); preserve the six-part/four-brain anti-compression caveat; and verify machinery exclusion with the literal excluded-term scan. Reference (do not duplicate) the substrate→resonance and relatability→resonance relationships as cross-reference stubs; leave the macro↔micro self-similarity cross-link and the cross-library master index for the 07s coherence pass.

**OKF format (operator directive).** Author the three component docs to OKF v0.1: each is a markdown concept file with a YAML knowledge-frontmatter block (required `type` — recommended `methodology` for all three, which 07s may normalize into a pack-wide `type` vocabulary; recommended `title`, one-line `description`, `tags`, ISO 8601 `timestamp`; **no** `resource`, since these are abstract ideas), a structural-markdown body, and source provenance under a `# Citations` heading. Per operator choice the local index stays the host-style `INDEX.md` (the folder is a host concept directory carrying OKF content docs, not a strict OKF bundle index). The OKF frontmatter is knowledge metadata and is explicitly **not** the skill/injection frontmatter the leaf excludes; the machinery scan targets injection/skill-spawn keys and brand-shell tokens, never the OKF fields.

Write in place — no staging directory; 07s coheres the landed surfaces directly.

Inherited settled decisions (not re-opened): knowledge home is `_shared/libraries/`; the full machinery build is in scope for the series but not this leaf; faithful capture over rewrite.

No residual structural fork remains: the strict-1:1 source-flat-layout option was considered and rejected on live host evidence; both consultants recommend the directory concept. The OKF index-naming collision was resolved by operator choice.

## Detailed Checklist

### Workstream A — Resonance / ordering doctrine (`resonance-model.md`)
- [ ] Capture the **old → limbic → new** ordering law as a stated rule.
- [ ] Capture the three-layer gate-questions / drives table (old/limbic/new: gate question + dominant drive).
- [ ] Capture the old-brain priming checklist: self-centered, contrast, tangible, beginning-and-end, visual, emotional — each with its one-line meaning.
- [ ] Capture the recon-corpus tagging rubric: old+limbic = primary fuel; tag by brain-layer / valence / signal-type.
- [ ] Capture the per-R downstream application map (R2 → limbic identity; R3 → old familiarity + limbic; R4 → limbic-love + old-trust peak) and the cross-R "frame before you inform" directive [resonance-model.md §How downstream phases use this]. (sweep G1)
- [ ] Preserve honesty law (a): brain mapping is heuristic, not anatomy.
- [ ] Strip injection wiring, skill frontmatter, brand-shell references.

### Workstream B — Relatability doctrine (`relatability-model.md`)
- [ ] Capture the **mirror-before-lead** recognition gate (state it as a rule).
- [ ] Capture all seven mechanisms (name + one-line each).
- [ ] Capture the relatability test.
- [ ] Capture the anti-patterns list.
- [ ] Capture the relatability-vs-resonance comparison table (R3 "Do you understand me?" / recognition / "they get me" vs R4 "Do we share values?" / belief / "I love what they stand for") with its sequencing rationale [relatability-model.md §Relatability vs resonance]. (sweep G2)
- [ ] Note the relatability→resonance relationship as a cross-reference stub for 07s.

### Workstream C — Page-blueprint doctrine (`three-brain-blueprint.md`)
- [ ] Capture the six-part four-brain page blueprint with each part → brain-system mapping.
- [ ] Document the model as the **six-part four-brain-system page blueprint**; do not compress it back into the old→limbic→new ordering law. Keep the source filename `three-brain-blueprint.md` for provenance.
- [ ] Capture the three-way trust decomposition + the lead-with-Relevance rationale.
- [ ] Capture the FCB grid: four quadrants, each with its learn/feel/do copy order.
- [ ] Capture diffusion-of-innovation segments and Moore's chasm bridge mechanism.
- [ ] Preserve honesty law (b): every unmeasured FCB/diffusion placement labeled directional / analyst-judgement.
- [ ] Preserve the rule that page-blueprint copy is VOC-sourced / verbatim, never invented.
- [ ] Preserve the three-brain Discipline rule: cite the model, then translate to plain owner-language — never leave it academic-only [three-brain-blueprint.md §Discipline]. (sweep G3)
- [ ] Exclude `brain.svg` embed mechanics.

### Workstream D — Concept directory + local INDEX
- [ ] Create the concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` and place all three component docs inside it (not as flat siblings at the libraries root).
- [ ] Write `persuasion-doctrine/INDEX.md` host-style (operator choice): uppercase, no OKF frontmatter, contents-and-spine bullets only — list the three component docs and name the old→limbic→new ordering law as the through-line. No cross-library coherence, no macro↔micro link, no `SKILL.md`, no strict-OKF lowercase `index.md`.

### Workstream E — OKF format conformance (the three content docs)
- [ ] Author each component doc as an OKF concept file: a YAML knowledge-frontmatter block followed by the doctrine body.
- [ ] Frontmatter: required non-empty `type` (recommended `methodology`; 07s may normalize the pack-wide `type` vocabulary); recommended `title`, one-line `description`, `tags`, and an ISO 8601 `timestamp`. Omit `resource` — these are abstract ideas, not physical assets (OKF SPEC §resource).
- [ ] Body: favor structural markdown (headings, lists, tables) over freeform prose — already the doctrine's shape. Place source-library provenance under a `# Citations` heading (OKF conventional heading) rather than a freeform note.
- [ ] Keep the OKF frontmatter free of any skill/injection frontmatter keys (`inputs`, `produces`, `handoff`, allowed-tools, spawn/hook wiring).

### Workstream F — Verification (preservation + OKF validity)
- [ ] Run the literal machinery-exclusion scan: confirm none of `inputs`, `produces`, `handoff`, `clipPath`, `viewBox`, `brain.svg`, injection wiring, or skill/spawn frontmatter keys appears in any output file. (OKF knowledge frontmatter — `type`/`title`/`description`/`tags`/`timestamp` — is required and is NOT a scan target.)
- [ ] Confirm each component doc has a parseable OKF YAML frontmatter block with a non-empty `type` (OKF SPEC §conformance).
- [ ] Trace each required law / table / rubric / test / caveat back to its source file (per-doc fidelity check).
- [ ] Confirm no `SKILL.md` or skill-shape file, and no strict-OKF lowercase `index.md`, was authored in the directory.
- [ ] Confirm a naive reader can reproduce each law/rubric/test/table from the directory alone.

## Acceptance Criteria

- A reader can reproduce, source-free: the ordering law; the old-brain priming checklist and tagging rubric; the relatability gate/test/anti-patterns; the six-part page sequence with part→brain mapping and trust decomposition; the FCB four-quadrant copy orders; and the diffusion/chasm bridge.
- Both honesty laws and the VOC-sourced-copy rule are present.
- Output lands as the concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` containing the three component docs plus a local contents-only `INDEX.md` — host-style (uppercase, no frontmatter), no `SKILL.md`, no cross-library coherence in the local index.
- Each component doc is OKF-conformant: a parseable YAML frontmatter block with a non-empty `type`, recommended `title`/`description`/`tags`/`timestamp`, no `resource`, and source provenance under a `# Citations` heading.
- The machinery-exclusion scan passes against injection/skill-spawn keys and brand-shell tokens (`inputs`, `produces`, `handoff`, `clipPath`, `viewBox`, `brain.svg`, injection wiring, skill frontmatter) and does not flag the docs' OKF knowledge frontmatter.
- `three-brain-blueprint.md` documents the six-part four-brain-system model (not compressed into the old→limbic→new ordering law).

## Constraints And Exclusions

- Knowledge only; strip all wiring. (Inherited operator-locked decision.)
- The three component docs follow Google's Open Knowledge Format (OKF v0.1). OKF knowledge frontmatter (`type`/`title`/`description`/`tags`/`timestamp`) is required and is distinct from — and must contain none of — the forbidden skill/injection frontmatter.
- The local index stays host-style `INDEX.md` (operator choice); do not author a strict-OKF lowercase `index.md`.
- No `SKILL.md` / skill-shape file in the directory; no injection wiring.
- Exclude `brain.svg` embed mechanics and the brand visual shell.
- Do not read or re-extract sibling-leaf sources (substrate, journey, intel, execution, craft).
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/` — the seed's relative `.claude/...` anchors are *source*-relative, not target-relative.

## Done Means

The persuasion doctrine is faithfully captured as the engine-free concept directory `.claude/skills/_shared/libraries/persuasion-doctrine/` — three OKF-conformant component docs (ordering law + gates + page blueprint + FCB + diffusion/chasm) plus a host-style `INDEX.md` — machinery stripped and scan-verified, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/resonance-model.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/relatability-model.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`
- `.claude/skills/_shared/libraries/` (target landing home; directory-per-concept confirmed: 14 concept directories + lone flat `html-artifact-fidelity.md`)
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (multi-file concept carries a local INDEX)
- `.claude/skills/_shared/libraries/digital-pr-angles/INDEX.md` (multi-file concept carries a local INDEX)
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` (multi-file concept carries a local INDEX)
- `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` (single-doc concept still gets its own folder)
- `.claude/skills/_shared/libraries/motion-vocabulary/README.md` (single-doc concept still gets its own folder)
- `issue-series-structure.md` — the structural reference this series materialization honors.
- External spec (not a target codebase surface): Google OKF — `github.com/GoogleCloudPlatform/knowledge-catalog/okf` (`README.md`, `SPEC.md`, `bundles/crypto_bitcoin/`).

## Doc/Code Tensions

- **Source-relative anchors:** the seed lists `.claude/skills/_shared/libraries/resonance-model.md` etc. as relative paths; these resolve under the **source** repo `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`, not under this target. Resolved: all extraction reads target the absolute source root; outputs land in the target's `_shared/libraries/`.
- **One-doc vs three-doc:** the seed framed 01p as "one doctrine doc"; the source ships three. Resolved: the `persuasion-doctrine/` directory holds the three source-preserving component docs, which dissolves the fork — the directory gives one host-shaped concept handle *and* the three source seams at once.
- **Flat source files vs host library directories:** the source ships three flat library files, but the target's shared-library concepts are directories. **Confirmed live during synthesis** (`.claude/skills/_shared/libraries/` = 14 concept directories + the lone flat `html-artifact-fidelity.md`; multi-file concepts carry `INDEX.md`; single-doc concepts still get a folder). Resolved: land one `persuasion-doctrine/` directory with a local contents `INDEX.md` and the three component docs inside, not three flat siblings.
- **INDEX vs SKILL inside a host library directory:** host directories that double as skills carry both `INDEX.md` and `SKILL.md` (`humanizer-contract/`, `digital-pr-angles/`, `impeccable-design-contract/`); pure single-doc concepts carry neither (`copywriting/`, `motion-vocabulary/`). Resolved: `persuasion-doctrine/` is knowledge-only — author the `INDEX.md` (the directory form requires it) but no `SKILL.md` (that is the injection/skill machinery this leaf excludes).
- **OKF reserved `index.md` vs host `INDEX.md`:** OKF reserves lowercase `index.md` as a directory listing; index files normally contain no frontmatter, aside from the spec's bundle-root version-declaration exception. The host uses uppercase `INDEX.md`. **Resolved by operator choice:** keep the host `INDEX.md` and apply OKF to the three content docs only — the folder is a host concept directory carrying OKF content docs, not a strict OKF bundle.
- **OKF knowledge frontmatter vs forbidden skill frontmatter:** the leaf excludes "skill frontmatter," but OKF requires a YAML knowledge-metadata frontmatter on each concept doc. Resolved: these are different blocks — OKF metadata (`type`/`title`/`description`/`tags`/`timestamp`) is required and permitted; the excluded frontmatter is the skill/injection block (`inputs`/`produces`/`handoff`, allowed-tools, spawn/hook wiring). The machinery scan targets the latter, never the OKF fields.
- **Three-brain filename vs four-system page model:** the source file is named `three-brain-blueprint.md`, but its core model explicitly defines a six-part page sequence across four brain systems. Resolved: preserve the source filename for traceability while documenting the internal model as the six-part four-brain-system page blueprint, and do not compress it back into the old→limbic→new ordering law.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill (4 batches) re-scoped the series from extraction-only to extract+integrate+full-machinery; this leaf is the unchanged knowledge-extraction core, retargeted to `_shared/libraries/`.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded three nice-to-have items (G1 per-R downstream map + frame-before-inform; G2 relatability-vs-resonance table; G3 cite-then-translate discipline). Sweep verdict: plan substantially complete; no must-fold gaps.
- Planning synthesis (`P-synth`): merged both consultant positions into one brief. Both converged — the container fork (flat siblings vs concept directory) was closed by Codex's concession to the live-evidence `persuasion-doctrine/` directory + local `INDEX.md`. Folded Codex's six-part/four-brain anti-compression caveat and the literal machinery-exclusion scan; added Workstream D (directory + local INDEX) and sharpened the verification lane into Workstream F. Live host convention (directory-per-concept; multi-file→INDEX; single-doc→folder; skill→SKILL.md) re-confirmed this pass. Folded the old `## Recommended Direction` / `## Decision Framing` content into `## Judge Synthesis` + `## Decision`. No residual structural fork; planning awaits approval to advance to implementation.
- Operator directive (`P-synth`): the three component docs must follow Google's Open Knowledge Format (OKF v0.1; `github.com/GoogleCloudPlatform/knowledge-catalog/okf`). Grounded the spec (`README.md`, `SPEC.md`, sample bundle `bundles/crypto_bitcoin/`). Folded OKF into the intent snapshot, scope, deliverables, decision, a new OKF-conformance workstream (E), acceptance criteria, and constraints. One collision surfaced and put to the operator — OKF's reserved lowercase `index.md` vs the host's uppercase `INDEX.md`; operator chose to keep the host `INDEX.md` and apply OKF to the content docs only. Clarified that OKF knowledge frontmatter is distinct from the forbidden skill/injection frontmatter and refined the machinery scan accordingly. Orthogonal to the structural debate; consultants' convergence still holds.

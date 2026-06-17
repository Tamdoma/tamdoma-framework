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
- **Constraints and exclusions:** No library-injection wiring, no skill frontmatter, no Tamdoma brand shell, and not the `brain.svg` embed mechanics (viewBox/clip-path/region coordinates are brand-shell machinery).
- **Decision trigger:** This leaf is complete when the persuasion doctrine is faithfully captured as engine-free `_shared/libraries` content, ready for coherence (07s).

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
- Output home: `.claude/skills/_shared/libraries/` — preserve source granularity as three component docs (`resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`) so the target's granular-library convention and the source structure both hold. (See Decision Framing for the one-doc vs three-doc fork.)

## Non-Goals

- The library-injection delivery mechanism, skill frontmatter, or any handoff/spawn wiring.
- The `brain.svg` embed mechanics (viewBox / clip-path / region coordinates) — brand-shell machinery.
- The Tamdoma brand visual shell (HUD CSS tokens, SVGs, brand doc).
- Re-extracting the substrate, journey, intel, execution, or craft knowledge owned by sibling leaves (02p–06p).
- Building any skill/blueprint that *uses* this doctrine — that is phase 03 machinery.

## Deliverables

- Engine-free persuasion doctrine landed under `.claude/skills/_shared/libraries/` (three component docs, granularity preserving source) containing every in-scope law, rubric, test, table, and component below.
- A short provenance note inside each doc (source library it was lifted from) for traceability — text only, no machinery.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope Of The Problem" item 1; the 01p breakdown entry).
- Operator-locked decisions inherited from the planning grill: knowledge → `_shared/libraries/`; no machinery in this leaf; faithful capture.
- Source libraries listed under Grounding Anchors (read at extraction time).

## Findings

- The three source libraries are the *only* representation of this doctrine; it is otherwise inaccessible except through prompt injection (seed "Sanitized Evidence Summary").
- The target framework keeps methodology as granular `_shared/libraries/*.md` files (e.g. `humanizer-contract/`, `motion-vocabulary/`), so landing three component docs matches the host convention rather than inventing a single mega-doc.
- Two honesty laws live in the source and must survive extraction: (a) brain mapping is heuristic, not anatomy; (b) every unmeasured FCB/diffusion placement is labeled directional / analyst-judgement. Page-blueprint copy is VOC-sourced / verbatim, never invented.
- The macro 7R journey is self-similar to this micro page blueprint; that cross-link is resolved at 07s, not re-stated here.

## Recommended Direction

Capture each law verbatim-faithful with its rubric/test/anti-patterns, preserving BOTH honesty laws and the VOC-sourced-copy rule. Land as three engine-free component docs in `_shared/libraries/` mirroring the source split. Reference (do not duplicate) the substrate→resonance and relatability→resonance relationships; leave the macro↔micro self-similarity cross-link for the 07s coherence pass.

## Decision Framing

- **One doc or three?** Source ships three libraries; target convention favors granular libs. Recommended: **three component docs** (`resonance-model.md`, `relatability-model.md`, `three-brain-blueprint.md`). Option B: one combined `persuasion-doctrine.md`. (Settled toward three unless 07s coherence shows a strong reason to merge.)
- **Write direct vs stage?** Recommended: extraction leaves write their **disjoint** docs directly into `_shared/libraries/`; 07s coheres in place (cross-refs, vocabulary, exclusion audit, master index). No separate staging area.
- Inherited operator-locked decisions (settled, not re-opened): full machinery build is in scope for the series, but *not this leaf*; knowledge home is `_shared/libraries/`.

## Detailed Checklist

### Workstream A — Resonance / ordering doctrine (`resonance-model.md`)
- [ ] Capture the **old → limbic → new** ordering law as a stated rule.
- [ ] Capture the three-layer gate-questions / drives table (old/limbic/new: gate question + dominant drive).
- [ ] Capture the old-brain priming checklist: self-centered, contrast, tangible, beginning-and-end, visual, emotional — each with its one-line meaning.
- [ ] Capture the recon-corpus tagging rubric: old+limbic = primary fuel; tag by brain-layer / valence / signal-type.
- [ ] Capture the per-R downstream application map (R2 → limbic identity; R3 → old familiarity + limbic; R4 → limbic-love + old-trust peak) and the cross-R "frame before you inform" directive [resonance-model.md §How downstream phases use this]. (sweep G1)
- [ ] Preserve honesty law (a): brain mapping is heuristic, not anatomy.
- [ ] Strip injection wiring, frontmatter, brand-shell references.

### Workstream B — Relatability doctrine (`relatability-model.md`)
- [ ] Capture the **mirror-before-lead** recognition gate (state it as a rule).
- [ ] Capture all seven mechanisms (name + one-line each).
- [ ] Capture the relatability test.
- [ ] Capture the anti-patterns list.
- [ ] Capture the relatability-vs-resonance comparison table (R3 "Do you understand me?" / recognition / "they get me" vs R4 "Do we share values?" / belief / "I love what they stand for") with its sequencing rationale [relatability-model.md §Relatability vs resonance]. (sweep G2)
- [ ] Note the relatability→resonance relationship as a cross-reference stub for 07s.

### Workstream C — Page-blueprint doctrine (`three-brain-blueprint.md`)
- [ ] Capture the six-part four-brain page blueprint with each part → brain-system mapping.
- [ ] Capture the three-way trust decomposition + the lead-with-Relevance rationale.
- [ ] Capture the FCB grid: four quadrants, each with its learn/feel/do copy order.
- [ ] Capture diffusion-of-innovation segments and Moore's chasm bridge mechanism.
- [ ] Preserve honesty law (b): every unmeasured FCB/diffusion placement labeled directional / analyst-judgement.
- [ ] Preserve the rule that page-blueprint copy is VOC-sourced / verbatim, never invented.
- [ ] Preserve the three-brain Discipline rule: cite the model, then translate to plain owner-language — never leave it academic-only [three-brain-blueprint.md §Discipline]. (sweep G3)
- [ ] Exclude `brain.svg` embed mechanics.

### Workstream D — Verification (preservation)
- [ ] Confirm no machinery leaked: no `inputs/produces/handoff`, no injection wiring, no SVG coordinates, no brand-shell tokens.
- [ ] Confirm a naive reader can reproduce each law/rubric/test/table from the docs alone.

## Acceptance Criteria

- A reader can reproduce, source-free: the ordering law; the old-brain priming checklist and tagging rubric; the relatability gate/test/anti-patterns; the six-part page sequence with part→brain mapping and trust decomposition; the FCB four-quadrant copy orders; and the diffusion/chasm bridge.
- Both honesty laws and the VOC-sourced-copy rule are present.
- No library-injection wiring, no skill frontmatter, no Tamdoma shell references, and no `brain.svg` embed mechanics appear in the output.
- Output lands under `.claude/skills/_shared/libraries/` as engine-free docs.

## Constraints And Exclusions

- Knowledge only; strip all wiring. (Inherited operator-locked decision.)
- Exclude `brain.svg` embed mechanics and the brand visual shell.
- Do not read or re-extract sibling-leaf sources (substrate, journey, intel, execution, craft).
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/` — the seed's relative `.claude/...` anchors are *source*-relative, not target-relative.

## Done Means

The persuasion doctrine is faithfully captured as engine-free `_shared/libraries` content (ordering law + gates + page blueprint + FCB + diffusion/chasm), machinery stripped, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/resonance-model.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/relatability-model.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/skills/_shared/libraries/three-brain-blueprint.md`
- `.claude/skills/_shared/libraries/` (target landing home; confirmed it does NOT yet carry these three libs)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Source-relative anchors:** the seed lists `.claude/skills/_shared/libraries/resonance-model.md` etc. as relative paths; these resolve under the **source** repo `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`, not under this target. Resolved: all extraction reads target the absolute source root; outputs land in the target's `_shared/libraries/`.
- **One-doc vs three-doc:** the seed framed 01p as "one doctrine doc"; the target convention favors granular libs and the source ships three. Resolved (recommended): three component docs; revisit only at 07s.
- **Three-brain filename vs four-system page model:** the source file is named `three-brain-blueprint.md`, but its core model explicitly defines a six-part page sequence across four brain systems. Resolved: preserve the source filename for traceability while documenting the internal model as the six-part four-brain-system page blueprint.
- **Flat source files vs host library directories:** the source ships three flat library files, but the target's shared-library concepts are usually directories with local indexes. Resolved for synthesis: preserve the three component docs inside a host-shaped `persuasion-doctrine/` directory with a small `INDEX.md`, rather than landing three top-level flat siblings.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill (4 batches) re-scoped the series from extraction-only to extract+integrate+full-machinery; this leaf is the unchanged knowledge-extraction core, retargeted to `_shared/libraries/`.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded three nice-to-have items (G1 per-R downstream map + frame-before-inform; G2 relatability-vs-resonance table; G3 cite-then-translate discipline). Sweep verdict: plan substantially complete; no must-fold gaps.

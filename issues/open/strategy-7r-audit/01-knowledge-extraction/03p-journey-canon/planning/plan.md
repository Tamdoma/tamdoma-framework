# Planning Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/03p-journey-canon/`

## User Intent Snapshot

Extract the canonical R0→R7 journey structure as portable methodology — not the substrate doc.

- **Requested change:** Re-express the engine-format `7r-journey.md` blueprint and `phase-input-map.json` as a methodology sequence: the 17-phase order, each stage's customer question, scopes, checkpoints, dependency order, the category-default thesis, the v1/v2 roadmap, and the operating laws.
- **Outcome sought:** A reader can reproduce the full journey canon without the blueprint engine; the channel-map cross-reference points at the substrate bundle (02p).
- **Why this matters now:** The journey canon is the spine of the `strategy` workspace's 7R blueprint (phase 03). It currently exists only as engine skill-bindings plus scattered README fragments.
- **Constraints and exclusions:** No skill-name bindings, no blueprint frontmatter, no handoff/checkpoint enforcement mechanics, and no re-extraction of the substrate doc.
- **Decision trigger:** Complete when the 17-phase order, four scopes, five checkpoints, dependencies, customer questions, thesis, roadmap, and operating laws are readable engine-free and the §7 channel-map cross-reference points at 02p.

## Observed Symptom

The journey canon exists only as an engine-format blueprint of skill bindings plus scattered README fragments. There is no portable artifact stating the methodology sequence as knowledge.

Source evidence (at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `.claude/workspaces/marketing/blueprints/7r-journey.md` — the engine-format blueprint (skill-binding phases).
- `.claude/workspaces/marketing/7r-journey/phase-input-map.json` — the phase-input dependency order.
- `README.md` — scattered thesis / roadmap fragments.

## Expected Behavior

A portable canon doc states the 17-phase sequence, each stage's customer question, the five checkpoints and four scopes, the operating laws, and the dependency order (incl. report-build fan-in) as knowledge, not skill wiring. It cross-links to the §7 prescription×channel map **owned by 02p** (resolved at 07s) rather than re-extracting it.

## Scope Of The Leaf

The canonical journey structure, knowledge only.

Named-surface inventory:
- The **17-phase canonical order**: r0-intake-brief → r0-harvest → r0-recon → r0-intel-sweep → r0-keywords → r0-substrate → r1-reach → r2-relevance-ia → r3-relatability → r4-resonance-manifesto → r4-resonance-identity → r5-relationship-nurture → r5-relationship-crm → r6-reliance → r7-reality-pr → r7-reality-audit → report-build.
- Each stage's **customer question**.
- The **category-default thesis** ("unknown → default choice of category").
- The **v1-linear / v2 roadmap** (R4→R7 skip, R7→R1 flywheel).
- The **five checkpoint positions**: r0-substrate, r1-reach, r4-resonance-identity, r7-reality-audit, report-build.
- The **four scope-bearing phases**: r3-relatability=relatability, r4-resonance-manifesto=resonance, r5-relationship-crm=relationship, r6-reliance=reliance.
- The **operating laws**: R0 runs autonomously after the client brief; first operator checkpoint is the resonance substrate; frame-before-inform (lead old→limbic, neocortex justifies); hypothesis-with-label (thin or missing intel is handled by a labeled hypothesis, never invention).
- The **phase-input dependency order**, incl. report-build as the synthesis fan-in.
- Output home: `.claude/skills/_shared/libraries/` (e.g. `7r-journey-canon.md`), engine-free.

## Non-Goals

- Reading or re-extracting `audience-concept-substrate.md` (02p owns it). Cross-reference §7 only.
- Skill-name bindings, blueprint frontmatter, handoff/checkpoint enforcement mechanics.
- Authoring the target's 7R-audit blueprint — that is 08s (machinery); this leaf supplies the canon it will be built from.
- The frame-before-inform persuasion spine internals (01p owns them); cross-link only.

## Deliverables

- Engine-free journey canon landed under `.claude/skills/_shared/libraries/`: the 17-phase order, customer questions, scopes, checkpoints, dependency order (incl. report-build fan-in), thesis, roadmap, and operating laws.
- A cross-reference stub pointing at 02p's §7 prescription×channel table (resolved at 07s).

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 3; the 03p breakdown entry; the blueprint-vs-canon and §7-ownership Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/`; reference (not duplicate) the substrate §7 table.

## Findings

- `7r-journey.md` is simultaneously the engine's run-order (machinery) and the canonical methodology sequence (knowledge); only the sequence/scopes/checkpoints/dependencies are in scope.
- The 17-phase order maps to the deliverable's R0–R7 (8 stages) structure the operator chose for the reference audit (10s); this canon is the structural source for that deliverable's parts.
- report-build is the synthesis fan-in: it depends on all prior R outputs; this dependency must survive as knowledge for the 08s blueprint's Phase Contracts.

## Recommended Direction

Re-express the blueprint phases and phase-input map as a methodology sequence; preserve the frame-before-inform spine (cross-linked to 01p); reference (do not duplicate) 02p's prescription×channel table. Capture the v1/v2 roadmap and the category-default thesis as stated theses, not engine config.

## Decision Framing

- **§7 cross-reference vs duplication:** reference 02p; do not re-extract. Settled (files_disjoint guard).
- **Canon doc granularity:** one `7r-journey-canon.md` vs splitting roadmap/operating-laws out. Recommended: one canon doc; revisit at 07s.
- Inherited operator-locked decisions: the 7R-audit deliverable is R0–R7 (8 stages) — this canon's stage list is its structural backbone.

## Detailed Checklist

### Workstream A — Sequence + questions
- [ ] Capture all 17 phases in canonical order.
- [ ] Capture each stage's customer question.
- [ ] Capture the category-default thesis.
- [ ] Capture the macro↔micro self-similarity thesis: the R0–R7 journey mirrors the six-part page blueprint, with old→limbic→new sequencing at both the journey and page scales — assert the thesis at journey level here, cross-linking 01p's three-brain-blueprint [REFERENCE.md / 7r-journey.md]. (sweep G2, must-fold)

### Workstream B — Structure (scopes, checkpoints, roadmap)
- [ ] Capture the four scope-bearing phases + their scopes.
- [ ] Capture the five checkpoint positions AND their semantic commitment labels (R0-substrate = "emotional foundation", R1 = "reach baseline", R4 = "worldview", R7 = "reality/category"). (sweep G3, must-fold)
- [ ] Capture the v1-linear / v2 (R4→R7 skip, R7→R1 flywheel) roadmap.

### Workstream C — Dependencies + operating laws
- [ ] Capture the phase-input dependency order from `phase-input-map.json`, incl. report-build fan-in.
- [ ] Capture the operating laws (R0 autonomous after brief; first operator checkpoint = resonance substrate; frame-before-inform; AND hypothesis-with-label — thin/missing intel → labeled hypothesis, never invention). (sweep G1, must-fold)
- [ ] Capture the "operating fuel" framing: relatability + resonance are the journey's operating fuel, and R0 exists specifically to build that store [7r-journey.md opening]. (sweep G4)
- [ ] Add the §7 cross-reference stub (resolve at 07s).

### Workstream D — Verification (preservation)
- [ ] No skill-name bindings, blueprint frontmatter, or handoff/checkpoint enforcement mechanics present.
- [ ] `audience-concept-substrate.md` not re-extracted; only cross-referenced.
- [ ] A reader can reproduce the full 17-phase order + scopes + checkpoints + dependencies engine-free.

## Acceptance Criteria

- The full 17-phase order, four scopes, five checkpoints (incl. report-build), dependencies (incl. report-build fan-in), customer questions, thesis, roadmap, and operating laws are readable without the blueprint engine.
- The channel-map cross-reference points at the substrate bundle (02p), not a re-extraction.
- Output lands engine-free under `.claude/skills/_shared/libraries/`.

## Constraints And Exclusions

- No skill-name bindings, no blueprint frontmatter, no handoff/checkpoint enforcement mechanics.
- No re-extraction of the substrate doc; §7 is cross-referenced only.
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The R0→R7 journey canon (17-phase order, questions, scopes, checkpoints, dependencies, thesis, roadmap, operating laws) exists engine-free under `_shared/libraries/`, cross-linking 02p's §7 table, ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/7r-journey/phase-input-map.json`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/README.md`
- `.claude/skills/_shared/libraries/` (target landing home)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Blueprint vs. canon:** `7r-journey.md` is both engine run-order (machinery) and methodology sequence (knowledge). Resolved: sequence/scopes/checkpoints/dependencies are in scope; skill bindings + frontmatter are machinery (excluded).
- **Substrate §7 ownership:** §7 lives in 02p's doc; 03p cross-references it, does not re-extract. Resolved.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the journey-canon core, retargeted to `_shared/libraries/`. Note: this canon is the structural source for the 08s blueprint and the 10s R0–R7 reference audit.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded three must-fold items (G1 hypothesis-with-label operating law; G2 macro↔micro self-similarity thesis — named in 03p scope but previously absent; G3 checkpoint semantic commitment labels) and one nice-to-have (G4 operating-fuel framing). Sweep verdict: sequence/questions/scopes/roadmap/dependencies complete; the three must-folds are canon items a reader needs to reproduce the journey's meaning.

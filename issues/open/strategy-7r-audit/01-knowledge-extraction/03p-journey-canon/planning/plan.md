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
- Each stage's **customer question** (threshold-centered: R1–R7 carry questions; R0 is method-intent prelude; R4 is belief/worldview-framed).
- The **category-default thesis** ("unknown → default choice of category").
- The **v1-linear / v2 roadmap** (R4→R7 skip, R7→R1 flywheel).
- The **five checkpoint positions**, split into two kinds: four R-boundary *commitment* checkpoints (r0-substrate, r1-reach, r4-resonance-identity, r7-reality-audit) plus report-build as the *commercial-close* operator-review gate.
- The **four scope-bearing phases**: r3-relatability=relatability, r4-resonance-manifesto=resonance, r5-relationship-crm=relationship, r6-reliance=reliance — each as a methodology lens, not a skill-disambiguation distinction.
- The **operating laws**: R0 runs autonomously after the client brief; first operator checkpoint is the resonance substrate; frame-before-inform (lead old→limbic, neocortex justifies); hypothesis-with-label (thin or missing intel is handled by a labeled hypothesis, never invention); operating fuel (relatability + resonance) is the journey's store, which R0 exists to build.
- The **macro↔micro self-similarity thesis** at journey altitude only (the journey sequences old→limbic→new, the same shape the page blueprint uses), cross-linking 01p for the mechanism.
- The **phase-input dependency order**, incl. report-build as the synthesis fan-in.
- Output home: `.claude/skills/_shared/libraries/7r-journey-canon.md`, engine-free.

## Non-Goals

- Reading or re-extracting `audience-concept-substrate.md` (02p owns it). Cross-reference §7 only.
- Skill-name bindings, blueprint frontmatter, handoff/checkpoint enforcement mechanics.
- Authoring the target's 7R-audit blueprint — that is 08s (machinery); this leaf supplies the canon it will be built from.
- The frame-before-inform persuasion spine internals and the three-brain page-blueprint mechanism (01p owns them); cross-link only.
- Inventing a `7r/` grouping subfolder for the six sibling extraction docs — sibling grouping is a series-wide placement decision owned by 07s.

## Deliverables

- One engine-free journey canon at `.claude/skills/_shared/libraries/7r-journey-canon.md`, built by lift-and-strip from the source body prose and structured as a reader-facing reference. Minimum sections:
  - **Purpose and boundary** — canon = R0→R7 methodology sequence; blueprint wiring, skill names, handoff enforcement, and phase-contract tables explicitly excluded.
  - **Canon at a glance** — the category-default thesis, R0 prelude, R1–R7 thresholds, v1-linear journey, v2 R4→R7 skip, v2 R7→R1 flywheel.
  - **17-phase spine table** — every phase in canonical (frontmatter) order, grouped by R-stage, with columns: phase, R-stage, customer threshold question *or* method intent, scope (only the four scope-bearing phases), checkpoint marker (two distinct kinds), methodology output (knowledge-artifact name).
  - **Checkpoint model** — four R-boundary commitment checkpoints with semantic labels, kept visibly distinct from the fifth report-build commercial-close gate.
  - **Scope-bearing phases** — the four scopes as methodology lenses anchored to each phase's customer question.
  - **Dependency map** — `phase-input-map.json` translated to readable dependency order, preserving report-build's fan-in over the prior-R outputs plus the pricing catalog.
  - **Operating laws** — R0 autonomy after brief; operating fuel = relatability + resonance; frame-before-inform; hypothesis-with-label; macro↔micro self-similarity at journey altitude.
  - **Cross-reference stubs** — named-target forward stubs to 01p (persuasion doctrine / page-blueprint mechanism) and 02p (substrate §7 prescription×channel map), resolved at 07s.

## Inputs Reviewed

- Parent seed `issues/open/7r-framework.md` (§"Scope" item 3; the 03p breakdown entry; the blueprint-vs-canon and §7-ownership Doc/Code Tensions).
- Operator-locked decisions: knowledge → `_shared/libraries/`; reference (not duplicate) the substrate §7 table; the 7R-audit deliverable is R0–R7 (8 stages).
- Both consultant independent positions and both rebuttal addendums (`claude.md`, `codex.md`), including the operator-requested round-2 deeper debate.
- Live source anchors: `7r-journey.md` (order, scopes, checkpoints, stage questions, thesis, roadmap, operating laws) and `phase-input-map.json` (dependency order, report-build fan-in).
- Target landing convention: `.claude/skills/_shared/libraries/` (flat-file precedent `html-artifact-fidelity.md`).

## Findings

- `7r-journey.md` is simultaneously the engine's run-order (machinery) and the canonical methodology sequence (knowledge); only the sequence/scopes/checkpoints/dependencies are in scope.
- The source body already states ~80% of the canon as methodology prose (`## Phase Intent`, `## Handoffs`, `## Constraints`, opening thesis); the four machinery layers are isolable: YAML frontmatter, the `## Phase Contracts` handoff-hook table, the `## Skill Coverage` table, and the hook-enforcement half of `## Constraints`. Lift-and-strip those four layers — do not re-author from scratch.
- The canonical 17-phase **order** lives in the frontmatter `phases:` array (the reliable order source); the per-phase **meaning** lives in the body prose. Source order from one, meaning from the other.
- Customer questions are threshold-centered: they attach to R1–R7, not all 17 phases. The six R0 phases are intel prelude (method intent, no threshold); R4 is belief/worldview-framed rather than literally interrogative.
- The frontmatter marks five `checkpoint: true` phases, but the prose names only four as commitment boundaries (R0 emotional foundation, R1 reach baseline, R4 worldview, R7 reality/category); report-build is framed separately as the commercial close / final operator review. The canon must keep these two kinds distinct.
- The four scopes exist in the engine to disambiguate two reused skills (write-content runs twice, arch-crm-model runs twice). That disambiguation rationale is machinery; the canon keeps each scope only as the phase's methodology lens.
- report-build is the synthesis fan-in: it consumes the prior-R outputs plus the external pricing catalog (`phase-input-map.json:19`). This dependency must survive as knowledge for the 08s blueprint's Phase Contracts.
- The 17-phase order maps to the deliverable's R0–R7 (8 stages) structure the operator chose for the reference audit (10s); this canon is the structural source for that deliverable's parts and for the 08s blueprint.

## Recommended Direction

Produce one flat engine-free doc, `.claude/skills/_shared/libraries/7r-journey-canon.md`, by **lift-and-strip extraction** (carry the source methodology prose faithfully, remove only the four machinery layers — invent nothing the source does not state) re-expressed into a **structured spine** (consolidated 17-phase table + canon-at-a-glance + checkpoint / scope / dependency / operating-law sections). Source the 17-phase order from the frontmatter `phases:` array and the per-phase meaning from the body prose. Reference — do not duplicate — 02p's §7 table and 01p's persuasion spine via named-target forward stubs resolved at 07s. Gate the result with an explicit machinery-leak forbidden-token check.

## Judge Synthesis

Both consultants ran the same lift-and-strip-vs-re-author question and landed in the same place from opposite directions. There is **no operator decision fork**; synthesis merges cleanly. The settled merge:

- **Output shape — merged.** Lift-and-strip is the *extraction posture* (the fidelity discipline that keeps the canon faithful to the source); the *delivered artifact* is a structured spine, not a lightly-cleaned source narrative. Claude's "lift-and-strip" and Codex's "structured tables for reproducibility" are the same decision at two layers: strip for fidelity, tabulate for the reader. Both cite the flat `html-artifact-fidelity.md` precedent for a single-file shared-library doc; both reject inventing a `7r/` grouping subfolder (07s owns sibling grouping).
- **Order vs meaning source — merged.** Order from the frontmatter `phases:` array; meaning from the body prose. (Claude's checklist originally read order off `## Phase Intent`; Codex's frontmatter-order point is the more reliable source and is adopted.)
- **Machinery-leak gate — merged.** Adopt Codex's explicit forbidden-token list (no `phases:` arrays, `skill:` bindings, `checkpoint:` booleans, `Phase Contracts` rows, handoff-schema rows, hook failure codes, source skill names) as the enforceable preservation check, over a generic "no frontmatter / no skill names" line.

Five guardrails both sides accept as synthesis constraints (Claude raised them; Codex's rebuttal and rebuttal-of-rebuttal accepted all five):

1. **Named-target cross-reference stubs only.** §7→02p and persuasion/mechanism→01p target parallel siblings in the same wave whose outputs may not exist at 03p authoring time. Stubs name the target and defer resolution to 07s; zero live filesystem paths or finalized-heading citations into sibling output docs. This protects the `files_disjoint` claim in `SERIES.md`.
2. **Macro↔micro self-similarity at journey altitude only.** Assert the old→limbic→new shape at journey scale; cross-link 01p for the page-blueprint mechanism; derive no three-brain page internals here (an explicit non-goal).
3. **R0 = method intent, not a customer threshold.** Questions map to R1–R7; the six R0 phases carry method intent only; R4 stays belief/worldview-framed. No threshold question is fabricated for R0.
4. **Two checkpoint kinds kept distinct.** Four R-boundary commitment checkpoints (with semantic labels) plus the separate report-build commercial-close gate, so the 08s blueprint does not model report-build as an R-boundary commitment gate.
5. **Scopes as methodology lenses.** Strip the skill-duplication rationale; present relatability / resonance / relationship / reliance as the methodology focus of their phases, anchored to each phase's customer question.

Three table-design constraints surfaced by the operator-requested round-2 deeper debate (they emerge only when the merged spine table meets guardrails 3 and 4, and would otherwise silently re-introduce the errors both sides rejected):

- a. The 17-phase spine table must encode "R0 = prelude / no threshold" as an explicit in-grid value — a blank customer-question cell on the six R0 rows invites the R0 fabrication guardrail 3 forbids.
- b. The table must carry the two checkpoint kinds as **distinct markers** — a single checkpoint column flattens the four commitment gates and the commercial close into one mark, undoing guardrail 4.
- c. The "methodology output" column must hold **knowledge-artifact names** (e.g. "resonance substrate," "manifesto"), not the engine's emitted filenames — artifact names are not in the forbidden-token list, so this column is the one place machinery can leak past the gate.

Through the six planning lenses: **Intent/DRY** — references sibling-owned content rather than duplicating it (02p §7, 01p spine), and reuses the flat shared-library convention rather than inventing a parallel placement. **Systems/Scale** — preserving report-build's fan-in as knowledge is what lets 08s build Phase Contracts and 10s build the R0–R7 audit from this canon. **QA** — the forbidden-token check plus the read-through reproduction test make the knowledge/machinery boundary enforceable. **Security** — n/a (documentation extraction). No lens surfaces a recommendation that clashes with the host codebase's `_shared/libraries/` infrastructure.

## Decision

Build one flat engine-free canon at `.claude/skills/_shared/libraries/7r-journey-canon.md` by lift-and-strip extraction, delivered as a structured spine, order-sourced from the frontmatter and meaning-sourced from the body prose, gated by the explicit machinery-leak forbidden-token check, with the five guardrails and three table-design constraints above bound as acceptance criteria.

Settled (no operator call needed):
- **§7 cross-reference vs duplication** — reference 02p; do not re-extract (files_disjoint guard). Settled.
- **Canon doc granularity** — one flat `7r-journey-canon.md`; do not split roadmap/operating-laws into separate files at 03p (revisit only at 07s if a master index is warranted). Settled.
- **Sibling grouping subfolder** — none at 03p; 07s owns it. Settled.
- **Inherited operator-locked decision** — the 7R-audit deliverable is R0–R7 (8 stages); this canon's stage list is its structural backbone. Settled.

Status: synthesized. Awaiting operator approval to advance planning → implementation planning (`P-synth → I-draft`).

## Detailed Checklist

### Workstream A — Sequence, questions, theses
- [ ] Carry all 17 phases in canonical order into the spine table; source the **order** from the frontmatter `phases:` array and the per-phase **meaning** from `## Phase Intent`, engine-free (`7r-journey.md` frontmatter; `:89-140`).
- [ ] In the spine table, map customer threshold questions to R1–R7; encode R0 rows as an explicit "prelude — method intent, no threshold" in-grid value (constraint a); express R4 as belief/worldview framing, not a fabricated question (`7r-journey.md:69,109-137`).
- [ ] State the category-default thesis ("unknown → default choice of category") (`7r-journey.md:67-69`).
- [ ] Assert the macro↔micro self-similarity thesis at **journey altitude only**, cross-linking 01p for the mechanism; derive no page-blueprint internals (guardrail 2; `7r-journey.md:71,98,195`).

### Workstream B — Structure (scopes, checkpoints, roadmap)
- [ ] Present the four scope-bearing phases and their scopes as methodology lenses anchored to each phase's customer question; strip the skill-reuse rationale (guardrail 5; `7r-journey.md:193`).
- [ ] Build the checkpoint model: four R-boundary commitment checkpoints with semantic labels (R0 emotional foundation, R1 reach baseline, R4 worldview, R7 reality/category) **plus** report-build as the commercial-close operator-review gate, carried as **distinct markers** in the spine table (guardrail 4, constraint b; `7r-journey.md:87,139-140`).
- [ ] State the v1-linear / v2 roadmap (R4→R7 skip, R7→R1 flywheel) (`7r-journey.md:69`).
- [ ] State the "operating fuel" framing — relatability + resonance are the journey's fuel and R0 exists to build that store (`7r-journey.md:71`).
- [ ] Populate the spine table's "methodology output" column with knowledge-artifact names only, never engine filenames (constraint c; `7r-journey.md:193`).

### Workstream C — Dependencies, operating laws, cross-refs
- [ ] Capture the phase-input dependency order from `phase-input-map.json`, including report-build as the synthesis fan-in with its consumed-artifact set (prior-R outputs + pricing catalog) (`phase-input-map.json:19`).
- [ ] State the four operating laws: R0 runs autonomously after the client brief; first operator checkpoint is the resonance substrate; frame-before-inform (old→limbic, neocortex justifies); hypothesis-with-label for thin/missing intel, never invention (`7r-journey.md:71,194-195`).
- [ ] State "phase order is canon; v1 permits no slot skips" as methodology; exclude the `current_phase_index` / `phase-sequence` slot-skip / per-phase `corrections.md` enforcement wiring (`7r-journey.md:192-196`).
- [ ] Add the §7 channel-map cross-reference and the 01p persuasion/mechanism reference as **named-target forward stubs**, resolved at 07s (guardrail 1).

### Workstream D — Placement and preservation
- [ ] Land one flat doc at `.claude/skills/_shared/libraries/7r-journey-canon.md`; do not create a `7r/` grouping subfolder (07s owns sibling grouping).
- [ ] Run the machinery-leak forbidden-token check: no YAML frontmatter, no `phases:` arrays, no `skill:` bindings, no `checkpoint:` booleans, no `## Phase Contracts` rows, no `## Skill Coverage` table, no handoff-schema rows, no hook failure codes, no source skill names anywhere.
- [ ] Confirm `audience-concept-substrate.md` is not re-extracted — §7 is a named stub only.
- [ ] Confirm the canon contains zero live paths or finalized-heading citations into 01p/02p output docs — only named forward references (guardrails 1, 2).
- [ ] Fidelity check against both source anchors: `7r-journey.md` for order/scope/checkpoints/questions/thesis/roadmap/operating-laws; `phase-input-map.json` for dependency order and report-build fan-in.
- [ ] Read-through verification: a reader can reproduce the full 17-phase order, four scopes, five checkpoints (with the commitment vs commercial-close distinction), dependencies, customer questions, thesis, roadmap, and operating laws without the engine.

## Acceptance Criteria

- The full 17-phase order, four scopes, five checkpoints (incl. report-build), dependencies (incl. report-build fan-in), customer questions, thesis, roadmap, and operating laws are readable without the blueprint engine.
- The spine table encodes R0 rows as an explicit prelude/no-threshold value and carries the two checkpoint kinds as distinct markers; the "methodology output" column holds knowledge-artifact names only.
- The four scopes read as methodology lenses with no skill names or skill-duplication rationale attached.
- The macro↔micro self-similarity thesis is asserted at journey altitude with no reproduction of the three-brain page-blueprint internals.
- The channel-map cross-reference and the 01p reference are named forward stubs (resolved at 07s), with zero live paths into sibling output docs.
- The machinery-leak forbidden-token check passes (no frontmatter, skill bindings, `checkpoint:` booleans, Phase Contracts / Skill Coverage rows, handoff rows, hook failure codes, or source skill names).
- Output lands engine-free as one flat doc under `.claude/skills/_shared/libraries/`.

## Constraints And Exclusions

- No skill-name bindings, no blueprint frontmatter, no handoff/checkpoint enforcement mechanics; enforced by the forbidden-token check.
- No re-extraction of the substrate doc; §7 is cross-referenced only, as a named stub.
- No live filesystem paths or finalized-heading citations into 01p/02p output docs; named forward references only, resolved at 07s.
- No `7r/` grouping subfolder; one flat doc only.
- Source is `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`; seed anchors are source-relative.

## Done Means

The R0→R7 journey canon (17-phase order, threshold-centered questions, scopes as lenses, two-kind checkpoint model, dependencies incl. report-build fan-in, thesis, roadmap, operating laws) exists as one flat engine-free doc at `.claude/skills/_shared/libraries/7r-journey-canon.md`, passes the machinery-leak check, cross-links 02p's §7 table and 01p via named forward stubs, and is ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/7r-journey/phase-input-map.json`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/README.md`
- `.claude/skills/_shared/libraries/` (target landing home; flat-file precedent `html-artifact-fidelity.md`)
- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

- **Blueprint vs. canon:** `7r-journey.md` is both engine run-order (machinery) and methodology sequence (knowledge). Resolved: sequence/scopes/checkpoints/dependencies are in scope; skill bindings + frontmatter are machinery (excluded).
- **Substrate §7 ownership:** §7 lives in 02p's doc; 03p cross-references it, does not re-extract. Resolved.
- **Checkpoint count divergence:** frontmatter marks five `checkpoint: true` phases; body prose names only four commitment boundaries and frames report-build separately as the commercial close. Resolved: canon carries two distinct checkpoint kinds.
- **Source-relative anchors:** seed anchors resolve under the source repo, not this target.
- No new tension observed during the synthesis grounding pass.

## Addendum Log

- Materialized from parent seed `issues/open/7r-framework.md` after the planning grill re-scoped the series to extract+integrate+full-machinery; this leaf is the journey-canon core, retargeted to `_shared/libraries/`. Note: this canon is the structural source for the 08s blueprint and the 10s R0–R7 reference audit.
- Plan-completeness sweep (5-agent, against the 7r-extract source) folded three must-fold items (G1 hypothesis-with-label operating law; G2 macro↔micro self-similarity thesis — named in 03p scope but previously absent; G3 checkpoint semantic commitment labels) and one nice-to-have (G4 operating-fuel framing).
- Planning synthesis. Merged both independent positions and both rebuttal addendums (incl. the operator-requested round-2 deeper debate) into one decision brief. No operator decision fork. Locked: one flat lift-and-strip canon delivered as a structured spine; order from frontmatter, meaning from prose; explicit machinery-leak token check; five guardrails (named-target stubs, journey-altitude self-similarity, R0 = method intent, two distinct checkpoint kinds, scopes as lenses); three spine-table constraints (R0/prelude in-grid, distinct checkpoint markers, methodology-output column = knowledge-artifact names). Phase stays `P-synth` pending operator approval to begin implementation planning.

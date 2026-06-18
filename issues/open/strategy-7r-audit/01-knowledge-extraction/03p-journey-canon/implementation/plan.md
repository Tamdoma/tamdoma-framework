# Implementation Brief

Parent seed: `issues/open/7r-framework.md`
Series: `issues/open/strategy-7r-audit/`
Phase: `01-knowledge-extraction`
Issue root: `issues/open/strategy-7r-audit/01-knowledge-extraction/03p-journey-canon/`

## Inherited Intent Snapshot

Re-express the engine-format `7r-journey.md` blueprint as portable methodology knowledge — the R0→R7 journey canon — not the substrate doc (02p owns that).

- **Requested change:** Author one flat engine-free canon at `.claude/skills/_shared/libraries/7r-journey-canon.md` that states the 17-phase order, each stage's customer question, the four scopes, the two-kind checkpoint model, the dependency order (incl. report-build fan-in), the category-default thesis, the v1/v2 roadmap, and the operating laws.
- **Execution outcome sought:** A reader reproduces the full journey canon without the blueprint engine; the §7 channel-map cross-reference points at 02p and the persuasion/page-blueprint mechanism points at 01p, both as named forward stubs resolved at 07s.
- **Why this implementation matters now:** This canon is the structural source for the 08s 7R-audit blueprint (Phase Contracts) and the 10s R0–R7 reference audit. It currently exists only as engine skill-bindings plus scattered README fragments.
- **Constraints and exclusions:** No skill-name bindings, no blueprint frontmatter, no handoff/checkpoint enforcement mechanics, no re-extraction of the substrate doc, no live filesystem paths into sibling output docs, no `7r/` grouping subfolder. Enforced by the machinery-leak forbidden-token gate.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means one manually authored flat markdown file matching the `html-artifact-fidelity.md` precedent — no script, no generated-table pipeline, no custom validator, no subfolder.
- **Execution trigger:** The leaf is marked execution-ready (`I-synth → I-ready`) after operator approval of this brief.

## Implementation Scope

One documentation-extraction deliverable: create `.claude/skills/_shared/libraries/7r-journey-canon.md` as a single flat markdown knowledge library, by **lift-and-strip** from the source body prose (carry the methodology faithfully, remove only the four machinery layers, invent nothing the source does not state), re-expressed as a **structured spine** (one 17-phase table as the backbone plus seven derived narrative sections).

Source surfaces (read-only, at `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`):
- `.claude/workspaces/marketing/blueprints/7r-journey.md` — order (frontmatter `phases:` array), meaning (`## Phase Intent`), checkpoints, stage questions, thesis, roadmap, operating laws.
- `.claude/workspaces/marketing/7r-journey/phase-input-map.json` — dependency order and report-build fan-in.

Target surface (write, in this host repo): `.claude/skills/_shared/libraries/7r-journey-canon.md`.

## Non-Goals

- Reading or re-extracting `audience-concept-substrate.md` (02p owns it). The §7 prescription×channel map is a named cross-reference only.
- Skill-name bindings, blueprint frontmatter, handoff/checkpoint enforcement mechanics, phase-contract or skill-coverage tables.
- Authoring the 08s 7R-audit blueprint (machinery) — this leaf supplies the canon it is built from.
- The frame-before-inform persuasion-spine internals and the three-brain page-blueprint mechanism (01p owns them) — cross-link only, no mechanism prose.
- A `7r/` grouping subfolder for the sibling extraction docs — sibling grouping is a series-wide placement decision owned by 07s.
- Any executable surface (script, generated table, validator, separate checklist file) — the gate is a manual scan run against the finished file, not a tool.

## Deliverables

One flat engine-free doc, `.claude/skills/_shared/libraries/7r-journey-canon.md`, matching the `html-artifact-fidelity.md` flat-knowledge shape (`# Title` → `##` reference sections), with these eight sections:

1. **Purpose and boundary** — canon = R0→R7 methodology sequence; blueprint wiring, skill names, handoff enforcement, and phase-contract tables explicitly out of scope.
2. **Canon at a glance** — category-default thesis ("unknown → default choice of the category"), R0 prelude, R1–R7 thresholds, v1-linear journey, v2 R4→R7 skip, v2 R7→R1 flywheel.
3. **17-phase spine table** — the backbone; columns `phase | R-stage | customer threshold question / method intent | scope | checkpoint | methodology output`; built first, with constraints a/b/c realized in-grid (see Ordered Execution Structure).
4. **Checkpoint model** — four R-boundary commitment checkpoints with semantic labels, kept visibly distinct from the fifth report-build commercial-close gate.
5. **Scope-bearing phases** — the four scopes (relatability / resonance / relationship / reliance) as methodology lenses anchored to each phase's customer question, skill-duplication rationale stripped.
6. **Dependency map** — `phase-input-map.json` translated to readable dependency order, preserving report-build's fan-in over the prior-R outputs plus the external pricing catalog.
7. **Operating laws** — R0 autonomy after the client brief; first operator checkpoint is the resonance substrate; operating fuel = relatability + resonance; frame-before-inform (old→limbic, neocortex justifies); hypothesis-with-label for thin/missing intel; phase-order-is-canon (v1 permits no slot skips) without the enforcement wiring.
8. **Cross-reference stubs** — named-target forward stubs to 01p (persuasion doctrine / page-blueprint mechanism) and 02p (substrate §7 prescription×channel map), resolved at 07s; zero live paths.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. One manually authored flat markdown file on the existing flat-knowledge precedent; no parallel placement, no new abstraction, no executable scaffolding.

## Risks

Severity-ordered, merged from both consultant positions; mitigations are bound into the Ordered Execution Structure and the gate.

1. **(High) Machinery leak through the methodology-output / scope columns.** The forbidden-token list catches keys and skill names but not artifact *concepts*; a careless output cell (`parsed-brief.json`, the raw handle `harvest-corpus`) or a scope cell that restates the skill-duplication rationale slips through every grep. The source backtick-renders these handles — `parsed-brief`, `harvest-corpus`, `recon-corpus`, `marketing-health-snapshot` — so they read as plausible cell content. Mitigation: constraint-c (knowledge-artifact names only) for the output column, scope cells phrased as methodology lenses, **plus a dedicated human read of those two columns** on top of the token grep, which is structurally blind here.
2. **(High) Checkpoint flattening.** Collapsing the five `checkpoint: true` rows into one marker erases the commitment-vs-commercial-close distinction and mis-teaches the 08s blueprint. Mitigation: two visually distinct markers in the table (constraint b) **and** a separate Checkpoint Model paragraph for report-build.
3. **(High) The source's pre-existing live `_shared/libraries/resonance-model.md` path is a fidelity trap.** The source body carries a live, resolvable path at `7r-journey.md:71` and `:195`. A faithful lift-and-strip copies it verbatim, and it slips past both ordinary gates — the "stub may not exist yet" rule does not fire (the path *does* resolve), and a machinery-token scan has no `_shared/libraries/` path token. The result plants a live cross-doc dependency that breaks `files_disjoint` and reaches into 01p's owned mechanism. Mitigation: **actively replace** that reference with the 01p named-target stub, and add `_shared/libraries/` and any `.md` path to the gate scan.
4. **(Medium) R0 threshold fabrication.** Blank customer-question cells on the six R0 rows invite a future editor or the 08s/10s consumer to invent customer thresholds for intel phases. Mitigation: literal in-grid value `prelude — method intent (no threshold)` (constraint a).
5. **(Medium) Self-similarity overreach.** Explaining *why* old→limbic→new works pulls in the three-brain page mechanism that 01p owns. Mitigation: assert the shape at journey altitude, one-line cross-link to 01p, no mechanism prose.
6. **(Medium) Dependency drift from memory.** Summarizing the dependency map without re-reading `phase-input-map.json` risks mis-stating report-build's consumed-artifact set. Mitigation: translate the dependency map directly from the file, not from memory; verify the report-build fan-in line specifically (`phase-input-map.json:19`).
7. **(Low) Over-normalization / fidelity drift.** Re-expressing prose into a table risks either hiding real source semantics (R0 is a prelude, R1–R7 are thresholds, R4 is worldview framing, report-build is not an R-boundary commitment) or inventing detail the source never states. Mitigation: lift-and-strip discipline — every canon claim traces to a confirmed `7r-journey.md` / `phase-input-map.json` line; the read-through reproduction test is run against the source.

## Ordered Execution Structure

**Precondition (satisfied by this synthesis).** The stale "Pending planning approval" scaffold is now replaced by this concrete execution brief. No `implement-issue` run begins until the operator marks the leaf execution-ready (`I-synth → I-ready`).

### Step 1 — Pre-write existence check
- [x] Confirm `.claude/skills/_shared/libraries/7r-journey-canon.md` does **not** already exist before writing.

### Step 2 — Spine table first (the backbone)
Author the 17-phase table before any narrative section, so the later sections reuse material already lifted rather than re-reading the source per section.
- [x] Emit all 17 phases in **frontmatter `phases:` order** (the reliable order source), with meaning from `## Phase Intent`, engine-free (`7r-journey.md` frontmatter; `:89-140`).
- [x] Columns: `phase | R-stage | customer threshold question / method intent | scope | checkpoint | methodology output`.
- [x] **Constraint a (R0 in-grid):** the six R0 rows carry the literal value `prelude — method intent (no threshold)` in the question column. No blank cells.
- [x] R1–R7 questions threshold-faithful: R1 "Can I even find you?", R2 "Is this for me?", R3 "Do you understand me?", R4 belief/worldview framing, R5 "Will you be there?", R6 "Can I rely on you?", R7 "Are you THE standard?" (`7r-journey.md:109-137`).
- [x] Scope cells only on r3-relatability / r4-resonance-manifesto / r5-relationship-crm / r6-reliance, phrased as lenses (no duplication rationale).
- [x] **Constraint b (two markers):** `◆ commitment` on r0-substrate / r1-reach / r4-resonance-identity / r7-reality-audit (`7r-journey.md:27,30,44,61`); `▣ commercial close` on report-build (`:139-140`). No single shared mark.
- [x] **Constraint c (knowledge-artifact names only):** the methodology-output column holds reader-named concepts ("parsed brief", "resonance substrate", "manifesto"), never engine output filenames or skill names.

### Step 3 — Derive the narrative sections from the lifted material
- [x] **Canon at a glance:** category-default thesis (`:69`), R0-prelude / R1–R7 framing, v1-linear + v2 skip/flywheel (`:69`).
- [x] **Checkpoint model:** four commitment labels (R0 emotional foundation, R1 reach baseline, R4 worldview, R7 reality/category) from `:87`, plus a separate report-build commercial-close paragraph (`:139-140`).
- [x] **Scope-bearing phases:** four lenses anchored to each customer question; skill-reuse rationale stripped (`:193`).
- [x] **Dependency map:** translate `phase-input-map.json` directly, preserving report-build's fan-in (prior-R outputs + pricing catalog) (`phase-input-map.json:19`).
- [x] **Operating laws:** R0 autonomy after brief / substrate as first checkpoint (`:71,107`), operating fuel (`:71`), frame-before-inform (`:195`), hypothesis-with-label (`:194`), order-is-canon **without** the `current_phase_index` / `phase-sequence` enforcement clause (`:192`).
- [x] **Self-similarity:** assert old→limbic→new at journey altitude; one-line 01p cross-link; no page internals (guardrail 2).
- [x] **Cross-reference stubs:** §7 prescription×channel map → 02p; persuasion / page-blueprint mechanism → 01p; **actively replace** the source's live `_shared/libraries/resonance-model.md` reference (`:71,195`) with the 01p named stub.

### Step 4 — Gate (run last, against the finished file)
- [x] **4a. Enumerated forbidden-token grep — zero matches is the pass condition.** Scan for the literal keys/headings/identifiers: `phases:`, `skill:`, `checkpoint:`, `scope:` (as a YAML key), `## Phase Contracts`, `## Skill Coverage`, `PCC-7RJ` (covers `PCC-7RJ-001..016`), `validate-handoff-schema`, `handoff-schema`, `current_phase_index`, `phase-sequence`, `corrections.md`; and the 15 source skill names: `intel-ingest-brief`, `intel-harvest`, `intel-recon`, `intel-sweep`, `intel-keywords`, `intel-mine-voc`, `test-audit-technical-seo`, `arch-create-ia`, `write-content`, `design-create-design-system`, `write-nurturing-flows`, `arch-crm-model`, `write-pr-backlink-plan`, `test-audit-backlink-portfolio`, `dev-build-report` (`7r-journey.md:155,163-178,192-196,204-218`).
- [x] **4b. Cross-doc path scan.** Zero matches for `_shared/libraries/` and any `.md` path, and zero finalized-heading citations into 01p/02p output docs — only named forward references.
- [x] **4c. Dedicated human read of the output and scope columns** (the token grep cannot see concept-name leaks).
- [x] **4d. Fidelity check:** every canon claim traces to a confirmed `7r-journey.md` / `phase-input-map.json` line.
- [x] **4e. Read-through reproduction test:** a reader rebuilds the 17-phase order, four scopes, two checkpoint kinds, dependencies (incl. report-build fan-in), customer questions, thesis, roadmap, and operating laws without the engine.

### Step 5 — Post-write verification
- [x] Confirm the finished file contains all eight sections with the full order, scopes, checkpoint split, dependency map, roadmap, operating laws, and forward stubs.

## Review Addendum

Pending implementation review.

## Regression Checklist

Documentation extraction, so "regression" = the preservation constraints that protect the series and the engine-free boundary.
- [x] `files_disjoint` preserved: zero live paths or finalized-heading citations into 01p/02p output docs; the source's `resonance-model.md` path is replaced with a stub, not copied.
- [x] Engine-free boundary preserved: the gate (4a/4b) returns zero matches.
- [x] Substrate boundary preserved: `audience-concept-substrate.md` is not re-extracted; §7 is a named stub only.
- [x] Placement boundary preserved: one flat file under `.claude/skills/_shared/libraries/`; no `7r/` subfolder, no `INDEX.md`.
- [x] Semantic fidelity preserved: R0 prelude, R1–R7 thresholds, R4 worldview framing, and report-build's commercial-close (non-commitment) status all survive normalization.

## Rollout Notes

Low risk: a single new knowledge file, no executable surface, no existing file modified. The only outward effect is that 07s, 08s, and 10s gain a citable canon. The gate (Step 4) is the rollout guard; nothing ships until it returns zero matches and the read-through test passes.

## Done Means

The R0→R7 journey canon exists as one flat engine-free doc at `.claude/skills/_shared/libraries/7r-journey-canon.md` (17-phase order, threshold-centered questions, scopes as lenses, two-kind checkpoint model, dependencies incl. report-build fan-in, thesis, roadmap, operating laws), passes the enumerated machinery-leak gate and the cross-doc path scan, cross-links 02p's §7 table and 01p via named forward stubs, and is ready for the 07s coherence pass.

## Grounding Anchors

- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/blueprints/7r-journey.md`
- `D:/Code/Tamdoma/tamdoma-playground/7r-extract/.claude/workspaces/marketing/7r-journey/phase-input-map.json`
- `.claude/skills/_shared/libraries/html-artifact-fidelity.md` (flat-knowledge precedent; confirmed against the live tree this synthesis)
- `.claude/skills/_shared/libraries/` (target landing home; flat docs coexist with code-bearing subfolder libraries `humanizer-contract/`, `humanizer-validator/`)

## Doc/Code Tensions

- **Blueprint vs. canon:** `7r-journey.md` is both engine run-order (machinery) and methodology sequence (knowledge). Resolved: sequence/scopes/checkpoints/dependencies are in scope; skill bindings + frontmatter are machinery (excluded).
- **Live `_shared/libraries/resonance-model.md` path in the source:** the source body carries a resolvable cross-doc path at `:71,195`. Resolved: actively replace with the 01p named stub; do not copy. Added to the gate scan (Step 4b).
- **Checkpoint count divergence:** frontmatter marks five `checkpoint: true` phases; the prose names only four commitment boundaries and frames report-build separately. Resolved: canon carries two distinct checkpoint kinds (constraint b).
- **Flat-knowledge precedent confirmed:** `.claude/skills/_shared/libraries/` holds flat single-file knowledge docs (`html-artifact-fidelity.md`) alongside code-bearing subfolder libraries; the canon takes the flat-file shape. Confirmed against the live tree this synthesis.
- **Source-relative anchors:** the two source anchors resolve under `D:/Code/Tamdoma/tamdoma-playground/7r-extract/`, not this host repo; the target lands in this host repo.
- **Phase name `r0-intel-sweep` embeds an engine skill token:** the source's canonical phase name `r0-intel-sweep` contains the skill name `intel-sweep`, so a verbatim copy both trips the machinery-leak gate (4a, 15-skill-name scan) and carries an engine fingerprint into an engine-free canon. Resolved during implementation: the canon normalizes this one phase identifier to `r0-sweep` — consistent with its sibling R0 phase names (`r0-harvest`, `r0-recon`, `r0-keywords`, `r0-substrate`), which carry no `intel-` prefix. The other 16 phase names are kept verbatim from the source order. Downstream 07s/10s consumers should map canon `r0-sweep` ↔ source `r0-intel-sweep`.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning brief and grounded source surfaces.
- Claude independent implementation position added: build table-first then derive narrative; treat the forbidden-token scan as an enumerated executable gate against the finished file; concentrate review on the three leak channels (output column, scope cells, cross-ref stubs); replace the source's live `resonance-model.md` mechanism path with a named 01p stub.
- Both rebuttal addendums added. No operator decision fork; near-total convergence on shape, sections, columns, gate, and rejected Simpler Alternative.
- Implementation synthesis. Replaced the stale scaffold with this execution brief. Merged Codex's eight-section structured spine, "synthesize the implementation brief before any `implement-issue` run" sequencing, and pre-write existence check with Claude's three gate sharpenings (actively replace the live `_shared/libraries/resonance-model.md` path and scan cross-doc paths; enumerate the forbidden-token list into a runnable zero-match grep; add a dedicated human read of the output/scope columns) and the table-first build order. Host-codebase flat-knowledge precedent re-confirmed against the live tree. Phase advances `I-draft → I-synth`; awaits operator approval to mark execution-ready.
- Implementation pass (Claude). Authored `.claude/skills/_shared/libraries/7r-journey-canon.md` (eight sections, table-first from the frontmatter order, narrative derived from `## Phase Intent`, dependency map translated directly from `phase-input-map.json`) and indexed it in `.claude/docs/reference-index.md`. Actively replaced the source's live `resonance-model.md` path with the 01p named stub. Step 4 gate ran clean: 4a keys + 15-skill-name scan and 4b cross-doc path scan both zero matches (after normalizing the single colliding phase name `r0-intel-sweep` → `r0-sweep`, recorded under Doc/Code Tensions); 4c manual output/scope column read clean; 4d fidelity and 4e read-through reproduction hold. Work done in worktree `journey-canon`.

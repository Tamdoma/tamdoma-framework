# Planning Plan — Planning Grill Gate

## User Intent Snapshot

- **Requested change**: Add a bounded "planning grill" gate to all four global consult-issue variants — `consult-issue` and `tamdoma-consult-issue` in both `.claude/skills/` and `.codex/skills/` — fired only at the head of the initial independent planning position pass, that forces a relentless operator interview until mutual understanding of the planning brief is established before any independent position is written.
- **Outcome sought**: Independent planning positions are written against a clarified, grilled-out understanding of the brief rather than against the raw seed text, so synthesis rounds spend energy resolving real tradeoffs rather than reverse-engineering operator intent. The grill is shaping behavior, not record-leaving behavior: it reshapes the planning brief in place and leaves no extra subheading behind.
- **Why this matters now**: The current planning flow lets independent positions commit interpretations from fuzzy or under-specified briefs. The two consultants then diverge on hidden assumptions, multiplying synthesis rework. The framework already grounds its documentation reading (in the two `tamdoma-*` variants), but lacks the matching operator-intent grounding the source pattern also provides.
- **Constraints and exclusions**: Do most with least lines, least complexity, least mental-model burden. The grill applies to the initial planning position pass only — not to rebuttal addendums, not to synthesis, not to any implementation-phase pass. Existing doc-grounding methodology in the two `tamdoma-*` variants is not to be touched. `issue-series-structure.md` is not in scope.
- **Decision trigger**: Operator approval of the synthesized planning decision promotes this issue into `I-draft` for the implementation-planning round.

## Scope

In scope:

- Edit all four global `consult-issue` skill files to add one new normative `## Planning Grill Gate` section, plus minimal wire-in edits to the existing `## Standard Review Sequence` and `## Output Standard` sections of each file.
- Lock the gate's scope, behavior, shaping format, wire-in points, question-batching parallelism rules, forbidden-pattern guard, and skill-shape parity contract.
- Honor structural parity between the four files modulo each file's variant-specific surrounding text (Codex/Claude ordering; Tamdoma framework-anchor wrapper).

Out of scope:

- Any edit to `issue-series-structure.md`.
- Any change to the existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` sections of the two `tamdoma-*` variants.
- Any rebuttal-phase, synthesis-phase, attach-flow-non-initial, or implementation-phase grill behavior.
- Any cross-agent grill coordination, parallel sub-topic grills, separate grill files, or design-tree walking.
- Any change to the consultant file template (`# Position` / `# Recommended Direction` / `# Risks` / `# Simpler Alternative` / `# Checklist` / `## Rebuttal Addendum` / `## Addendum Log`).
- Any change to the seed-issue file at `issues/P-draft-<slug>.md`; it stays a transient pre-planning source artifact.

## Non-Goals

- Do not introduce a new file, new subheading, separate `grill.md`, or `## Mutual Understanding` block. The grill's only durable artifact is the sharpened brief itself.
- Do not introduce a fixed round count, sequential single-question API, per-question gating loop, or design-tree walking.
- Do not force the gate to fire on clean briefs; zero-question-batch termination is a valid run.
- Do not extend the gate to rebuttal addendums, synthesis passes, attach-flow non-initial passes, or any implementation-phase pass.

## Deliverables

- One new `## Planning Grill Gate` section added to each of the four target SKILL.md files.
- One amended `## Standard Review Sequence` section per file, wiring the gate ahead of step 1 (initial Codex pass) and step 2 (initial Claude pass), gated to initial planning position writing only.
- One amended `## Output Standard` per file, listing the new `planning grill pass` operation label.
- No other file content touched.

## Inputs Reviewed

- Imported seed: `issues/P-draft-planning-grill-gate.md` (full report). Source material for this brief.
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` (base Claude consult-issue, target file 1 of 4).
- `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` (Tamdoma Claude consult-issue, target file 2 of 4).
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` (base Codex consult-issue, target file 3 of 4).
- `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` (Tamdoma Codex consult-issue, target file 4 of 4).
- `.claude/docs/reference-index.md` — framework reference map; confirmed the four target SKILL.md files are not indexed under the framework checkout's `.claude/skills/` table (they live in user-global skill folders).
- `.claude/workflow/orchestrator.md` — confirmed the framework checkout has activation markers for the Tamdoma variant of this skill.
- `issue-series-structure.md` — confirmed the four parallel structurally-identical file edits qualify as one parallel batch under the existing parallelization rules; confirmed no structural-reference edits are needed.

## Findings

### F1. Doc-grounding "already implemented" only in the two Tamdoma variants

The seed report claims (line 7) that the four consult-issue variants already encode "the existing `grill-with-docs`-derived doc-grounding pass already implemented in the four skills." On inspection, only the two `tamdoma-*` variants carry an explicit `## Framework Context Anchor` block citing `grill-with-docs`. The two base variants (`.claude/skills/consult-issue/SKILL.md` and `.codex/skills/consult-issue/SKILL.md`) only carry the generic host-codebase-grounding paragraph at the top of `## Standard Review Sequence`. This is a real divergence between the seed's claim and the live surfaces, and it affects what "skill-shape parity" means for the gate.

### F2. The four target files live outside the framework checkout

Per `reference-index.md`, the framework's owned skills table covers `.claude/skills/admin-*` through `.claude/skills/_template/`. The four target SKILL.md files (user-global `.claude/skills/consult-issue/`, `.claude/skills/tamdoma-consult-issue/`, `.codex/skills/consult-issue/`, `.codex/skills/tamdoma-consult-issue/`) are not listed in the framework's index. The implementation phase must touch user-global paths outside the framework checkout, and the standard `tamdoma-implement-issue` `Related Docs` discipline cannot apply because these files have no `Related Docs` row.

### F3. The seed asserts in-place mutation of `planning/plan.md` by the consultant during the grill

The seed says (line 24) "Answers integrate directly into the planning brief in place — sharpening scope, decision triggers, acceptance criteria, and non-goals inside the brief's existing sections." Today's consult-issue contract reserves `plan.md` mutation for the synthesis pass; the initial Codex and Claude passes write only to `codex.md` and `claude.md`. The grill thus opens a new edit lane: consultants edit `plan.md` during initial passes. This is a real new behavior, even if scoped to the grill turn and even if the existing `## Plan Editing Rule` already mandates integration-into-existing-sections rather than additive prose.

### F4. Both consultants run the grill, sequentially

The seed says (line 19) "At the head of each consultant's initial planning position pass, the consultant runs a bounded grill round against the operator." Read literally, both Codex and Claude run their own grill — Codex first, then Claude. The intended self-limiting behavior is that after Codex's grill has sharpened the brief, Claude's grill finds no remaining material fuzz and terminates after zero question batches. But this depends on the first grill being thorough enough and the second consultant's fuzz sensors aligning with the first's. The seed does not directly address this ordering or the protection against double-burdening the operator.

### F5. Termination is self-attested by the consultant

The seed says (line 22) "Terminates when the consultant self-declares no remaining material fuzz; operator can short-circuit at any time." This is a self-attestation termination contract: the consultant decides when fuzz is resolved. There is no objective bar. The risk is that consultants under-grill (declare done too quickly to avoid burdening the operator) or over-grill (chase every soft term as fuzz). The operator-override is the only backstop.

### F6. Fast-path skip mechanism is named but not specified

The seed says (line 65) "Does not fire when the operator explicitly asks for a fast-path skip (e.g., trivial issues, doc-only edits)." It does not specify how the operator signals this skip. Today no fast-path skip grammar exists in the four target skills, so the gate would need to either define one or rely on operator natural-language at invocation time.

### F7. Locked Text Fragments / Forbidden-term scan list referenced but not yet read

The Tamdoma variant references `## Locked Text Fragments`, `### Forbidden-term scan list` for the full forbidden-term enforcement (line 18 of the `.codex/skills/tamdoma-consult-issue/SKILL.md` framework-context-anchor block). I did not locate a separate `Locked Text Fragments` section inside the target files during this pass; the reference appears to point at content the seed itself plans to define. The gate's forbidden-pattern guard text needs to be self-contained or explicitly tie into a fragment list that exists.

## Decision Framing

The seed's recommended direction is sound in shape: adding an operator-intent grounding gate to mirror the docs-first grounding already present in the two Tamdoma variants is a clean parity move. The fuzz to resolve before implementation is concentrated in five places:

- **D1. Ordering question**: Both consultants grill (per literal reading of the seed) OR only the first initial-pass consultant grills and the second inherits? Tradeoff: dual grill catches more fuzz but risks double-burden; single grill is simpler but loses the second consultant's fuzz-sensor perspective.
- **D2. Plan.md edit lane**: Do we explicitly authorize consultant edits to `plan.md` during the grill turn (new lane), or does the consultant write proposed sharpenings into its own file and let synthesis fold them in (no new lane, but loses in-place sharpening)? The seed wants in-place sharpening; we should ratify the new lane explicitly to avoid an implicit contract break.
- **D3. Base-variant parity wording**: The two base variants have no `## Framework Context Anchor` block. The gate's parity sentence "after doc-grounding completes, the consultant scans the phase brief" cannot apply verbatim in base variants. For base variants, the gate's "after grounding" trigger reduces to "after the consultant has read the phase brief."
- **D4. Termination guardrail**: Keep the seed's pure self-attestation, or add a one-line cap (e.g., "consultant must surface fuzz at least once when any of `<list>` appears unresolved")? Self-attestation only is the seed's stated direction; we should respect it unless the rebuttal round surfaces a better bar.
- **D5. Fast-path skip grammar**: Define a specific signal (e.g., operator says "skip the grill" or "go straight to position") or rely on operator natural-language? The cheaper option is operator natural-language, since the consultant already interprets operator messages.

The forks for synthesis are D1, D2, and (lesser) D4. D3 and D5 are settle-on-default-and-document calls.

## Detailed Checklist

### Workstream A — Lock the gate behavior contract

- [ ] Confirm gate scope: initial planning position pass only (Codex pass + Claude pass); does not fire on rebuttal, synthesis, attach-flow non-initial passes, implementation-phase passes.
- [ ] Decide D1 — both consultants grill, or only the first.
- [ ] Decide D2 — explicitly authorize consultant edits to `plan.md` during the grill turn, with a one-line plan-editing-rule exception or footnote.
- [ ] Decide D3 — base-variant parity wording for the gate's "after grounding" trigger.
- [ ] Decide D4 — termination contract: pure self-attestation OR self-attestation plus a minimum-fuzz-surfacing nudge.
- [ ] Decide D5 — fast-path skip grammar (operator natural-language OR explicit signal phrase).
- [ ] Lock the standard question-category set (proposed: scope, contracts/decision triggers, acceptance/termination, rollout/risk, non-goals).
- [ ] Lock the gate's "no new subheading" rule across `plan.md`, `claude.md`, `codex.md`, and the seed file.

### Workstream B — Wire-in points per file

- [ ] In each file's `## Standard Review Sequence`, insert a "Planning grill pass" step ahead of step 1 (Initial Codex pass), gated to initial planning position writing only.
- [ ] In each file's `## Standard Review Sequence`, insert the same gate ahead of step 2 (Initial Claude pass), gated to initial planning position writing only. (If D1 lands on first-only, the second wire-in becomes "inherits sharpened brief; no second grill.")
- [ ] In each file's `## Output Standard`, add the operation label `planning grill pass` to the labels list.
- [ ] Verify no other section requires structural edits in any file.

### Workstream C — Per-file authoring conventions

- [ ] In `.claude/skills/consult-issue/SKILL.md` (base, Claude-first ordering): use Claude-first wording in the gate, no framework-anchor wrapping.
- [ ] In `.claude/skills/tamdoma-consult-issue/SKILL.md` (Tamdoma, Claude-first ordering): use Claude-first wording, place the gate after the existing framework-anchor surfaces, no edit to the anchor surfaces.
- [ ] In `.codex/skills/consult-issue/SKILL.md` (base, Codex-first ordering): use Codex-first wording in the gate, no framework-anchor wrapping.
- [ ] In `.codex/skills/tamdoma-consult-issue/SKILL.md` (Tamdoma, Codex-first ordering): use Codex-first wording, place the gate after the existing framework-anchor surfaces, no edit to the anchor surfaces.

### Workstream D — Preservation and forbidden-pattern guard

- [ ] Do not modify any line of the existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` sections in either Tamdoma variant.
- [ ] Do not introduce sequential single-question API behavior, per-question gating, or design-tree walking; the only in-grill parallelism is question batching by category within a single turn.
- [ ] Do not introduce a new file, new subheading, or new capture block anywhere; the grill's only durable artifact is the sharpened brief.
- [ ] Do not modify `issue-series-structure.md`.

### Workstream E — Verification

- [ ] Verify aggregate edit cost stays minimal: at most one new section plus two small amendments per file.
- [ ] Verify all four edits are structurally identical in shape modulo ordering and Tamdoma wrapping.
- [ ] Verify the consultant file template is unchanged.
- [ ] Verify the seed-issue file at `issues/P-draft-planning-grill-gate.md` is unmodified by the implementation phase.

## Acceptance Criteria

- Each of the four target SKILL.md files contains a new `## Planning Grill Gate` section that defines: when the gate fires, what it does, how operator answers integrate into the brief in place, how it terminates, and what is explicitly excluded.
- Each file's `## Standard Review Sequence` is amended so the initial Codex pass and initial Claude pass each include the grill pass as a prerequisite step, gated to initial planning position writing only.
- Each file's `## Output Standard` lists the new operation label `planning grill pass`. The consultant file template is unchanged.
- No new subheading is introduced anywhere — not in `planning/plan.md`, not in the consultant file. The grill's only durable footprint is the sharpened brief.
- The gate fires only for initial planning positions; rebuttal, synthesis, and all implementation-phase passes are untouched.
- The existing `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` sections of the two Tamdoma variants are not modified.
- `issue-series-structure.md` is not modified.
- The four edits are structurally identical in shape and qualify as a single parallel batch under `issue-series-structure.md`'s parallelization rules.
- Aggregate edit cost stays minimal: at most one new section plus two small amendments per file.

## Done Means

The planning phase is done when (a) both consultant files contain substantive independent positions plus substantive rebuttal addendums, (b) synthesis has resolved D1, D2, D3, D4, and D5 with reasoned merged decisions, and (c) the operator has approved the synthesized plan, advancing the issue root to `I-draft`.

## Framework Anchors

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree; the four target SKILL.md files live in user-global skill folders and were read as evidence rather than as framework anchors.

### Documentation

- `.claude/docs/reference-index.md` — confirmed the four consult-issue variants are user-global and not indexed under the framework's `.claude/skills/` table. Confirmed the docs index governs how this seed is promoted via `consult-issue`.

### Workflow

- `.claude/workflow/orchestrator.md` — confirmed the dual-consult lifecycle prefix model and that planning-phase grounding is owned by the consultant skills, not the orchestrator. Confirmed activation markers are present in the framework checkout.

### Principles

- None directly consulted. Grill behavior is methodology, not category-principle.

### Root Artifacts

- `issue-series-structure.md` — confirmed the four parallel structurally-identical edits across four disjoint files qualify as one parallel batch under the existing parallelization rules. Confirmed no structural-reference edits are needed for the grill itself.

## Doc/Code Tensions

- **T1. Seed claims doc-grounding "already implemented in the four skills"; live surfaces show it only in two**: The seed report (line 7) states "the framework already grounds its documentation reading (per the existing `grill-with-docs`-derived doc-grounding pass already implemented in the four skills)." Inspection of the four target SKILL.md files shows the `## Framework Context Anchor` block (the doc-grounding surface) is present only in the two `tamdoma-*` variants, not in the two base variants. Resolution: the gate's "after doc-grounding completes" trigger applies verbatim only in the Tamdoma variants; in the base variants the trigger reduces to "after the consultant has read the phase brief." Recorded here in the same pass the divergence was discovered.
- **T2. Seed asserts in-place `plan.md` mutation during initial passes; current `## Plan Editing Rule` and `## Synthesis Rule` reserve `plan.md` mutation for synthesis**: The seed (line 24, line 78) wants the grill to sharpen `plan.md` in place during the initial pass. The four target SKILL.md files today route `plan.md` mutation through the synthesis pass; the initial Codex and Claude passes write only to their owned consultant files. Resolution proposal: the `## Planning Grill Gate` section explicitly authorizes a narrow `plan.md` edit lane for the grill turn, scoped to in-place sharpening of existing sections (no new sections, no new subheadings), and the existing `## Plan Editing Rule` integration-into-existing-sections rule continues to apply. To be locked at synthesis (D2).

## Addendum Log

- 2026-05-20 — Imported seed `issues/P-draft-planning-grill-gate.md` into this planning brief via `tamdoma-consult-issue` portable seed import flow. Carried forward the seed's user intent, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, acceptance criteria, and constraints. Added Tamdoma framework anchors and doc/code tensions T1 and T2. Identified five decision forks D1–D5 for synthesis to resolve.

# Seeded Framework Issue

## User Intent Snapshot

- Requested change: Add a bounded "planning grill" gate to all four global consult-issue variants (`consult-issue` and `tamdoma-consult-issue` in both `.claude/skills/` and `.codex/skills/`), fired only at the head of the initial independent planning position pass, that forces a relentless operator interview until mutual understanding of the planning brief is established before any independent position is written.
- Outcome sought: Independent planning positions are written against a clarified, grilled-out understanding of the brief rather than against the raw seed text, so synthesis rounds spend energy resolving real tradeoffs rather than reverse-engineering operator intent. The grill is a shaping behavior, not a record-leaving one: it reshapes the planning brief in place and leaves no extra subheading behind.
- Why this matters now: The current planning flow lets independent positions commit interpretations from fuzzy or under-specified briefs. The two consultants then diverge on hidden assumptions, multiplying synthesis rework. The framework already grounds its documentation reading (per the existing `grill-with-docs`-derived doc-grounding pass already implemented in the four skills), but lacks the matching operator-intent grounding the source pattern also provides.
- Constraints and exclusions: Do most with least lines, least complexity, least mental-model burden. The grill applies to the initial planning position pass only — not to rebuttal addendums, not to synthesis, not to any implementation-phase pass. The existing doc-grounding methodology in the four skills is not to be touched.
- Decision trigger: Operator approval of the recommended direction promotes this seed into a full series via `consult-issue`.

## Observed Symptom

During the initial independent planning position pass (step 1 "Initial Codex pass" and step 2 "Initial Claude pass" in each consult-issue variant's `## Standard Review Sequence`), each consultant reads the phase brief, then writes its independent position directly. There is no structural step between "read the brief" and "commit a position" that forces the consultant to surface and resolve ambiguity, fuzzy language, hidden assumptions, missing decision triggers, or under-specified scope boundaries with the operator.

The two consultants then write divergent positions whose differences are not real tradeoffs but interpretation drift on the underlying intent. Synthesis must then reverse-engineer what the operator actually wanted before it can adjudicate the real forks.

## Expected Behavior

At the head of each consultant's initial planning position pass, the consultant runs a bounded grill round against the operator:

- Question batches grouped by category in one turn (not one-question-at-a-time).
- Targeted at the smallest material fuzz visible in the phase brief after doc-grounding has already run.
- Terminates when the consultant self-declares no remaining material fuzz; operator can short-circuit at any time.
- The grill is shaping behavior, not record-leaving behavior. Answers integrate directly into the planning brief in place — sharpening scope, decision triggers, acceptance criteria, and non-goals inside the brief's existing sections. No new subheading is added to `planning/plan.md` or to the consultant file.

Independent positions are then written against the in-place-sharpened brief, not against the raw seed text.

## Violated Framework Intent

The four consult-issue variants already encode a docs-first grounding methodology adapted from `grill-with-docs` to ensure the consultant reads the right material before drafting. They omit the matching half of the same source pattern: forcing mutual understanding with the human operator before drafting commits an interpretation.

Framework intent: independent positions sit on a grounded foundation. Doc grounding alone is half the foundation. Operator-intent grounding is the other half. The four skills currently guarantee only the first half.

## Why This Is Framework-Owned

The defect lives in the four global skill files that govern dual-consult planning across every consumer project. No consumer-app change can install this gate; the gate is a framework methodology contract. The consult-issue lifecycle prefix `P-draft` (planning-draft) and the `## Standard Review Sequence` ordering both live in the framework's owned skill files.

## Broken Systemic Contract

The `## Standard Review Sequence` in each consult-issue variant claims that the initial independent position pass is a clean read-then-write. The claim is true in mechanics but unsafe in practice: the read step does not gate on a clarified brief. The contract should be: read brief, ground in docs, ground in operator intent, then write.

The current contract also leaves implicit who owns operator-intent grounding. The default behavior is "consultant assumes the brief is clear enough". This defaults to silent interpretation drift.

## Scope Of The Framework Problem

Four files require parallel structural edits:

- `.claude/skills/consult-issue/SKILL.md`
- `.claude/skills/tamdoma-consult-issue/SKILL.md`
- `.codex/skills/consult-issue/SKILL.md`
- `.codex/skills/tamdoma-consult-issue/SKILL.md`

All four edits introduce the same gate concept and same capture format. The four edits are disjoint by file but functionally identical in shape, so they qualify as a parallel batch under `issue-series-structure.md`'s parallelization rules.

`issue-series-structure.md` itself is **not** in scope for this seed. The grill gate is a consult-issue planning behavior, not a structural series concern. When the grill concludes that the work is large enough to warrant a multi-folder series, it triggers the existing series-split pattern that `issue-series-structure.md` already defines; the structural reference does not need to learn about the grill.

## Recommended Direction

Add one new normative section to each of the four skills, named `## Planning Grill Gate`. Edit the existing `## Standard Review Sequence` and `## Output Standard` sections minimally to wire the gate in.

### Gate scope

- Fires once, at the head of each initial planning position pass, before any read-write loop on the independent position.
- Does not fire during planning rebuttal, planning synthesis, any implementation-phase pass, or any attach-flow update that is not an initial planning position write.
- Does not fire when the operator explicitly asks for a fast-path skip (e.g., trivial issues, doc-only edits).

### Gate behavior

- After doc-grounding completes, the consultant scans the phase brief and surfaces material fuzz: ambiguous scope, unspecified decision triggers, fuzzy terminology, hidden assumptions, missing acceptance criteria, unclear non-goals.
- Questions are emitted in batches grouped by category within a single turn (scope, contracts, termination, rollout, etc.). The consultant does not gate the operator on one question at a time.
- The operator answers the batch. The consultant updates its working understanding and either emits the next batch (next category) or declares the grill complete.
- Termination: the consultant self-declares no remaining material fuzz; operator can override with an explicit "proceed" / "enough" at any time.
- Bounded by intent, not by a fixed round count. A clean brief may terminate after zero question batches. A fuzzy brief may run multiple batched rounds.

### Shaping format

- The grill leaves no new subheading behind. It is a transient behavior whose only durable artifact is the sharpened brief itself.
- Operator answers integrate in place into the existing sections of `planning/plan.md` — scope, decision triggers, acceptance criteria, non-goals, constraints — sharpening whichever sections the fuzz touched.
- The independent position is then written into the consultant file using the existing `# Position` / `# Recommended Direction` / etc. structure. The shaping work shows up in the sharpness of the position, not in a parallel capture block.
- The seed-issue file (`issues/P-draft-<slug>.md`) is itself transient: it is pre-planning source material that `consult-issue` digests into `planning/plan.md`. The grill operates on the digested brief, not on the seed.

### Wire-in points

- `## Standard Review Sequence`: insert a "Planning grill pass" step ahead of step 1 (Initial Codex pass) and step 2 (Initial Claude pass), gated to initial planning only.
- `## Output Standard`: add a new operation label `planning grill pass` for the shaping turn. No structural changes to the consultant file template.
- No other section requires structural edits.

### Question-batching parallelism

Question batches are the only in-grill parallelism. Cross-agent parallel grilling, parallel sub-topic grills, separate grill files, and design-tree walking are all out of scope. Issue-level parallelism (splitting a complex issue across phase subfolders) remains owned by `issue-series-structure.md` and is unchanged.

### Forbidden-pattern guard

The source `grill-with-docs` pattern's forced sequential single-question API, its per-question gating loops, and its design-tree walking are explicitly excluded. The gate uses category-batched questions and a single self-declared termination check.

### Skill-shape parity

The four skills must carry the same gate behavior. Tamdoma variants additionally honor their existing framework anchor map (no change to that wiring). All four files receive structurally identical edits modulo each file's existing variant-specific surrounding text.

## Acceptance Criteria

- Each of the four target SKILL.md files contains a new `## Planning Grill Gate` section that defines: when the gate fires, what it does, how operator answers integrate into the brief in place, how it terminates, and what is explicitly excluded.
- Each file's `## Standard Review Sequence` is amended so the initial Codex pass and initial Claude pass each include the grill pass as a prerequisite step, gated to initial planning position writing only.
- Each file's `## Output Standard` lists the new operation label `planning grill pass`. The consultant file template (`# Position` / `# Recommended Direction` / `# Risks` / `# Simpler Alternative` / `# Checklist` / `## Rebuttal Addendum` / `## Addendum Log`) is unchanged.
- No new subheading is introduced anywhere — not in `planning/plan.md`, not in the consultant file. The grill's only durable footprint is the sharpened brief.
- The gate fires only for initial planning positions; rebuttal, synthesis, and all implementation-phase passes are untouched.
- The existing doc-grounding methodology in the four skills is not modified.
- `issue-series-structure.md` is not modified.
- The four edits are structurally identical in shape and qualify as a single parallel batch under `issue-series-structure.md`'s parallelization rules.
- Aggregate edit cost stays minimal: at most one new section plus two small amendments per file.

## Constraints And Exclusions

- Do not introduce a new file or new subheading for grill capture. The grill is shaping behavior; its only durable footprint is the sharpened brief.
- Do not introduce a separate `grill.md`, a `## Mutual Understanding` block, or any other parallel capture surface.
- Treat the seed-issue file as transient pre-planning input. The grill operates on the digested `planning/plan.md`, not on the seed.
- Do not extend the gate to rebuttal, synthesis, attach-flow non-initial passes, or any implementation-phase pass.
- Do not introduce a fixed round count, design-tree walking, sequential single-question API, or per-question gating.
- Do not modify the doc-grounding methodology already implemented in the four skills.
- Do not modify `issue-series-structure.md`.
- Do not introduce cross-agent or cross-issue parallelism in the grill itself; question batching by category within a turn is the only in-grill parallelism.
- Avoid normative wording that would force the gate to fire on clean briefs; the gate may terminate after zero question batches when no material fuzz exists.
- Keep the edit minimal: prefer reshaping existing sentences over stacking new prose. The gate is conceptually one section plus two small amendments.

## Sanitized Evidence Summary

- The four consult-issue variants currently encode a docs-first grounding pass derived from the published `grill-with-docs` pattern, but omit the source pattern's matching operator-intent grounding step.
- The current `## Standard Review Sequence` lets initial independent positions commit interpretations of the phase brief before fuzzy intent is reconciled with the operator, causing interpretation drift between Claude and Codex independent positions that synthesis must then untangle.
- The operator's stated goal is to add the missing half of the source pattern, scoped exclusively to the initial planning position pass, with minimal lines of additional methodology and minimal mental-model burden.
- Per `issue-series-structure.md`, four parallel structurally-identical edits across four disjoint files qualify as one parallel batch; this issue is a natural fit for that pattern but does not itself change the structural reference.

## Framework Context Anchors

### Documentation

- `.claude/docs/reference-index.md` — confirmed the four consult-issue skills are user-global and not indexed under the framework's own `.claude/skills/` table; the framework's docs index covers the framework checkout, not the user-global skill folders. The reference index nonetheless governs how this seed will be promoted to a full issue under `consult-issue`.

### Workflow

- `.claude/workflow/orchestrator.md` — confirmed the dual-consult lifecycle prefix model and that planning-phase grounding is owned by the consultant skills, not the orchestrator.

### Root Artifacts

- `issue-series-structure.md` — confirmed the four parallel structurally-identical edits qualify as one parallel batch under the existing parallelization rules; confirmed no structural-reference edits are needed for the grill itself.

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree; the four target skills live in user-global `.claude/skills/` and `.codex/skills/` and were inspected as evidence rather than as framework anchors.

### Principles

- None directly consulted. Grill behavior is methodology, not category-principle.

## Doc/Code Tensions

None observed. The framework docs do not currently claim that consult-issue performs operator-intent grounding, so there is no doc-vs-code drift; this seed proposes adding a behavior the docs are silent on rather than reconciling a documented-vs-actual mismatch.

My last operation: seed report write
Next step: Run `consult-issue` against `issues/P-draft-planning-grill-gate.md` to convert this seed into the full planning-phase issue series.
Grounding: .claude/docs/reference-index.md, .claude/workflow/orchestrator.md

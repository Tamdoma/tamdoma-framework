# Planning Plan — Seed Grill Gate

## User Intent Snapshot

- **Requested change**: Add a bounded "seed grill" gate to all four global seed-issue variants (`seed-issue` and `tamdoma-seed-issue` in both `.claude/skills/` and `.codex/skills/`), fired at the head of the seed-write pass, that forces a relentless operator interview until mutual understanding of the underlying problem is established before the portable seed report is written.
- **Outcome sought**: Seed reports describe the framework defect against an interview-clarified upstream problem definition, so downstream `consult-issue` planning starts from a sharpened symptom / expected-behavior / violated-framework-intent triple rather than reverse-engineering operator intent from a fuzzy bug statement.
- **Why this matters now**: The four seed-issue variants currently jump from "read the user's bug statement" to "write the report." There is no structural step between intake and reframe that pressure-tests whether the LLM has actually understood the operator's underlying problem. The companion seed `P-draft-planning-grill-gate.md` adds the matching operator-intent grounding step one lifecycle later (at the consult-issue planning boundary); this issue adds the matching step at the seed-issue authoring boundary, so the seed report itself is a grounded artifact rather than a polished restatement of an unclarified bug.
- **Constraints and exclusions**: Do most with least lines, least complexity, least mental-model burden. The grill applies to the seed-write pass only. Existing docs-grounding methodology in the two tamdoma variants is not to be touched. The grill is scoped exclusively to the upstream problem-definition sections and must not drift into solution-shaping. The companion `P-draft-planning-grill-gate` surface (the four consult-issue files) is not in scope.
- **Decision trigger**: Operator approval of the synthesized recommended direction promotes this issue from `P-synth` to `I-draft` for the implementation phase.

## Scope

Four user-global skill files receive the same structural edit:

- `~/.claude/skills/seed-issue/SKILL.md`
- `~/.claude/skills/tamdoma-seed-issue/SKILL.md`
- `~/.codex/skills/seed-issue/SKILL.md`
- `~/.codex/skills/tamdoma-seed-issue/SKILL.md`

Per-file edit shape:

1. Add a new normative section `## Seed Grill Gate`.
2. Amend `## Workflow` to insert a single new step ("Seed grill pass") between current step 2 and current step 3; renumber existing steps 3–6 to 4–7.
3. No other structural edits.

## Non-Goals

- Do not modify `## Report Structure`. The seed report's section list is unchanged; capture is transient.
- Do not modify `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, or `## Handoff To Consult Issue`.
- Do not modify `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` in the two tamdoma variants.
- Do not modify any consult-issue file. The companion `P-draft-planning-grill-gate` surface is disjoint by file and out of scope.
- Do not modify `issue-series-structure.md`.
- Do not introduce a `## Mutual Understanding` section, a `## Grill Capture` section, a `grill.md` file, or any other new section or artifact for grill capture.
- Do not extend the grill into `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`. The grill is problem-definition only, not solution-shaping.
- Do not add a user-confirmation gate. Termination is self-declared by the seed-writer with operator short-circuit.
- Do not suppress the gate under Auto Mode.
- Do not introduce a fixed minimum round count, forced sequential single-question API, per-question gating, or design-tree walking.

## Deliverables

- Four edited SKILL.md files, structurally identical in shape, each carrying the new `## Seed Grill Gate` section and the amended `## Workflow`.
- A short addendum log entry on this plan recording the imported seed report path and the planning-phase decision when synthesis lands.

## Inputs Reviewed

- `issues/P-draft-seed-grill-gate.md` (the imported portable seed report; digested into this plan).
- `issues/P-draft-planning-grill-gate.md` (companion sibling seed; structural parallel at one lifecycle later).
- `~/.claude/skills/seed-issue/SKILL.md` (base variant, target file 1 of 4).
- `~/.claude/skills/tamdoma-seed-issue/SKILL.md` (tamdoma variant, target file 2 of 4).
- `~/.codex/skills/seed-issue/SKILL.md` (existence confirmed; not yet read in full).
- `~/.codex/skills/tamdoma-seed-issue/SKILL.md` (existence confirmed; not yet read in full).
- `.claude/docs/reference-index.md` (lookup map; confirmed user-global skills are not framework-indexed).
- `.claude/workflow/orchestrator.md` (lifecycle prefix grounding).

## Findings

- The four seed-issue variants currently route from `## Workflow` step 1 ("Read the user's bug statement first") to step 2 ("Inspect only the local context...") to step 3 ("Identify the smallest framework contract... that failed") with no structural step that forces the seed-writer to surface and resolve material fuzz in the operator's underlying problem definition before committing to a framework-level reframe.
- The base seed-issue and tamdoma-seed-issue variants share the same `## Workflow` ordering. The tamdoma variant additionally runs `## Framework Context Anchor` docs-grounding work before the `## Workflow` body executes. The seed grill gate must sit after that docs-grounding work where it exists, and at the head of the seed-write pass where it does not — i.e., the wire-in point is the same workflow position in both variants.
- The companion `P-draft-planning-grill-gate.md` establishes the same docs-grounding-plus-operator-grounding pattern at the consult-issue planning boundary. The two seeds are structural parallels across two disjoint surfaces (seed-issue authoring vs consult-issue planning). The forbidden-pattern guard wording must remain consistent across both companion issues so the framework's `grill-with-docs` source-pattern exclusion list reads identically wherever it appears.
- The four target skills live in user-global `~/.claude/skills/` and `~/.codex/skills/` trees, not in the framework checkout's own `.claude/skills/` table. The framework's `reference-index.md` does not index them. The fix is nonetheless framework-owned because the methodology contract lives in framework-distributed user-global skill files; no consumer-app change can install the gate.
- Capture is transient by design. The existing upstream problem-definition sections (`## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, `## Broken Systemic Contract`) are the durable capture surface — they are written from the grilled-out understanding and implicitly encode the operator's clarifications.

## Decision Framing

Two open decision questions for synthesis:

1. **Wire-in point precision in tamdoma variants** — In the tamdoma variants, `## Framework Context Anchor` docs-grounding runs as a preamble to `## Workflow`. Should the new "Seed grill pass" step be wired in between current step 2 and current step 3 of `## Workflow` (same position as base variants), or should the gate language explicitly call out that docs-grounding always runs first in the tamdoma variants? Recommended default: same position as base variants, with one sentence inside the new `## Seed Grill Gate` section noting that docs-grounding (where present in the variant) runs before the gate fires. This keeps the four edits structurally identical.
2. **Forbidden-pattern guard wording parity** — The seed states the forbidden-pattern guard must match the companion `P-draft-planning-grill-gate.md`. The companion seed's guard text is short and lives inside its own `### Forbidden-pattern guard` subsection. The decision is whether to literally copy-paste the wording across the two seeds (lockstep), or to paraphrase in a way that preserves the exclusion list. Recommended default: literal copy-paste of the exclusion list, with a one-line citation back to the companion source pattern so future drift is detectable.

## Detailed Checklist

### Workstream A: Per-file structural edit (four parallel disjoint edits)

For each of the four target files:

- [ ] Locate the existing `## Workflow` block and its numbered list.
- [ ] Insert a new step 3 titled "Seed grill pass." between current step 2 ("Inspect only the local context...") and current step 3 ("Identify the smallest framework contract...").
- [ ] Renumber existing steps 3–6 to 4–7 with no other text changes.
- [ ] Add a new top-level section `## Seed Grill Gate` after `## Workflow` and before `## Report Structure`.
- [ ] Populate `## Seed Grill Gate` with the five canonical subsections: `### Gate scope`, `### Gate behavior`, `### Auto Mode interaction`, `### Capture format`, `### Forbidden-pattern guard`.

### Workstream B: `## Seed Grill Gate` content (uniform across all four files)

- [ ] **Gate scope**: fires once at the head of the seed-write pass, after any variant-specific pre-write scaffolding (docs-grounding in tamdoma variants; nothing in base variants) and before the framework-level reframe and report write; operates exclusively against the upstream problem-definition sections (`## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, `## Broken Systemic Contract`); does not enter `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`; does not fire when the operator explicitly asks for a fast-path skip.
- [ ] **Gate behavior**: seed-writer scans the bug statement plus any docs-grounding context and surfaces material fuzz across the upstream facets (ambiguous symptom, vague expected behavior, under-specified violated framework intent, conflated framework-vs-app ownership signal, unclear broken systemic contract, imprecise framework terminology); questions are emitted in batches grouped by upstream facet within a single turn; operator answers the batch; seed-writer updates working understanding and either emits the next batch or declares the grill complete; termination is self-declared by the seed-writer with operator short-circuit available; bounded by intent, not by a fixed round count (zero batches permitted for a clean bug statement, multiple batches permitted for a fuzzy one).
- [ ] **Auto Mode interaction**: gate fires even under Auto Mode (mutual understanding of the problem is the seed-issue skill's core deliverable); Auto Mode still applies to post-grill drafting; the batched-by-facet question shape is intentionally Auto-Mode-friendly.
- [ ] **Capture format**: transient by design; no new section added to the seed report; the existing upstream problem-definition sections are the durable capture surface; the seed-writer does not write a separate `## Mutual Understanding` block and must not echo the raw question-answer transcript into the report.
- [ ] **Forbidden-pattern guard**: literal copy of the exclusion list used in companion `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard` — forced sequential single-question API, per-question gating loops, design-tree walking, fixed minimum round count are all excluded; one-line citation back to the companion source pattern; same wording across all four files.

### Workstream C: Verification

- [ ] All four files diff-cleanly against the per-file edit shape (one new section + one workflow step insertion + four step renumbers).
- [ ] `## Report Structure`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, `## Handoff To Consult Issue` are byte-identical in all four files before and after the edit (except for any embedded reference to numbered workflow steps, if any exist — to be confirmed during implementation).
- [ ] `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format` are byte-identical in the two tamdoma variants before and after the edit.
- [ ] The new `## Seed Grill Gate` section's `### Forbidden-pattern guard` content matches `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard` exclusion list verbatim.
- [ ] A diff across the four target files shows the four `## Seed Grill Gate` sections are structurally identical (modulo trivial whitespace).

## Acceptance Criteria

- Each of the four target SKILL.md files contains a new `## Seed Grill Gate` section that defines: when the gate fires, what upstream facets it covers, how it terminates, how it interacts with Auto Mode, how capture is transient, and what is explicitly excluded.
- Each file's `## Workflow` is amended with a single new step ("Seed grill pass") inserted between current step 2 and current step 3. Existing steps 3–6 are renumbered to 4–7. No other workflow text is rewritten.
- Each file's `## Report Structure` is unchanged. No new sections are added to the seed report.
- Each file's `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, and `## Handoff To Consult Issue` are unchanged.
- In the two tamdoma variants, `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` are unchanged. The existing docs-grounding methodology is preserved verbatim.
- The gate fires only at the seed-write pass and only against the upstream problem-definition sections. `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, and `## Sanitized Evidence Summary` are explicitly out of grill scope across all four files.
- The gate fires even under Auto Mode. The Auto-Mode override is explicitly documented inside the new section in all four files.
- The gate's stop condition is "seed-writer self-declares no remaining material fuzz; operator can short-circuit." No user-confirmation gate is added.
- The forbidden-pattern guard is present in all four files and matches the language used in `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard` verbatim.
- The four edits are structurally identical in shape and qualify as a single parallel batch under `issue-series-structure.md`'s parallelization rules.
- Aggregate edit cost stays minimal: at most one new section plus one small `## Workflow` amendment per file.

## Done Means

- All four target SKILL.md files have been edited and saved.
- Verification checklist (Workstream C) passes.
- The companion `P-draft-planning-grill-gate.md` issue is unaffected by these edits (no consult-issue file touched).
- Implementation-phase consultant files (`implementation/claude.md`, `implementation/codex.md`) and `implementation/plan.md` are synthesized and `I-ready`.

## Framework Anchors

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree. The four target skills live in user-global `~/.claude/skills/` and `~/.codex/skills/` and are inspected as the surface being edited, not as framework grounding anchors. The framework's `reference-index.md` Skills table does not index user-global skill folders.

### Documentation

- `.claude/docs/reference-index.md` — confirmed the framework's docs index governs the framework checkout, not user-global skill folders; reference index governs the canonical promotion path of this seed via `consult-issue`.

### Workflow

- `.claude/workflow/orchestrator.md` — confirmed lifecycle prefix model places this issue at the `P-draft → P-synth → I-draft → I-synth → I-ready → C-ready → D-merge` boundary chain; seed-issue grounding is owned by the seed-issue skills, not the orchestrator.

### Principles

- None directly consulted. Grill behavior is methodology, not a category-principle.

### Root Artifacts

- `issues/P-draft-planning-grill-gate.md` — confirmed structural parallel: same docs-grounding-plus-operator-grounding source pattern, same forbidden-pattern guard, same batched-by-category question shape, same self-declared termination, same parallel-batch shape across four disjoint files. This issue targets the seed-issue surface; the sibling targets the consult-issue surface. The two surfaces are disjoint by file.
- `issues/P-draft-seed-grill-gate.md` — the imported portable seed report. Digested into this plan and recorded here for traceability.

## Doc/Code Tensions

None observed during the planning grounding pass. The framework docs do not currently claim that seed-issue performs operator-intent grounding, so there is no documented-vs-actual mismatch; this issue proposes adding a behavior the framework docs are silent on.

## Addendum Log

- Initial seed import from `issues/P-draft-seed-grill-gate.md` digested into this plan. No further addenda yet.

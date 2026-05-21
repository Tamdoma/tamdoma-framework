# Planning Plan — Seed Grill Gate

## User Intent Snapshot

- **Requested change**: Add a bounded "seed grill" gate to all four global seed-issue variants (`seed-issue` and `tamdoma-seed-issue` in both `~/.claude/skills/` and `~/.codex/skills/`), fired at the head of the seed-write pass, that forces a relentless operator interview until mutual understanding of the underlying problem is established before the portable seed report is written.
- **Outcome sought**: Seed reports describe the framework defect against an interview-clarified upstream problem definition, so downstream `consult-issue` planning starts from a sharpened symptom / expected-behavior / violated-framework-intent triple rather than reverse-engineering operator intent from a fuzzy bug statement.
- **Why this matters now**: The four seed-issue variants currently jump from "read the user's bug statement" to "write the report." There is no structural step between intake and reframe that pressure-tests whether the LLM has actually understood the operator's underlying problem. The companion seed `issues/P-draft-planning-grill-gate/planning/plan.md` adds the matching operator-intent grounding step one lifecycle later (at the consult-issue planning boundary); this issue adds the matching step at the seed-issue authoring boundary, so the seed report itself is a grounded artifact rather than a polished restatement of an unclarified bug.
- **Constraints and exclusions**: Do most with least lines, least complexity, least mental-model burden. The grill applies to the seed-write pass only. Existing docs-grounding methodology in the two tamdoma variants is not to be touched. The grill is scoped exclusively to the upstream problem-definition sections and must not drift into solution-shaping. The companion `P-draft-planning-grill-gate` surface (the four consult-issue files) is not in scope.
- **Decision trigger**: Operator approval of this synthesized decision promotes the issue from `P-synth` to `I-draft` for the implementation phase.

## Scope

Four user-global skill files receive the same structural edit:

- `~/.claude/skills/seed-issue/SKILL.md`
- `~/.claude/skills/tamdoma-seed-issue/SKILL.md`
- `~/.codex/skills/seed-issue/SKILL.md`
- `~/.codex/skills/tamdoma-seed-issue/SKILL.md`

Per-file edit shape:

1. Insert one new step in `## Workflow` between current step 2 and current step 3 ("Seed grill pass"), and renumber existing steps 3–6 to 4–7.
2. Add one new top-level section `## Seed Grill Gate` immediately after `## Workflow` and immediately before `## Report Structure`.
3. No other structural edits.

All four `## Seed Grill Gate` sections are byte-identical (verifiable by single-hash check across the four newly-inserted blocks).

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
- Do not repair the pre-existing dangling `## Locked Text Fragments` reference in the tamdoma variants' `## Framework Context Anchor` block (recorded under `## Doc/Code Tensions`).

## Deliverables

- Four edited SKILL.md files, structurally identical in shape and byte-identical inside the new `## Seed Grill Gate` section, each carrying the amended `## Workflow`.
- A short addendum log entry on this plan recording the synthesis decision and the imported seed report path.

## Inputs Reviewed

- `issues/P-draft-seed-grill-gate.md` — the imported portable seed report; digested into this plan.
- `issues/P-draft-planning-grill-gate/planning/plan.md` — companion sibling planning brief; structural parallel at one lifecycle later. The companion records the forbidden patterns in `## Non-Goals` and Workstream D checklist items rather than under a literal `### Forbidden-pattern guard` heading.
- `~/.claude/skills/seed-issue/SKILL.md` — base variant, target file 1 of 4.
- `~/.claude/skills/tamdoma-seed-issue/SKILL.md` — tamdoma variant, target file 2 of 4.
- `~/.codex/skills/seed-issue/SKILL.md` — base variant, target file 3 of 4.
- `~/.codex/skills/tamdoma-seed-issue/SKILL.md` — tamdoma variant, target file 4 of 4.
- `.claude/docs/reference-index.md` — confirmed user-global skills are not framework-indexed; reference-index Related Docs verification does not apply to the four target files.
- `.claude/docs/llm-context.md` — vocabulary anchoring for skill, variant, and workflow terms.
- `.claude/docs/framework-overview.md` — vocabulary anchoring for seed-issue's deliverable contract.
- `.claude/workflow/orchestrator.md` — lifecycle prefix grounding.

## Decision

The synthesized planning decision merges both consultant positions plus both rebuttal rounds.

### Wire-in shape

- Workflow step insertion: a thin-pointer step at position 3 reading: `Run the seed grill pass. See ## Seed Grill Gate below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.`
- Renumber existing workflow steps 3 → 4, 4 → 5, 5 → 6, 6 → 7 with no other text changes.
- New section `## Seed Grill Gate` placed immediately after `## Workflow` and immediately before `## Report Structure` in all four files.

### Internal layout of `## Seed Grill Gate`

Five canonical subsections, byte-identical across all four target files:

- `### Gate scope` — the gate fires at the head of the seed-write pass, after any variant-specific pre-write grounding has completed; operates exclusively against `## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, and `## Broken Systemic Contract`; never enters `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`; skips when the operator declares a fast-path exit.
- `### Gate behavior` — the seed-writer scans the bug statement plus any docs-grounding context for material fuzz across six upstream facets (ambiguous symptom, vague expected behavior, under-specified violated framework intent, conflated framework-vs-app ownership signal, unclear broken systemic contract, imprecise framework terminology). When material fuzz exists, the gate emits batched-by-facet questions in one turn; the first batch enumerates the six facets with a per-facet fuzz/no-fuzz annotation, and subsequent batches address material fuzz only. When the internal scan finds zero material fuzz across all six facets, the seed-writer issues one compact self-declaration ("no material fuzz across upstream facets") in lieu of a question batch and proceeds to drafting. Termination is self-declared by the seed-writer with operator short-circuit available. Bounded by intent, not by a fixed round count.
- `### Auto Mode interaction` — the gate fires under Auto Mode because mutual understanding of the problem is the seed-issue skill's core deliverable; Auto Mode still applies to post-grill drafting; the batched-by-facet question shape and the per-facet annotation in the first batch are intentionally Auto-Mode-friendly so the operator can scan all six facets in one read and short-circuit on any false-clean annotation before drafting begins.
- `### Capture format` — transient by design; no new section is added to the seed report; the existing upstream problem-definition sections are the durable capture surface; the seed-writer must not write a separate `## Mutual Understanding` block and must not echo the raw question-answer transcript into the report.
- `### Forbidden-pattern guard` — locks the exclusion list itself: no forced sequential single-question API, no per-question gating loop, no design-tree walking, and no fixed minimum round count. Includes the lockstep-drift sentence: "This guard mirrors the exclusion list recorded in `issues/P-draft-planning-grill-gate/planning/plan.md`; the two issues share the same `grill-with-docs` source-pattern lineage and must drift in lockstep or not at all."

### Byte-identical parity (unconditional)

The four `## Seed Grill Gate` sections are byte-identical across all four target files. The uniform precondition phrase "after any variant-specific pre-write grounding has completed" is vacuously true in the base variants and substantively true in the tamdoma variants; no variant-divergent gate prose is introduced. Implementation verification reduces to a single hash check across the four newly-inserted sections.

### Exclusion-list source of truth

The companion `P-draft-planning-grill-gate` does not contain a literal `### Forbidden-pattern guard` subsection; it records the same forbidden patterns across its `## Non-Goals` and Workstream D checklist. This plan therefore locks the exclusion list itself (the four named forbidden patterns) as the source of truth, with the lockstep-drift sentence pointing at the companion's `planning/plan.md` folder path.

### Reference-index inapplicability

The four target SKILL.md files live in user-global `~/.claude/skills/` and `~/.codex/skills/`, outside the framework checkout. `.claude/docs/reference-index.md` Related Docs discipline does not apply. The implementation plan must rely on direct before/after diffs against the four absolute target paths.

## Detailed Checklist

### Workstream A: Per-file structural edit (four parallel disjoint edits)

For each of the four target files:

- [ ] Locate the existing `## Workflow` block and its numbered list.
- [ ] Insert a new step 3 ("Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.") between current step 2 and current step 3.
- [ ] Renumber existing steps 3 → 4, 4 → 5, 5 → 6, 6 → 7 with no other text changes.
- [ ] Add a new top-level section `## Seed Grill Gate` immediately after `## Workflow` and immediately before `## Report Structure`.
- [ ] Populate `## Seed Grill Gate` with the five canonical subsections defined under `## Decision` `### Internal layout of ## Seed Grill Gate`.

### Workstream B: Gate-section content (byte-identical across all four files)

- [ ] `### Gate scope` reflects the scope decision verbatim.
- [ ] `### Gate behavior` includes the six-facet enumeration rule when work is being done and the compact one-line no-fuzz self-declaration when not.
- [ ] `### Auto Mode interaction` explicitly states the gate fires under Auto Mode and that the per-facet annotation is the operator's pre-drafting short-circuit window.
- [ ] `### Capture format` explicitly forbids both a new report section and raw-transcript echo into the report.
- [ ] `### Forbidden-pattern guard` lists the four forbidden patterns verbatim and includes the lockstep-drift sentence pointing at `issues/P-draft-planning-grill-gate/planning/plan.md`.
- [ ] All four `## Seed Grill Gate` sections produce one identical hash (single-hash verification).

### Workstream C: Preservation verification (regression-critical)

- [ ] In the base variants (`~/.claude/skills/seed-issue/SKILL.md`, `~/.codex/skills/seed-issue/SKILL.md`), `## What This Skill Does`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Report Structure`, `## Sanitization Rules`, `## Handoff To Consult Issue` are byte-identical pre/post-edit.
- [ ] In the tamdoma variants (`~/.claude/skills/tamdoma-seed-issue/SKILL.md`, `~/.codex/skills/tamdoma-seed-issue/SKILL.md`), additionally `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format` are byte-identical pre/post-edit.
- [ ] No consult-issue file is touched.
- [ ] `issue-series-structure.md` is not touched.
- [ ] The pre-existing dangling `## Locked Text Fragments` reference in the tamdoma variants is preserved verbatim (not repaired, not removed).

## Acceptance Criteria

- Each of the four target SKILL.md files contains a new `## Seed Grill Gate` section defining: when the gate fires, what upstream facets it covers, how it terminates, how it interacts with Auto Mode, how capture is transient, and what is explicitly excluded.
- Each file's `## Workflow` is amended with a single new step ("Run the seed grill pass...") inserted between current step 2 and current step 3, and existing steps 3–6 are renumbered to 4–7 with no other workflow text rewritten.
- Each file's `## Report Structure` is unchanged. No new sections are added to the seed report.
- Each file's `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, and `## Handoff To Consult Issue` are unchanged.
- In the two tamdoma variants, `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` are unchanged. Existing docs-grounding methodology is preserved verbatim, including the pre-existing dangling `## Locked Text Fragments` reference.
- The gate fires only at the seed-write pass and only against the upstream problem-definition sections. `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, and `## Sanitized Evidence Summary` are explicitly out of grill scope across all four files.
- The gate fires even under Auto Mode. The Auto-Mode override is explicitly documented inside the new section in all four files, and the first-batch six-facet enumeration (when questions are emitted) is the operator's pre-drafting short-circuit window.
- The gate's stop condition is "seed-writer self-declares no remaining material fuzz; operator can short-circuit." When the internal scan finds zero material fuzz, the seed-writer issues one compact one-line self-declaration ("no material fuzz across upstream facets") in lieu of a question batch.
- The forbidden-pattern guard locks the exclusion list itself across all four files (no forced sequential single-question API, no per-question gating loop, no design-tree walking, no fixed minimum round count), with the lockstep-drift sentence pointing at `issues/P-draft-planning-grill-gate/planning/plan.md`.
- The four `## Seed Grill Gate` sections are byte-identical (verifiable by single-hash check).
- The four edits qualify as a single parallel batch under `issue-series-structure.md`'s parallelization rules.

## Done Means

- All four target SKILL.md files have been edited and saved.
- Verification checklist (Workstream C) passes.
- The companion `P-draft-planning-grill-gate` issue is unaffected by these edits (no consult-issue file touched).
- Implementation-phase consultant files (`implementation/claude.md`, `implementation/codex.md`) and `implementation/plan.md` are synthesized and `I-ready`.

## Framework Anchors

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree. The four target skills live in user-global `~/.claude/skills/` and `~/.codex/skills/` and are inspected as the surface being edited, not as framework grounding anchors. `.claude/docs/reference-index.md` does not index user-global skill folders.

### Documentation

- `.claude/docs/reference-index.md` — confirmed the framework's docs index governs the framework checkout, not user-global skill folders; reference index governs the canonical promotion path of this seed via `consult-issue`.
- `.claude/docs/llm-context.md` — vocabulary anchoring for skill, variant, and workflow terms used in this plan.
- `.claude/docs/framework-overview.md` — vocabulary anchoring for the seed-issue skill's deliverable contract.

### Workflow

- `.claude/workflow/orchestrator.md` — confirmed lifecycle prefix model places this issue at the `P-draft → P-synth → I-draft → I-synth → I-ready → C-ready → D-merge` boundary chain; seed-issue grounding is owned by the seed-issue skills, not the orchestrator.

### Principles

- None directly consulted. Grill behavior is methodology, not a category-principle.

### Root Artifacts

- `issues/P-draft-planning-grill-gate/planning/plan.md` — confirmed structural parallel: same docs-grounding-plus-operator-grounding source pattern, same forbidden-pattern exclusion list, same batched-by-facet question shape, same self-declared termination, same parallel-batch shape across four disjoint files. This issue targets the seed-issue surface; the sibling targets the consult-issue surface. The two surfaces are disjoint by file. The companion records the forbidden patterns in `## Non-Goals` and Workstream D checklist items rather than under a literal `### Forbidden-pattern guard` heading; the exclusion-list source of truth is the list itself.
- `issues/P-draft-seed-grill-gate.md` — the imported portable seed report. Digested into this plan and recorded here for traceability.

## Doc/Code Tensions

- The two tamdoma variants' `## Framework Context Anchor` block ends with the sentence "the full forbidden-term list the validation scan enforces lives in this plan's `## Locked Text Fragments`, `### Forbidden-term scan list`." Neither tamdoma SKILL.md actually contains a `## Locked Text Fragments` section. This is a **pre-existing dangling reference** in both `~/.claude/skills/tamdoma-seed-issue/SKILL.md` and `~/.codex/skills/tamdoma-seed-issue/SKILL.md`. It is **out of scope** for this issue per `## Non-Goals`; recorded here so the implementation phase does not absorb it, the check-issue phase does not surface it as a regression caused by this edit, and a future issue can pick it up as its own seed.

## Addendum Log

- Initial seed import from `issues/P-draft-seed-grill-gate.md` digested into this plan.
- 2026-05-21 — Planning synthesis pass complete. Merged both consultant independent positions and both rebuttal rounds. Adopted: (1) thin-pointer workflow step (both consultants agreed), (2) five-subsection gate layout (both agreed), (3) adjacency between `## Workflow` and `## Report Structure` (both agreed), (4) byte-identical gate text across all four files via the uniform precondition phrase "after any variant-specific pre-write grounding has completed" (Codex's rebuttal accepted this unconditionally when the uniform phrase is used, dropping the variant-aware trigger sentence), (5) section-hash verification (both agreed), (6) exclusion-list source-of-truth is the list itself, with the lockstep-drift sentence pointing at the companion's `planning/plan.md` folder path (both agreed after Codex's C1 correction), (7) reference-index inapplicability called out explicitly (Codex's C2 contribution, conceded by Claude), (8) Risk 2 mitigation resolved as the conditional six-facet enumeration: first batch enumerates the six facets when work is being done; compact one-line self-declaration when the internal scan is clean (Claude's middle-ground rebuttal converged with Codex's "compact no-fuzz self-declaration"), (9) dangling `## Locked Text Fragments` reference housed under `## Doc/Code Tensions` with explicit out-of-scope framing (both agreed).
- 2026-05-21 — Implementation synthesis pass complete. The implementation-phase consultant files and the implementation plan have been merged into `implementation/plan.md`. The canonical replacement payload is locked under `implementation/plan.md` `## Ordered Execution Structure` `### Step 4` and faithfully renders the planning decision's `### Internal layout of ## Seed Grill Gate` content subsection-by-subsection. The issue root has advanced `I-draft → I-synth` in both the main checkout and the active worktree.

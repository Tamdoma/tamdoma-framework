# Seeded Framework Issue

## User Intent Snapshot

- Requested change: Add a bounded "seed grill" gate to all four global seed-issue variants (`seed-issue` and `tamdoma-seed-issue` in both `.claude/skills/` and `.codex/skills/`), fired at the head of the seed-write pass, that forces a relentless operator interview until mutual understanding of the underlying problem is established before the portable seed report is written.
- Outcome sought: Seed reports describe the framework defect against an interview-clarified upstream problem definition, so downstream `consult-issue` planning starts from a sharpened symptom / expected behavior / violated framework intent triple rather than reverse-engineering operator intent from a fuzzy bug statement.
- Why this matters now: The four seed-issue variants currently jump from "read the user's bug statement" to "write the report." There is no structural step between intake and reframe that pressure-tests whether the LLM has actually understood the operator's underlying problem. Companion seed `P-draft-planning-grill-gate.md` adds the matching operator-intent grounding step at the consult-issue planning boundary; this seed adds the matching step one lifecycle earlier, at the seed-issue authoring boundary, so the seed report itself is a grounded artifact rather than a polished restatement of an unclarified bug.
- Constraints and exclusions: Do most with least lines, least complexity, least mental-model burden. The grill applies to the seed-write pass only. Existing docs-grounding methodology in the two tamdoma variants is not to be touched. The grill is scoped exclusively to the upstream problem-definition sections and must not drift into solution-shaping. The companion `P-draft-planning-grill-gate` surface (the four consult-issue files) is not in scope for this seed.
- Decision trigger: Operator approval of the recommended direction promotes this seed into a full series via `consult-issue`.

## Observed Symptom

The four seed-issue variants' `## Workflow` runs straight from "read the user's bug statement" through "inspect local context" into "identify the smallest framework contract that failed" and on to "write the portable report." There is no structural step that forces the seed-writer to surface and resolve material fuzz in the operator's underlying problem definition before committing the framework-level reframe to disk.

When the bug statement is fuzzy - ambiguous symptom, vague expected behavior, under-specified violated framework intent, conflated framework-owned vs app-owned ownership signals, imprecise framework terminology - the seed-writer commits its best-guess reframe directly. The resulting seed report reads as crisp prose but encodes the LLM's silent interpretation, not a mutually-understood problem. Downstream `consult-issue` planning then either accepts the silent interpretation as gospel or pays interview cost a layer later.

## Expected Behavior

At the head of the seed-write pass, after any existing pre-write scaffolding the variant performs (docs-grounding in the tamdoma variants; nothing in the base variants), the seed-writer runs a bounded grill round against the operator targeted at the upstream problem-definition only:

- Question batches grouped by category in one turn (not one-question-at-a-time).
- Targeted at material fuzz in the symptom, the expected behavior, the violated framework intent, the framework-vs-app ownership signal, and the broken systemic contract - the sections that define what the problem is.
- Terminates when the seed-writer self-declares no remaining material fuzz in the upstream problem definition. The operator can short-circuit at any time.
- Fires even under Auto Mode, because mutual understanding of the problem is the seed-issue skill's core deliverable. Auto Mode applies only to the post-grill drafting work.
- Capture is transient. No new section is added to the seed report. The existing upstream problem-definition sections (`## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, `## Broken Systemic Contract`) implicitly reflect the grilled-out understanding.

The seed report is then written from the grilled-out understanding, not from the raw bug statement.

## Violated Framework Intent

The framework intent for seed-issue is to carry a *correctly defined* framework-level problem out of a consumer project and into the framework repo as a portable pre-planning artifact. A seed report whose upstream problem definition encodes the LLM's silent interpretation of a fuzzy bug statement carries an imperfectly-defined problem.

The companion seed `P-draft-planning-grill-gate.md` already establishes that operator-intent grounding is the second half of the `grill-with-docs` source pattern - docs grounding is the first half - and that the framework currently encodes only the first half in its planning surface. The same gap exists one lifecycle earlier, at the seed-issue surface. The seed-issue skill claims to produce a portable, framework-level diagnosis; in practice it produces the LLM's best-guess diagnosis from whatever clarity the bug statement happens to have. The framework intent is the former; the current behavior delivers the latter.

## Why This Is Framework-Owned

The defect lives in four global skill files that govern seed-issue authoring across every consumer project that consumes the Tamdoma framework:

- `.claude/skills/seed-issue/SKILL.md`
- `.claude/skills/tamdoma-seed-issue/SKILL.md`
- `.codex/skills/seed-issue/SKILL.md`
- `.codex/skills/tamdoma-seed-issue/SKILL.md`

No consumer-app change can install this gate. The gate is a framework methodology contract. The lifecycle prefix `P-draft` and the seed-issue `## Workflow` ordering both live in the framework's owned skill files.

## Broken Systemic Contract

The `## Workflow` in each seed-issue variant implies that the seed-writer's read of the bug statement plus a local-context inspection is sufficient to identify "the smallest framework contract that failed" and reframe at the framework level. The claim is true in mechanics but unsafe in practice: the read step does not gate on a clarified problem definition. The contract should be: read bug statement, inspect local context, ground in docs (where the variant already does that), ground in operator intent, then reframe and write.

The current contract also leaves implicit who owns operator-intent grounding at the seed boundary. The default behavior is "seed-writer assumes the bug statement is clear enough." This defaults to silent interpretation drift that the seed report's polished prose then conceals from downstream planning.

## Scope Of The Framework Problem

Four files require parallel structural edits:

- `.claude/skills/seed-issue/SKILL.md`
- `.claude/skills/tamdoma-seed-issue/SKILL.md`
- `.codex/skills/seed-issue/SKILL.md`
- `.codex/skills/tamdoma-seed-issue/SKILL.md`

All four edits introduce the same gate concept. The four edits are disjoint by file but functionally identical in shape, so they qualify as a parallel batch under `issue-series-structure.md`'s parallelization rules.

`issue-series-structure.md` is **not** in scope for this seed. The seed grill gate is a seed-issue authoring behavior, not a structural series concern.

The companion consult-issue surface targeted by `P-draft-planning-grill-gate.md` is **not** in scope for this seed. The two seeds are structural parallels at two different lifecycle boundaries; their edits remain disjoint by file.

The `Report Structure` in each variant is **not** modified. Capture is transient by design (see `## Recommended Direction`, `### Capture format`), so no new sections are added to the seed report.

## Recommended Direction

Add one new normative section to each of the four skills, named `## Seed Grill Gate`. Amend the existing `## Workflow` section minimally to wire the gate in. Make no other structural edits.

### Gate scope

- Fires once, at the head of the seed-write pass, after any existing variant-specific pre-write scaffolding (the tamdoma variants' docs-grounding work, which remains untouched) and before the framework-level reframe and report write.
- Operates exclusively against the upstream problem-definition sections of the seed report: `## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, `## Broken Systemic Contract`. Does not enter `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`.
- Does not fire when the operator explicitly asks for a fast-path skip (e.g., the bug statement is already crisp on all five upstream facets, or the operator declares the seed a doc-only or trivial pass-through).

### Gate behavior

- The seed-writer scans the bug statement plus any docs-grounding context (in the tamdoma variants) and surfaces material fuzz across the upstream facets: ambiguous symptom, vague expected behavior, under-specified violated framework intent, conflated framework-vs-app ownership signal, unclear broken systemic contract, imprecise framework terminology.
- Questions are emitted in batches grouped by upstream facet within a single turn. The seed-writer does not gate the operator on one question at a time.
- The operator answers the batch. The seed-writer updates its working understanding and either emits the next batch (next facet) or declares the grill complete.
- Termination: the seed-writer self-declares no remaining material fuzz in the upstream problem definition. The operator can override with an explicit "proceed" / "enough" at any time.
- Bounded by intent, not by a fixed round count. A clean bug statement may terminate after zero question batches. A fuzzy one may run multiple batched rounds.

### Auto Mode interaction

- The seed grill gate fires even under Auto Mode. Mutual understanding of the problem is the seed-issue skill's core deliverable; suppressing the grill under Auto Mode would defeat the gate's purpose.
- Auto Mode still applies to the post-grill drafting work: once the seed-writer self-declares the grill complete, the report write proceeds without further clarifying questions.
- The gate's batched-by-facet question shape is intentionally Auto-Mode-friendly: one consolidated turn rather than a long sequential exchange.

### Capture format

- Capture is transient by design. No new section is added to the seed report.
- The existing upstream problem-definition sections (`## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, `## Broken Systemic Contract`) are the durable capture surface. They are written from the grilled-out understanding, so they implicitly encode the operator's clarifications.
- The seed-writer does not write a separate `## Mutual Understanding` block. The upstream sections themselves are that block.
- The seed-writer must not echo the raw question-answer transcript into the report. The report records the clarified problem, not how the clarification was obtained.

### Wire-in points

- `## Workflow`: insert a "Seed grill pass" step between step 2 (inspect local context) and step 3 (identify the smallest framework contract that failed), gated to the upstream problem-definition only. The grill operates on the same material step 3 will reframe; placing it ahead of step 3 ensures the reframe sits on the grilled-out understanding.
- No edits to `## Report Structure`, `## Sanitization Rules`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, or `## Handoff To Consult Issue`.
- In the tamdoma variants only, no edits to `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format`. The existing docs-grounding methodology is preserved verbatim.

### Question-batching parallelism

Batched-by-facet questions within a single turn are the only in-grill parallelism. Cross-skill parallel grills, separate grill files, design-tree walking, and sequential single-question gating loops are all out of scope. Issue-level parallelism (splitting a complex seed across multiple seed reports) remains an operator decision outside the grill.

### Forbidden-pattern guard

The source `grill-with-docs` pattern's forced sequential single-question API, its per-question gating loops, its design-tree walking, and any fixed minimum round count are explicitly excluded. The gate uses facet-batched questions, a single self-declared termination check, and a zero-rounds escape for clean bug statements. This forbidden-pattern guard matches the one already encoded in the companion `P-draft-planning-grill-gate` direction and in each variant's existing `## Framework Context Anchor` (where present), and must be stated consistently across all four target files.

### Skill-shape parity

The four skills must carry the same gate behavior, the same upstream-facet scope, the same termination contract, the same Auto Mode override, the same transient capture rule, and the same forbidden-pattern guard. Tamdoma variants additionally honor their existing framework-anchor map (no change to that wiring). Base variants apply the gate without any docs-grounding pre-step (because none currently exists in the base variants), and the gate text must not assume a docs-grounding step exists in the variant it sits in.

## Acceptance Criteria

- Each of the four target SKILL.md files contains a new `## Seed Grill Gate` section that defines: when the gate fires, what upstream facets it covers, how it terminates, how it interacts with Auto Mode, how capture is transient, and what is explicitly excluded.
- Each file's `## Workflow` is amended with a single new step ("Seed grill pass") inserted between current step 2 and current step 3. Existing steps 3-6 are renumbered to 4-7. No other workflow text is rewritten.
- Each file's `## Report Structure` is unchanged. No new sections are added to the seed report.
- Each file's `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, and `## Handoff To Consult Issue` are unchanged.
- In the two tamdoma variants, `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` are unchanged. The existing docs-grounding methodology is preserved verbatim.
- The gate fires only at the seed-write pass and only against the upstream problem-definition sections. `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, and `## Sanitized Evidence Summary` are explicitly out of grill scope across all four files.
- The gate fires even under Auto Mode. The Auto-Mode override is explicitly documented inside the new section in all four files.
- The gate's stop condition is "seed-writer self-declares no remaining material fuzz; operator can short-circuit." No user-confirmation gate is added.
- The forbidden-pattern guard is present in all four files and matches the language used in `P-draft-planning-grill-gate.md`'s `### Forbidden-pattern guard`.
- The four edits are structurally identical in shape and qualify as a single parallel batch under `issue-series-structure.md`'s parallelization rules.
- Aggregate edit cost stays minimal: at most one new section plus one small `## Workflow` amendment per file.

## Constraints And Exclusions

- Do not introduce a `## Mutual Understanding` section, a `## Grill Capture` section, or any other new section in the seed report. Capture is transient via the existing upstream sections.
- Do not introduce a new file for grill capture. No `grill.md`, no `interview.md`, no shared grill record.
- Do not extend the grill into `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`. The grill is problem-definition only, not solution-shaping.
- Do not introduce a fixed minimum round count, a forced sequential single-question API, per-question gating, or design-tree walking. The forbidden-pattern guard matches the companion `P-draft-planning-grill-gate` exclusion list.
- Do not add a user-confirmation gate. The stop condition is the seed-writer's self-declared sufficiency, with an operator short-circuit available.
- Do not suppress the grill under Auto Mode. The gate explicitly overrides Auto Mode for the seed-write pass.
- Do not modify the existing docs-grounding methodology in the two tamdoma variants. Treat `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` as locked text for the purpose of this edit.
- Do not modify any consult-issue file. The companion `P-draft-planning-grill-gate` surface is out of scope.
- Do not modify `issue-series-structure.md`.
- Do not modify the seed report's section list (`## Report Structure`). The grill's effect is internal to how upstream sections get written, not a structural change to the report.
- Allow zero question batches for a clean bug statement. The gate must not force a question round when no material fuzz exists.
- Keep the edit minimal: prefer reshaping existing sentences over stacking new prose. The gate is conceptually one section plus one `## Workflow` step insertion per file.

## Sanitized Evidence Summary

- The four seed-issue variants currently encode a workflow that runs from "read the bug statement" to "write the report" with no structural step between intake and reframe that forces mutual understanding of the underlying problem with the operator.
- The companion seed `P-draft-planning-grill-gate.md` already establishes the docs-grounding-plus-operator-grounding pattern at the consult-issue planning boundary. The same gap, with the same source-pattern lineage, exists one lifecycle earlier at the seed-issue authoring boundary.
- The four target files are all user-global skill files governed by the framework. The fix is framework-owned and cannot be installed by any consumer-app change.
- The operator's stated goal is to add the missing operator-intent grounding step, scoped exclusively to the seed-write pass and exclusively to the upstream problem-definition sections, with minimal lines of additional methodology and minimal mental-model burden.
- Per `issue-series-structure.md`, four parallel structurally-identical edits across four disjoint files qualify as one parallel batch; this issue is a natural fit for that pattern but does not itself change the structural reference.

## Framework Context Anchors

### Documentation

- `.claude/docs/reference-index.md` - confirmed the four seed-issue skills are user-global and not indexed under the framework's own `.claude/skills/` table; the framework's docs index covers the framework checkout, not the user-global skill folders. The reference index nonetheless governs how this seed will be promoted to a full issue under `consult-issue`.

### Workflow

- `.claude/workflow/orchestrator.md` - confirmed the lifecycle prefix model places this seed at the `P-draft` boundary and that seed-issue grounding is owned by the seed-issue skills, not the orchestrator.

### Root Artifacts

- `issues/P-draft-planning-grill-gate.md` - confirmed structural parallel: same docs-grounding-plus-operator-grounding pattern, same forbidden-pattern guard, same batched-by-category question shape, same self-declared termination, same parallel-batch shape across four disjoint files. This seed targets the seed-issue surface; the sibling targets the consult-issue surface. The two surfaces are disjoint by file.

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree. The four target skills live in user-global `.claude/skills/` and `.codex/skills/` and were inspected as evidence rather than as framework anchors.

### Principles

- None directly consulted. Grill behavior is methodology, not category-principle.

## Doc/Code Tensions

None observed. The framework docs do not currently claim that seed-issue performs operator-intent grounding, so there is no doc-vs-code drift; this seed proposes adding a behavior the docs are silent on rather than reconciling a documented-vs-actual mismatch.

My last operation: seed report write
Next step: Run `consult-issue` against `issues/P-draft-seed-grill-gate.md` to convert this seed into the full planning-phase issue series.
Grounding: .claude/docs/reference-index.md, .claude/workflow/orchestrator.md

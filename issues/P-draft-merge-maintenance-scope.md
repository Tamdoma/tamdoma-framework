# Seeded Framework Issue

## User Intent Snapshot

The operator wants the base `merge-issue` global skill — in BOTH the Claude global-skill copy and the Codex global-skill copy — to scope its `## Documentation and Index Maintenance` authority in a way that variants adding pre-merge audit steps on top can cleanly invoke that authority as their inline repair path, instead of being forced into a route-back-to-`C-fix` posture for drift the maintenance step is otherwise empowered to fix. Both agents maintain parallel copies of the base skill text; this seed scopes both copies because the temporal-scoping defect is in the wording, not in the agent runtime, so the inheritance gap surfaces identically under either agent.

## Observed Symptom

The base `merge-issue` skill's `## Documentation and Index Maintenance` step opens with "After a successful merge and push, evaluate whether the merged changes warrant documentation or reference index updates." That temporal scoping ("after a successful merge and push") locates the maintenance authority strictly POST-MERGE. The `tamdoma-merge-issue` variant adds a `## Anchor Capture Format` PRE-MERGE audit on top of the inherited base lifecycle. That audit needs a remediation path for the drift it catches. The only candidate authority in the inherited skill text is the base's maintenance step — but the base's temporal scoping says that step does not apply yet.

A literal reader running the variant lands in this inheritance gap: the audit says "halt and route back to `C-fix`" because no other remediation is in scope at audit time; the maintenance authority that would have allowed inline repair is gated behind "after merge". The variant cannot reach the inline path without changing the base's scoping or shadowing the base's maintenance step with its own pre-merge variant of the same step.

This is not a wording typo. It is a structural inheritance defect: the base's authority surface is scoped to a phase the variant's new audit step cannot reach.

## Expected Behavior

The base skill should describe maintenance authority in terms variants can compose against. Two coherent ways to do this:

- Generalize the temporal scoping: drop "after a successful merge and push" and replace with "during the merge workflow, at points the workflow steps below identify". Variants then attach their audit step at a specific point (pre-merge), invoke the maintenance authority's inline-repair clause at that point, and the base text never contradicts them.
- Split the maintenance step explicitly into two named sub-steps: one for drift caught by an audit (pre-merge, inline repair) and one for post-merge enrichment (docs review and reference-index updates that reflect intentional new contracts in the merged change). Each sub-step has its own trigger condition. Variants attach their audit to the pre-merge sub-step's trigger.

Either approach removes the inheritance gap. The variant's audit and the base's maintenance authority describe one coherent reference-index sync behavior with an explicit precedence between "audit catches drift" and "merge skill repairs drift inline".

## Violated Framework Intent

The base merge-issue skill's lifecycle is designed to be inherited by variants (the tamdoma variant being the live example, but the pattern is general). The framework intent for that inheritance is: variants add specialized steps on top of the base lifecycle without having to fork or shadow the base's authority sections. The base's maintenance step's strict post-merge scoping breaks that intent for any variant that needs to invoke maintenance authority earlier in the workflow.

A pre-merge audit is a legitimate variant extension (it lets variants enforce framework-specific invariants the base doesn't know about). If the base's authority sections are scoped tightly enough that variants cannot reuse them, every variant ends up duplicating the authority in its own text — which is the exact source of the contradiction the parallel seed report (`P-draft-merge-audit-remediation`) describes on the variant side. The variant only carries that contradiction because the base did not give it a clean composition path.

## Why This Is Framework-Owned

The defect lives entirely in the base `merge-issue` skill's text — and in BOTH the Claude and Codex global-skill copies of that text. No consumer-project code, no framework runtime, and no live `.claude/` file is implicated. The fix is text-level edits to the base skill file in both agent locations. The framework maintainer owns the base and the variant across both agents; all four files (Claude base, Codex base, Claude variant, Codex variant) need to end up coherent together.

The defect is framework-owned in the inheritance sense even though physically the skill files live outside any framework checkout: the base skill is the load-bearing contract for the entire merge-issue family across both agents, so fixing it is the only way to fix the inheritance gap variants are exposed to.

## Broken Systemic Contract

The base merge-issue skill carries an implicit inheritance contract: "variants may add steps on top of the base lifecycle and reuse the base's authority sections from those new step positions". That implicit contract is broken at the maintenance step: the maintenance step's authority is gated by a temporal phrase ("after a successful merge and push") that variants extending earlier in the workflow cannot satisfy. The contract is not written down anywhere as "variants may not invoke maintenance pre-merge," but the temporal scoping makes the maintenance authority unusable from a pre-merge variant step, which is the same effect.

The base skill text describes ONE behavior (the merge skill maintains the reference index over the workflow) with an unnecessarily narrow temporal anchor on the authority section. The narrow anchor produces an inheritance gap that variants inherit as an inability to express their own remediation paths through the base's authority. The variants then either route back to `C-fix` (the parallel seed report's observed defect) or shadow the base's maintenance step with their own copy (creating drift between base and variant maintenance wording over time).

## Scope Of The Framework Problem

In scope:

- The wording of the base `merge-issue` global skill's `## Documentation and Index Maintenance` section, specifically its temporal scoping clause, in BOTH the Claude global-skill copy and the Codex global-skill copy. Both agents maintain parallel base-skill text; both copies need the same scoping fix to keep the family coherent.
- Any other base sections whose authority is similarly scoped to a single workflow phase in a way that blocks variant composition (the consult phase should inspect them while it's reading the base file in both copies).
- The composition contract between base and variant. The fix should leave variants able to declare audit steps that invoke base authority sections at the audit-time point — under EITHER agent.

Out of scope:

- The variant `tamdoma-merge-issue`'s wording. Its parallel defect (in both Claude and Codex copies) is tracked by `P-draft-merge-audit-remediation`.
- The reference-index format or the audit's matching logic.
- New skill mechanics (subroutines, schemas, hooks). The fix is text-level.
- Other global skills (`seed-issue`, `consult-issue`, `implement-issue`, `check-issue`). They are unrelated.
- Specific issues currently in flight (e.g., the `dev-build-astro/test/markdown-field-fixtures/` row that surfaced the bug was already added inline during the live merge).
- Any agent-runtime differences between Claude and Codex. The fix is text-level on both sides; the seed assumes both agents' base-skill copies should converge on the same coherent wording.

## Recommended Direction

Two viable remediation directions; the framework planner picks one (or hybridizes) in the consult phase, after reading both the base and variant live files side by side:

(a) Generalize the temporal scoping. Drop "After a successful merge and push" from the base's `## Documentation and Index Maintenance` opening and replace it with workflow-position-agnostic language ("during the merge workflow, at the workflow positions the steps below specify"). Add explicit per-trigger clauses inside the step:
  - "When a pre-merge audit catches drift the merge skill can repair from the changed-file set, the merge skill applies the repair inline and continues the workflow."
  - "When a post-merge docs review identifies content updates that reflect intentional new contracts in the merged change, the merge skill applies those updates and commits them separately."
  - "When the repair would require new prose, new framework-intent decisions, or judgment calls beyond pattern-matching against existing index rows or precedent docs, the merge skill routes the issue back to the appropriate fix state."

(b) Split the maintenance step into two named sub-sections with explicit trigger conditions:
  - `## Documentation and Index Maintenance (Audit-Triggered)` — pre-merge, invoked by any audit step the workflow defines.
  - `## Documentation and Index Maintenance (Post-Merge Enrichment)` — post-merge-and-push, invoked unconditionally by the workflow after the merge commit lands.

The variant's audit step then explicitly cross-references the audit-triggered sub-section as its remediation path. Two distinct sections, two distinct trigger conditions, no inheritance gap.

Option (a) is fewer headings, more nuance per heading. Option (b) is more headings, cleaner per-heading scoping. Either resolves the defect. The planner should pick based on whether other variants are likely to add similar pre/post-trigger steps; if yes, option (b) scales better.

The fix must apply to BOTH base-skill files:

- `~/.claude/skills/merge-issue/SKILL.md` (Claude's copy of the base)
- The Codex equivalent of the base merge-issue skill (path resolved by the framework planner — Codex stores its global skills in its own agent directory, which the consult phase looks up)

Once both base copies are fixed, the parallel seed `P-draft-merge-audit-remediation` can adopt the cleanest cross-reference to the new base text in both agents' variant files without carrying its own copy of the authority. The framework planner should plan all four edits (two base files + two variant files) together so Claude's and Codex's skill texts stay in lockstep after the fix.

## Acceptance Criteria

- The base `merge-issue` skill's `## Documentation and Index Maintenance` section is scoped in a way that variants adding pre-merge audit steps on top can cleanly invoke it as their inline-repair remediation path.
- A literal top-to-bottom reader of the variant's effective text (base + variant additions) can reach a single coherent reference-index sync behavior without having to reconcile contradictory remediation clauses by inference.
- The base text explicitly names what conditions warrant inline repair versus what conditions warrant route-back. The boundary is concrete enough that two independent LLMs reading the base reach the same remediation choice on the same drift kind.
- A precedent-following row addition (the live trigger from the section-markdown-piping merge) explicitly falls in the inline-repair bucket under the new base text, with no help from variant overrides.
- The variant `tamdoma-merge-issue`'s parallel seed (`P-draft-merge-audit-remediation`) can be resolved by cross-referencing the new base text, not by duplicating authority. The two seed reports converge on a single coherent design.
- The fix does not break any other variant of `merge-issue` that exists today (none known beyond the tamdoma variant, but the consult phase should confirm).
- Both Claude's and Codex's copies of the base file end up with identical post-fix wording. The framework planner verifies parity after the edits land.

## Constraints And Exclusions

- Do not change the base skill's lifecycle sequence (auto-commit-if-dirty, merge-with-conflict-handling, push, broadcast, worktree cleanup, branch cleanup, issue-folder cleanup). The defect is in authority scoping, not in lifecycle order.
- Do not change the route-back state name (`C-fix-...` in the tamdoma variant; the base may use different naming for non-Tamdoma issue workflows). The lifecycle prefix conventions are out of scope for this seed.
- Do not introduce a new lifecycle step. The existing maintenance authority is enough; it just needs broader temporal scoping or a clean split.
- Do not move authority for reference-index maintenance to a different file. The base merge-issue skill remains the load-bearing contract for the merge family.
- Do not strengthen the audit-catches-drift behavior (the variant's responsibility). The audit invariant the variant adds is correct; the fix is only on the base's authority surface for the audit's remediation path.
- This seed report is not the plan. `consult-issue` produces the plan from this seed report and the parallel variant-side seed report; the two seeds should be planned together if they reach the consult phase as a paired set.

## Sanitized Evidence Summary

The base merge-issue global skill scopes its maintenance authority to a strictly post-merge phase. A variant added a legitimate pre-merge audit step on top of that base lifecycle. The pre-merge audit caught a one-row reference-index drift it could have repaired inline, but the base's authority for inline repair was scoped to a phase the variant's audit step cannot reach. The variant's literal reader therefore defaulted to the only in-scope remediation at audit time — route the issue back to a fix cycle — even though a one-row precedent-following index addition is exactly the kind of mechanical repair the base's maintenance authority is designed for. The defect is in the base's temporal scoping of authority, which produces an inheritance gap any pre-merge variant audit step is forced to live in.

## Framework Context Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` (Claude's copy of the base skill — the text whose temporal authority scoping produces the inheritance gap observed live)
- Codex's copy of base `merge-issue` (path stored under Codex's agent-specific global-skill directory; same skill text, same temporal-scoping defect)
- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's variant that exposes the gap by adding a pre-merge audit step on top)
- Codex's copy of `tamdoma-merge-issue` (same parallel scope as Claude's variant copy)

### Documentation

- `.claude/docs/reference-index.md` (the live audit target — the file the base's maintenance authority maintains)
- `.claude/docs/framework-overview.md` (consulted to confirm "skill" and "framework" vocabulary in this report)

### Workflow

- `.claude/workflow/orchestrator.md` (consulted to confirm the merge skill's runtime position; the orchestrator does not own the merge skill text but is its lifecycle peer)

### Principles

- None applicable for this defect; the defect is in base-skill text scoping, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` (the parallel seed report scoping the variant-side contradiction this base-side defect produces)
- `issues/P-draft-merge-maintenance-scope.md` (this seed report)

## Doc/Code Tensions

- The base `merge-issue` skill's `## Documentation and Index Maintenance` section opens with a temporal anchor ("after a successful merge and push") that scopes its authority strictly post-merge, while variants adding pre-merge audit steps on top need that same authority pre-merge as their inline repair path. The base's narrow temporal anchor produces a structural inheritance gap that variants either route-back through (today) or shadow with duplicated authority text (next time anyone tries to harmonize the variant and base wording). Resolved by this seed report's `## Recommended Direction`: generalize the temporal scoping or split the section into pre/post trigger sub-sections.
- The framework's published documentation under `.claude/docs/` does not currently encode the inheritance contract between base merge-issue and variants like tamdoma-merge-issue. The defect is detectable only by reading both global skill files side by side, which is not a discoverable surface from the framework checkout. The consult phase may need to decide whether the inheritance contract itself deserves a small entry under `.claude/docs/` or whether the fix is purely in-skill text.

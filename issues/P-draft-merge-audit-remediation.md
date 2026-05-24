# Seeded Framework Issue

## User Intent Snapshot

The operator wants the `tamdoma-merge-issue` skill — in BOTH the Claude global-skill copy and the Codex global-skill copy — to express the pre-merge reference-index audit and the inline index-maintenance step as ONE coherent behavior, so an LLM driving the skill cannot misread a one-row index addition as grounds to halt and route the issue back to `C-fix`. Both agents maintain parallel copies of the variant skill text; this seed scopes both copies because the contradiction is in the wording, not in the agent runtime, so the bug surfaces identically under either agent.

## Observed Symptom

The `tamdoma-merge-issue` skill text contains two sections that read as two contradictory remediation rules for the same condition:

- `## Anchor Capture Format` defines the mandatory pre-merge audit comparing framework files added/renamed/removed in the issue against rows added/renamed/removed in `.claude/docs/reference-index.md` "during the same issue", and ends with: "If any framework-file change lacks a matching index update, the variant halts merge and routes the issue back to `C-fix` for the index repair. The audit is mandatory; no merge proceeds without it."
- The very next section, `## Documentation and Index Maintenance`, says the merge skill itself should evaluate and update the reference index inline as part of the merge workflow, with explicit authority to add, remove, or correct entries.

A literal reader reading top-to-bottom processes the strict halt rule first, treats it as the authoritative remediation, and never reconciles it against the inline-maintenance authority below. The result during a live merge of issue `D-merge-section-markdown-piping` (a fully reviewed, two-pass-cleared, signed-off issue) was that the merge began routing back to `C-fix` for a single missing reference-index row covering one new `dev-build-astro/test/<fixture>/` directory whose two sibling rows (`canonical-data-source-fixtures/`, `image-prop-wiring/`) already establish the precedent. Operator intervention was required to point the skill back at `## Documentation and Index Maintenance` so the row could be added inline and the merge could proceed.

## Expected Behavior

The skill should describe ONE behavior: the pre-merge audit catches reference-index drift, and the merge skill repairs that drift inline during the merge workflow using its own authority over the index. Route-back to `C-fix` should be reserved for drift the merge skill cannot reasonably repair itself — for example, drift that would require new docs prose, new framework-intent decisions, or judgment calls about whether a touched file even belongs in the index. A precedent-following row addition is not in that bucket.

The operator should never have to remediate a contradiction inside the skill text by hand mid-merge. The skill should self-resolve the audit finding when the repair is mechanical and route back only when the repair is not.

## Violated Framework Intent

The merge skill's framework intent, as expressed across the two sections, is "keep the reference index in sync with framework state at every merge boundary." That single intent is correct. The defect is in how it is encoded: two adjacent sections each carrying their own complete-sounding remediation clause, without an explicit cross-reference or precedence rule, force the reader to either (a) pick one and ignore the other or (b) reconcile them by inference. Neither is acceptable for a contract surface that gates publishing.

Specifically, the intent that "the merge skill owns reference-index maintenance" (clear in `## Documentation and Index Maintenance`) is contradicted by the intent that "the merge skill halts and delegates reference-index repair to a future `C-fix` cycle" (clear in `## Anchor Capture Format`). These are mutually exclusive for the same trigger condition.

## Why This Is Framework-Owned

The defect lives entirely inside the merge-issue skill family's text. No consumer-project code, no framework runtime, and no live `.claude/` file is implicated. Anyone running `/tamdoma-merge-issue` on any Tamdoma framework checkout — under EITHER Claude or Codex — will hit the same contradiction the same way, because the source of truth is the skill text itself and both agents maintain copies of that text. The skill text is the framework's contract for how merges close out — fixing it requires editing the skill files in BOTH global-skill locations (Claude's and Codex's), which the framework maintainer owns directly.

## Broken Systemic Contract

The merge skill's "reference-index sync at merge boundary" contract is broken at the language layer: a single trigger condition (a framework-file change lacking a matching index update) has two written remediations (halt + route-back versus inline update), and the skill text never tells the reader which remediation governs which situation. The contract is internally inconsistent. Any LLM running the skill literally can pick either remediation and still claim to have followed the skill, which makes the contract effectively unenforceable.

## Scope Of The Framework Problem

In scope:

- The wording of `## Anchor Capture Format` in the `tamdoma-merge-issue` global skill, in BOTH the Claude global-skill copy and the Codex global-skill copy. Both agents maintain parallel skill text; both copies need the same fix to keep the family coherent.
- The wording of `## Documentation and Index Maintenance` in the same skill, in BOTH copies.
- Equivalent sections in the base `merge-issue` global skill (also in BOTH Claude and Codex copies). The tamdoma variant inherits the lifecycle from base; if base also carries an audit clause and an inline-maintenance clause without a precedence rule, the same fix applies there too — a parallel seed report (`P-draft-merge-maintenance-scope`) tracks the base skill's variant of this defect across both agents.
- Any documentation under `.claude/docs/` that describes the merge workflow's reference-index behavior, if it inherits the same contradiction.

Out of scope:

- The reference-index format itself.
- The `consult-issue`, `implement-issue`, and `check-issue` skills (unrelated to this contradiction).
- The Tamdoma framework's `.claude/` files themselves (the bug is in the skill that operates on them, not in them).
- The specific `dev-build-astro/test/markdown-field-fixtures/` row that surfaced the bug (already added inline during the live merge that triggered this report).
- Any agent-runtime differences between Claude and Codex. The fix is text-level on both sides; the seed assumes both agents' skill copies should converge on the same coherent wording.

## Recommended Direction

Three viable remediation directions; the framework planner picks one in the consult phase:

(a) Soften `## Anchor Capture Format`'s remediation clause to encode the inline-repair-first posture. Replace "halts merge and routes the issue back to `C-fix` for the index repair" with something like: "halts merge and, when the drift is a precedent-following addition, removal, or path correction that the merge skill itself can repair from the changed-file set plus the existing index, applies the repair inline as part of `## Documentation and Index Maintenance`. Routes the issue back to `C-fix` only when the repair would require new prose, new framework-intent decisions, or judgment calls beyond pattern-matching against precedent rows."

(b) Move the audit logic itself into `## Documentation and Index Maintenance`. The current `## Anchor Capture Format` section is renamed or absorbed; the maintenance step becomes "evaluate drift, repair inline when mechanical, route back when not". Eliminates the two-section structure entirely.

(c) Keep both sections but add an explicit cross-reference and precedence rule. At the top of `## Anchor Capture Format`, add: "This audit's remediation path is `## Documentation and Index Maintenance` below. Route-back to `C-fix` is the fallback when that step's inline repair is insufficient for the specific drift kind." This preserves the two-section structure but removes the contradiction.

Any of these three resolves the defect. Option (b) is the lowest net complexity (one section instead of two) but the largest text change; option (c) is the smallest text change but keeps two sections that have to stay in sync forever; option (a) sits between them. The planner can choose based on appetite for restructuring versus minimal-diff preservation.

The fix must apply to FOUR skill files in total:

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's tamdoma variant)
- The Codex equivalent of the tamdoma variant (path resolved by the framework planner — Codex stores its global skills in its own agent directory, which the consult phase looks up)
- `~/.claude/skills/merge-issue/SKILL.md` (Claude's base, if it carries the equivalent contradiction; the parallel seed `P-draft-merge-maintenance-scope` scopes the base side)
- The Codex equivalent of the base

The two seed reports (`P-draft-merge-audit-remediation` for the variant-side contradiction and `P-draft-merge-maintenance-scope` for the base-side temporal-scoping defect) together cover the full merge-issue skill family across both agents. The framework planner should plan the four edits together so Claude's and Codex's skill texts stay in lockstep after the fix.

## Acceptance Criteria

- `## Anchor Capture Format` and `## Documentation and Index Maintenance` in the chosen skill file describe ONE coherent reference-index sync behavior, not two.
- A literal top-to-bottom reader cannot pick one section's remediation and miss the other's. Either there is one section, or there is an explicit precedence/cross-reference rule between the two.
- The skill text is explicit about when route-back to `C-fix` applies and when inline repair applies. The boundary between the two cases is concrete enough that two independent LLMs running the skill on the same drift reach the same remediation choice.
- A precedent-following row addition (the live trigger from the section-markdown-piping merge) explicitly falls in the inline-repair bucket under the new text.
- A drift requiring judgment beyond row pattern-matching explicitly falls in the route-back bucket under the new text.
- The base `merge-issue` skill is inspected during the same fix pass; if it carries the equivalent contradiction, it gets the matching fix.
- Both Claude's and Codex's copies of every affected file end up with identical post-fix wording. The framework planner verifies parity after the edits land.

## Constraints And Exclusions

- Do not change the reference-index format or the live audit mechanics. The bug is in the skill text, not in the audit logic itself.
- Do not change the route-back state name (`C-fix-...`). The lifecycle prefix is established framework vocabulary.
- Do not introduce a new lifecycle prefix for "merge-time mechanical repair" (e.g., `M-repair-...`). The existing `D-merge-...` state already covers the merge-skill-owned phase; mechanical repairs happen inside that phase.
- Do not change which artifact carries durable reference-index ownership; `.claude/docs/reference-index.md` is and remains the single canonical surface.
- Do not weaken the audit's "mandatory; no merge proceeds without it" posture. The audit still runs every time. What changes is what happens when the audit finds drift.
- This seed report is not the plan. `consult-issue` produces the plan from this report and the parallel base-skill report.

## Sanitized Evidence Summary

During a live merge of a fully-reviewed, two-pass-cleared issue, the merge skill's pre-merge audit caught a single missing reference-index row covering a new test-fixture directory with two clear sibling precedents on adjacent lines, and the skill's literal reading of its own remediation clause caused it to start routing the issue back to a fix cycle instead of repairing the one-line index addition inline. Operator intervention was required to point the skill at the adjacent inline-maintenance section, after which the repair was applied in the merge workflow and the merge completed cleanly. The defect is reproducible by any reader of the skill text who processes its sections in document order without first cross-referencing them against each other.

## Framework Context Anchors

### Skills

- `~/.claude/skills/tamdoma-merge-issue/SKILL.md` (Claude's copy of the tamdoma variant — the skill text containing the contradiction observed live)
- Codex's copy of `tamdoma-merge-issue` (path stored under Codex's agent-specific global-skill directory; same skill text, same contradiction)
- `~/.claude/skills/merge-issue/SKILL.md` (Claude's copy of the base merge-issue skill; parallel contradiction tracked by `P-draft-merge-maintenance-scope`)
- Codex's copy of base `merge-issue` (same parallel scope as Claude's base copy)

### Documentation

- `.claude/docs/reference-index.md` (the live audit target — the index this audit keeps in sync)
- `.claude/docs/framework-overview.md` (consulted to confirm "framework" vocabulary in this report)

### Workflow

- `.claude/workflow/orchestrator.md` (consulted to confirm the merge skill's lifecycle position; the orchestrator does not own the merge skill text but is its runtime peer)

### Principles

- None applicable for this defect; the defect is in skill text, not in a framework principle.

### Root Artifacts

- `issues/P-draft-merge-audit-remediation.md` (this seed report)

## Doc/Code Tensions

- The `tamdoma-merge-issue` skill text describes its reference-index sync behavior in two sections (`## Anchor Capture Format` and `## Documentation and Index Maintenance`) that each carry a complete-sounding but mutually exclusive remediation clause. Both sections appear in the published skill at `~/.claude/skills/tamdoma-merge-issue/SKILL.md`; neither defers to the other; no precedence rule reconciles them. Resolved by this seed report's `## Recommended Direction`: the consult phase picks one of three direction options (collapse to one section, cross-reference the two sections with a precedence rule, or soften the strict halt clause to inline-first).

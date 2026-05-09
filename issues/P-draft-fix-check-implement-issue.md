# Seeded Framework Issue

## User Intent Snapshot

- Requested change: Make the `implement-issue` and `check-issue` skills (both the Claude and Codex copies) actively context-aware of the host codebase across every phase they run. Every execution decision in `implement-issue` (scope extraction, surface inspection, editing, the mandatory QA reviewer pass) and every review judgment in `check-issue` (findings, severity, addendum maintenance, the merge-readiness verdict) must scan how the host codebase actually works — its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code are placed, and extension points — and then work within that codebase's own infrastructure where possible.
- Outcome sought: Implementations land using the host codebase's own naming, abstraction types, and placement patterns instead of inventing parallel ones, and reviews actively flag any drift from those patterns. New names, new abstraction types, new file locations, new doc locations, and new script locations are only introduced when absolutely necessary, with the reason visible in the implementation output or the `## Review Addendum`.
- Why this matters now: Without an active scan, both skills produce technically correct work that quietly drifts from the host codebase's conventions — files placed in newly invented folders, helpers named off-pattern, fresh abstractions layered on top of existing seams — and the review side fails to catch any of it because its review contract never required that check either. The result is silent net complexity growth across issue cycles.
- Constraints and exclusions: Do not add new mental models, new phases, new file roles, new state prefixes, or extra ceremony. The scan must remain an in-line expectation on every existing pass — the start gate, the editing/execution standard, the mandatory QA reviewer pass, the review contract, the review standard — not a new dedicated pass or artifact. The rule's wording must not name any specific framework or stack, so it applies uniformly to any codebase the skills are run inside; the behavior it mandates, however, is context-specific to whichever codebase the skills are currently running in.

## Observed Symptom

When `implement-issue` is run inside any host codebase, the execution workflow already tells the implementer to inspect the live repo surfaces the plan references and to "prefer integrating with existing seams over adding parallel paths". That guidance is narrow: it covers code seams but does not require the implementer to learn the host codebase's naming conventions, the abstraction types it already uses, or the patterns it already follows for where documents, scripts, and code are placed. As a result, implementations routinely:

- create new helper or module names that do not match the surrounding codebase's naming convention
- introduce new abstraction types (new base classes, new wrapper layers, new client wrappers, new config schemas) when the codebase already has its own abstraction style
- put new docs, scripts, or code into freshly invented folders instead of the location the codebase already uses for that artifact type

When `check-issue` then reviews that work, its review contract checks "missed contract items, regressions, overscoped work, unnecessary net complexity growth, weak or missing verification, behavior mismatches" — but it never explicitly checks for invented naming, invented abstraction types, or invented placement. So review passes the implementation as compliant with the plan even when it visibly drifts from the host codebase's own patterns.

## Expected Behavior

Regardless of which codebase the skills are invoked in, both `implement-issue` and `check-issue` should treat the host codebase's own infrastructure as a binding constraint:

- `implement-issue`: before editing, scan the host codebase enough to learn the naming conventions, existing abstraction types, and established placement patterns relevant to the work. Use those when introducing new code, helpers, modules, scripts, or documents. Only introduce a new name, a new abstraction type, or a new placement location when absolutely necessary, and surface the reason in the implementation summary so it is visible to the QA reviewer pass and to `check-issue`.
- `check-issue`: actively review the implementation against the host codebase's existing naming conventions, existing abstraction types, and established placement patterns. Flag invented names, invented abstraction types, and misplaced documents/scripts/code as findings unless the implementer has surfaced an explicit reason that holds up. Apply the same severity discipline already used for regressions and net complexity growth.
- Both skills: prefer reusing or reshaping what is already there over adding parallel paths, parallel names, parallel abstractions, or parallel placement locations.

## Violated Framework Intent

`implement-issue` already encodes a complexity-minimal posture ("prefer extending or reshaping existing code over bolting on parallel codepaths, duplicate helpers, or shadow abstractions") and `check-issue` already prioritizes "unnecessary net complexity growth". Both intents implicitly require the executor and the reviewer to know and respect the host codebase's own naming, abstraction, and placement patterns, but neither skill says so explicitly. Implementations and reviews are therefore allowed to drift from the host codebase's reality without violating any written rule.

## Why This Is Framework-Owned

The defect is in the skill contracts themselves, not in any single host codebase. The same gap shows up regardless of which codebase the skills are run inside, because it is the workflow definitions that decide what `implement-issue`'s editing/QA passes and `check-issue`'s review passes are required to consider. The skills can be fixed in their own source without knowing any host-codebase internals — the rule has to be written without referencing any specific framework or stack, while still requiring the executor and reviewer to be context-aware of whichever codebase the skills are currently running in.

## Broken Systemic Contract

Across both skills, the relevant sections enumerate exactly what each pass must read or check:

- `implement-issue` `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`: read the plan, inspect the live surfaces the plan references, check contract compliance, regressions, overscope, verification gaps, unnecessary duplication. None of these require an explicit scan of the host codebase's naming conventions, abstraction types, or placement patterns, and none require following them.
- `check-issue` `## Review Contract`, `## Review Standard`, `## What To Inspect`: prioritize missed contract items, regressions, overscoped work, unnecessary net complexity growth, weak or missing verification, and behavior mismatches. None of these require checking that the implementation followed the host codebase's existing naming conventions, abstraction types, or placement patterns.

The result is an under-specified contract on both sides: an implementer can satisfy every written requirement while inventing names, abstractions, and locations that clash with the host codebase, and a reviewer can sign the work off as compliant without ever judging that drift.

## Scope Of The Framework Problem

In scope:

- The `implement-issue` skill definition as it ships in both the Claude global skill folder and the Codex global skill folder.
- The `check-issue` skill definition as it ships in both the Claude global skill folder and the Codex global skill folder.
- The instruction wording that governs how every execution pass in `implement-issue` and every review pass in `check-issue` treats the host codebase's existing infrastructure, naming conventions, abstraction types, and placement patterns.

Out of scope (explicitly excluded):

- Adding new phases, new state prefixes, new file roles, new mental models, or new ceremony to either skill.
- Refactoring the existing sections beyond what is needed to land the new instruction.
- Changing `consult-issue`, `seed-issue`, or `merge-issue` (the `consult-issue` counterpart is tracked under a separate seed report).
- Any host-codebase-specific cleanup, naming convention work, or placement convention work.

## Recommended Direction

Add a single, low-overhead "host codebase scan and stay-inside" rule to both `implement-issue` and `check-issue`, in both their Claude and Codex copies. The rule's wording must not name any specific framework or stack so it applies uniformly to any codebase the skills are run inside; the behavior it mandates is the opposite of agnostic — every pass must actively learn how the current host codebase works and then keep its work inside that codebase's own infrastructure, naming conventions, abstraction types, and placement patterns where possible. Suggested shape:

For `implement-issue`:

- One short rule (a few sentences, or a tight bullet list) placed where it naturally extends an existing section. The strongest candidate is to add the rule at the top of `## Editing Standard` so it visibly governs the entire execution workflow and the mandatory QA reviewer pass below it, optionally mirrored as a single bullet inside `## Execution Workflow` step 3 and inside the QA reviewer's check list under `## Mandatory QA Reviewer Pass` so the QA pass is explicitly required to flag drift.
- Wording intent (not literal copy): before editing, scan the host codebase enough to understand its naming conventions, the abstraction types it already uses, and the established patterns for where documents, scripts, and code are placed; then implement using those same conventions, abstraction types, and locations. Do not introduce new naming conventions, new abstraction types, or new placement locations for documents/scripts/code unless the existing ones genuinely cannot meet the requirement. When a new convention, abstraction type, or placement location really is necessary, name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it.
- The mandatory QA reviewer pass must explicitly check for drift from the host codebase's existing naming conventions, abstraction types, and placement patterns, alongside the existing checks for contract compliance, regressions, overscope, verification gaps, and unnecessary duplication.

For `check-issue`:

- One short rule (a few sentences, or a tight bullet list) placed where it naturally extends an existing section. The strongest candidate is to add the rule inside `## Review Contract` (extending the prioritized list) and to mirror it inside `## Review Standard` so reviewers actively measure the implementation against the host codebase's existing patterns.
- Wording intent (not literal copy): when reviewing, scan the host codebase enough to understand its naming conventions, the abstraction types it already uses, and the established patterns for where documents, scripts, and code are placed; then judge the implementation against those patterns. Treat invented naming, invented abstraction types, and misplaced documents/scripts/code as findings unless the implementer has surfaced an explicit and defensible reason. Apply the same severity discipline already used for regressions and net complexity growth.

For both skills:

- Apply equivalent wording to both the Claude and Codex copies of each skill so the contract is symmetric across consultants and across phases.
- Do not introduce a new "infrastructure review lens", a new mandatory section in the implementation plan or the `## Review Addendum`, a new state prefix, or a new dedicated "infrastructure scan" pass with its own artifact. The scan must read as a lightweight, in-line expectation on every existing pass — a natural extension of `implement-issue`'s existing complexity-minimal editing posture and `check-issue`'s existing net-complexity priority — not as a new ceremony step.

## Acceptance Criteria

- `implement-issue`, in both the Claude global and Codex global copies, contains an explicit rule stating that every execution pass — start gate, execution workflow, editing, the mandatory QA reviewer pass — must first scan how the host codebase currently works (including its naming conventions, existing abstraction types, and established patterns for where documents/scripts/code are placed) and then implement using those same conventions, abstraction types, and locations, only deviating when absolutely necessary and naming the reason in the implementation summary.
- `check-issue`, in both the Claude global and Codex global copies, contains an explicit rule stating that every review pass must judge the implementation against the host codebase's existing naming conventions, existing abstraction types, and established placement patterns, and must treat invented naming, invented abstraction types, and misplaced documents/scripts/code as findings unless the implementer has surfaced a defensible reason.
- The mandatory QA reviewer pass in `implement-issue` is explicitly told to check for drift from the host codebase's existing naming conventions, abstraction types, and placement patterns, alongside its existing checks.
- In both skills, the rule visibly applies across all phases of the workflow, not just one. A reader of either skill should be able to see that the same scan-and-stay-inside expectation governs every pass.
- The rules' wording does not name any specific framework, stack, or repo, so they apply uniformly to any codebase the skills are run inside; at the same time, they require the executor and the reviewer to be context-aware of, and bound by, the actual infrastructure of whichever codebase the skills are currently running in.
- The rules live inside existing sections of each skill (`## Editing Standard`, `## Execution Workflow`, `## Mandatory QA Reviewer Pass` for `implement-issue`; `## Review Contract`, `## Review Standard` for `check-issue`), not in new sections.
- No new mental models, file roles, phases, prefixes, or required artifacts are added.
- The change is a small textual addition; surrounding rules are not rewritten.
- Both the Claude and Codex versions of each skill carry equivalent wording so the contract stays symmetric across consultants and across phases.

## Constraints And Exclusions

- Do not add a new section, new heading, new state prefix, or new artifact to either skill.
- Do not introduce a separate "infrastructure audit" pass, a separate gate, or a separate output requirement.
- Do not rephrase or restructure the existing `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`, `## Review Contract`, or `## Review Standard` beyond the minimal insertion needed.
- Do not change unrelated skills (`consult-issue` is tracked under its own seed report; `seed-issue` and `merge-issue` are out of scope here).
- Do not bake host-codebase-specific examples into the rule wording. The rule must remain wording-neutral across stacks while requiring behavior-specific context awareness inside each invocation.

## Sanitized Evidence Summary

- `implement-issue`'s `## Execution Workflow` and `## Editing Standard` already require integrating with existing code seams and avoiding parallel codepaths, but never name the host codebase's naming conventions, existing abstraction types, or established placement patterns as things the implementer must scan and follow.
- `implement-issue`'s `## Mandatory QA Reviewer Pass` enumerates QA checks (contract compliance, missed files, regressions, overscope, verification gaps, unnecessary duplication) that do not include drift from host-codebase naming, abstraction types, or placement patterns.
- `check-issue`'s `## Review Contract` and `## Review Standard` prioritize missed contract items, regressions, overscoped work, unnecessary net complexity growth, weak or missing verification, and behavior mismatches, but do not require the reviewer to judge the implementation against the host codebase's existing naming conventions, abstraction types, or placement patterns.
- The same workflow contracts are mirrored in the Codex copies of both skills, so the gap is symmetric across consultants and across phases and is therefore a framework-level, not consultant-level, defect.

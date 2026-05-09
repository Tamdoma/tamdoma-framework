# Planning Plan — fix-check-implement-issue

## User Intent Snapshot

- **Requested change:** Add a single, low-overhead "host codebase scan and stay-inside" rule to `implement-issue` and `check-issue` (both Claude and Codex copies) so every execution pass and every review pass actively scans the host codebase's naming conventions, existing abstraction types, and established placement patterns for documents/scripts/code, and then keeps its work inside those patterns.
- **Outcome sought:** Implementations land using the host codebase's own naming, abstraction types, and placement patterns instead of inventing parallel ones. Reviews actively flag any drift. New names, new abstraction types, and new file/doc/script locations are still allowed, but only when the host codebase does not already provide a primitive that fits — and the reason must be visible in the implementation summary or `## Review Addendum`.
- **Why this matters now:** Without an explicit scan, both skills already produce technically correct work that quietly drifts from host-codebase conventions (off-pattern helper names, fresh wrapper layers, freshly invented folders for docs/scripts/code), and the reviewer signs the work off because the review contract never required that check. Across many issues, this is silent net complexity growth that compounds.
- **Constraints and exclusions:** No new mental models, phases, file roles, state prefixes, or extra ceremony. The rule is an in-line expectation on existing passes — start gate, execution workflow, editing standard, mandatory QA reviewer pass, review contract, review standard — not a new dedicated pass, gate, lens, or artifact. Wording must not name any specific framework or stack so it applies to any host codebase, but the behavior it mandates is context-specific to whichever codebase the skills are running inside. Do not touch `consult-issue`, `seed-issue`, or `merge-issue`. Do not refactor surrounding rules beyond the minimal insertion. Preserve existing wording differences between the Claude and Codex copies (for example, the Codex `check-issue` Review Addendum already records reviewer identity fields the Claude copy does not — that asymmetry is preexisting and out of scope here).
- **User clarification (binding):** The new rule does not forbid creating new code, new helpers, new modules, new scripts, new documents, or new folders. It forbids inventing them when the host codebase already provides a primitive (a name, an abstraction type, a placement convention) that fits. New names, abstraction types, or placement locations are allowed only when no existing primitive in the host codebase can carry the requirement, and the reason for introducing them must be made visible to the QA reviewer pass and to `check-issue`.
- **Decision trigger:** Approve the planning synthesis when both consultants agree on (a) which exact sections of `implement-issue` and `check-issue` carry the new wording, (b) whether the rule is single-anchored or mirrored across multiple sections, (c) how the "new is allowed only when no existing primitive fits" carve-out is phrased without becoming a loophole, and (d) how implementer-side reasons for deviation are surfaced so reviewers can judge them.

## Scope

In scope:

- `implement-issue` skill definition in the Claude global skill folder (`C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`) and the Codex global skill folder (`C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`).
- `check-issue` skill definition in the Claude global skill folder (`C:\Users\ijura\.claude\skills\check-issue\SKILL.md`) and the Codex global skill folder (`C:\Users\ijura\.codex\skills\check-issue\SKILL.md`).
- The wording governing how every execution pass in `implement-issue` and every review pass in `check-issue` treats the host codebase's existing infrastructure, naming conventions, abstraction types, and placement patterns for documents, scripts, and code.
- The mandatory QA reviewer pass in `implement-issue` — its check list must explicitly include drift from host-codebase naming, abstraction types, and placement patterns.

Out of scope:

- New phases, state prefixes, file roles, mental models, or required artifacts.
- Refactoring or rewriting the existing `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`, `## Review Contract`, or `## Review Standard` beyond the minimal insertion needed.
- Changes to `consult-issue`, `seed-issue`, or `merge-issue` (the `consult-issue` counterpart is tracked under a separate seed report).
- Synchronizing the preexisting Codex-only reviewer identity fields in the Codex `check-issue` Review Addendum template into the Claude copy (preexisting asymmetry, separate question).
- Any host-codebase-specific cleanup, naming convention work, or placement convention work in any consumer repo.

## Non-Goals

- Naming or recommending any specific framework, stack, language, or directory layout in the rule's wording.
- Adding a new "infrastructure review lens" alongside the existing six review lenses.
- Adding a new mandatory section to the implementation plan or the `## Review Addendum`.
- Mandating a specific reasoning template implementers must use when they introduce a new name, abstraction, or location — only that the reason is visible.

## Deliverables

1. Updated `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md` carrying the new rule.
2. Updated `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md` carrying the equivalent rule.
3. Updated `C:\Users\ijura\.claude\skills\check-issue\SKILL.md` carrying the new rule.
4. Updated `C:\Users\ijura\.codex\skills\check-issue\SKILL.md` carrying the equivalent rule.
5. Equivalent wording across the Claude and Codex copies of each skill so the contract stays symmetric across consultants and across phases (preserving preexisting Codex-only reviewer-identity additions in `check-issue`).

## Inputs Reviewed

- Imported portable seed report: `issues/P-draft-fix-check-implement-issue.md` (full source for this brief).
- Live skill source: `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`.
- Live skill source: `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`.
- Live skill source: `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`.
- Live skill source: `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`.
- Repo-level context: `D:\Code\Tamdoma\tamdoma-framework\CLAUDE.md` (workflow conventions) and `C:\Users\ijura\.claude\CLAUDE.md` (global rules: scope and diffs, DRY, KISS/YAGNI).

## Findings

1. The four skill files already encode a complexity-minimal posture (`implement-issue` `## Editing Standard` rule 3: "Implement organically: prefer extending or reshaping existing code over bolting on parallel codepaths, duplicate helpers, or shadow abstractions") and a net-complexity priority on review (`check-issue` `## Review Contract` lists "unnecessary net complexity growth" as a prioritized lens). These intents implicitly require host-codebase awareness but never name naming conventions, existing abstraction types, or placement patterns as things the implementer must scan and follow or the reviewer must judge against.
2. `implement-issue` `## Execution Workflow` step 4 already says "Prefer integrating with existing seams over adding parallel paths." That covers code seams only. It does not extend to where docs go, where scripts go, what helpers are named, or which abstraction style the codebase already uses.
3. `implement-issue` `## Mandatory QA Reviewer Pass` step 3 enumerates QA checks: contract compliance, missed files, regressions, overscoped changes, verification gaps, unnecessary duplication. It does not include drift from host-codebase naming, abstraction types, or placement patterns.
4. `check-issue` `## Review Contract` and `## Review Standard` enumerate review priorities: missed contract items, regressions, overscoped work, unnecessary net complexity growth, weak or missing verification, behavior mismatches. None of these require judging the implementation against the host codebase's existing naming conventions, abstraction types, or placement patterns.
5. The two copies of each skill (Claude and Codex) are nearly word-for-word identical for the affected sections of `implement-issue`. The Codex `check-issue` `## Review Addendum Format` adds reviewer identity fields (`Checked by agent`, `Checker LLM`, `Addendum authored by`) that the Claude copy does not carry — this asymmetry is preexisting and is not part of this issue.
6. The seed report's recommended anchor points are the natural fit: top of `## Editing Standard` (the rule visibly governs the whole editing workflow and the QA pass below it), one bullet inside `## Execution Workflow` step 3 or 4 so the scan is part of the live-surface inspection that already happens, and one bullet inside `## Mandatory QA Reviewer Pass` step 3 so QA is explicitly told to flag drift. For `check-issue`, the natural fit is one bullet inside `## Review Contract`'s prioritized list mirrored as a sentence inside `## Review Standard` so the reviewer measures the implementation against the host codebase's patterns.
7. The user clarification reframes the rule so it is not a "do not create" rule but a "do not invent when an existing primitive already fits" rule. Wording must reflect that explicitly so the rule does not chill legitimate new work and so reviewers do not flag necessary new names/abstractions/locations as findings.

## Decision Framing

The planning decision is shape and placement, not whether to act. The seed report is approved in principle. Open forks for the consultant pass to debate:

1. **Anchor strategy.** Single anchor (one rule at the top of `## Editing Standard` for `implement-issue` and inside `## Review Contract` for `check-issue`) versus mirrored anchors (the rule's gist also appears as one bullet inside `## Execution Workflow`, `## Mandatory QA Reviewer Pass`, and `## Review Standard`). Tradeoff: a single anchor is the cleanest minimal insertion; mirrored anchors make the expectation visible at every pass without rewriting surrounding prose.
2. **Carve-out wording.** How to phrase the "new is allowed when no existing primitive fits" carve-out so it is not a loophole. Candidate framings: "only when the existing ones genuinely cannot meet the requirement", "only when the host codebase does not already provide a primitive for it", "only when reuse would distort the existing pattern more than introducing the new one would". The chosen phrasing must require a visible reason in the implementation summary or `## Review Addendum`.
3. **Visibility of deviation reasons.** Where the implementer surfaces the reason for a new name, abstraction, or location. Options: in the implementation terminal output only; in the implementation `plan.md`; under `## Review Addendum`; under `## Addendum Log`. Tradeoff: capturing it in the implementation `plan.md` or `## Review Addendum` makes it durable for `check-issue`; capturing only in terminal output is less durable but matches the "no new artifact" constraint.
4. **QA reviewer pass scope.** Whether `## Mandatory QA Reviewer Pass` step 3 gets one new bullet ("drift from host-codebase naming, abstraction types, or placement patterns") or whether the existing "unnecessary duplication" bullet is reshaped to absorb that idea. Tradeoff: a new bullet is the most visible and the seed report's stated expectation; reshaping is a smaller textual delta but risks burying the new requirement.
5. **Symmetry stance toward the preexisting Codex-only reviewer identity fields.** Confirm those stay as-is and are not touched by this issue. Both consultants must agree this is preexisting asymmetry and out of scope.

## Detailed Checklist

### Workstream A — Wording for `implement-issue`

- [ ] Draft the canonical "host codebase scan and stay-inside" rule for `implement-issue` in stack-neutral wording.
  - [ ] Rule must require an active scan of host-codebase naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code before editing.
  - [ ] Rule must require implementing using those same conventions, abstraction types, and placement patterns where the host codebase already has a primitive that fits.
  - [ ] Rule must explicitly allow new names, new abstraction types, and new placement locations when no existing primitive in the host codebase fits.
  - [ ] Rule must require that the reason for any such deviation is visible in the implementation summary so the QA reviewer pass and `check-issue` can judge it.
- [ ] Decide the anchor strategy for `implement-issue`:
  - [ ] confirm primary anchor (recommended: top of `## Editing Standard`)
  - [ ] decide whether to mirror as a single bullet inside `## Execution Workflow` step 3 or 4
  - [ ] decide whether to mirror as a single bullet inside `## Mandatory QA Reviewer Pass` step 3
- [ ] Decide where the implementer's deviation reason is recorded (recommended: implementation summary surfaced in the terminal-facing output and, when material, the implementation `plan.md`).
- [ ] Apply the chosen wording to `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md`.
- [ ] Apply equivalent wording to `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md`.

### Workstream B — Wording for `check-issue`

- [ ] Draft the canonical "host codebase scan and judge against" rule for `check-issue` in stack-neutral wording.
  - [ ] Rule must require the reviewer to scan the host codebase's naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code before judging.
  - [ ] Rule must require the reviewer to judge the implementation against those patterns.
  - [ ] Rule must require that invented naming, invented abstraction types, and misplaced documents/scripts/code are treated as findings unless the implementer has surfaced an explicit and defensible reason that holds up against the carve-out.
  - [ ] Rule must apply the same severity discipline already used for regressions and net complexity growth.
- [ ] Decide the anchor strategy for `check-issue`:
  - [ ] confirm primary anchor (recommended: extend the prioritized list in `## Review Contract`)
  - [ ] decide whether to mirror as a sentence inside `## Review Standard`
- [ ] Apply the chosen wording to `C:\Users\ijura\.claude\skills\check-issue\SKILL.md`.
- [ ] Apply equivalent wording to `C:\Users\ijura\.codex\skills\check-issue\SKILL.md`, preserving the preexisting Codex-only reviewer identity fields in `## Review Addendum Format`.

### Workstream C — Symmetry and minimality

- [ ] Verify that the Claude and Codex copies of `implement-issue` carry equivalent rule wording.
- [ ] Verify that the Claude and Codex copies of `check-issue` carry equivalent rule wording (apart from the preexisting reviewer identity fields).
- [ ] Verify that no new section, heading, state prefix, or required artifact has been introduced.
- [ ] Verify that surrounding rules in `## Execution Workflow`, `## Editing Standard`, `## Mandatory QA Reviewer Pass`, `## Verification Standard`, `## Review Contract`, and `## Review Standard` are not rewritten beyond the insertion.
- [ ] Verify the rule's wording does not name any specific framework, stack, repo, or directory layout.

### Workstream D — Verification

- [ ] Read each updated skill file end-to-end to confirm the new rule reads as a natural extension of the existing complexity-minimal posture.
- [ ] Confirm in `implement-issue` that the rule visibly governs the start gate, execution workflow, editing standard, and mandatory QA reviewer pass without duplicating itself.
- [ ] Confirm in `check-issue` that the rule visibly governs both the review contract and the review standard.
- [ ] Confirm a reader can see that the same scan-and-stay-inside expectation governs every pass, not just one.
- [ ] Confirm that legitimate new work (where no existing primitive fits) is not blocked or framed as a finding by default.

## Acceptance Criteria

- `implement-issue`, in both the Claude global and Codex global copies, contains an explicit rule stating that every execution pass — start gate, execution workflow, editing, the mandatory QA reviewer pass — must first scan how the host codebase currently works (its naming conventions, existing abstraction types, and established patterns for where documents/scripts/code are placed) and then implement using those same conventions, abstraction types, and locations, only deviating when no existing primitive fits and naming the reason in the implementation summary.
- `check-issue`, in both the Claude global and Codex global copies, contains an explicit rule stating that every review pass must judge the implementation against the host codebase's existing naming conventions, existing abstraction types, and established placement patterns, and must treat invented naming, invented abstraction types, and misplaced documents/scripts/code as findings unless the implementer has surfaced a defensible reason that holds up against the carve-out.
- The mandatory QA reviewer pass in `implement-issue` is explicitly told to check for drift from the host codebase's existing naming conventions, abstraction types, and placement patterns, alongside its existing checks.
- In both skills, the rule visibly applies across all phases of the workflow, not just one. A reader of either skill can see that the same scan-and-stay-inside expectation governs every pass.
- The rule's wording does not name any specific framework, stack, or repo, so it applies uniformly to any codebase the skills are run inside.
- The rule explicitly allows new names, new abstraction types, and new placement locations when the host codebase does not already provide a primitive that fits, and requires the reason to be visible to the QA reviewer pass and to `check-issue`.
- The rules live inside existing sections of each skill (`## Editing Standard`, `## Execution Workflow`, `## Mandatory QA Reviewer Pass` for `implement-issue`; `## Review Contract`, `## Review Standard` for `check-issue`), not in new sections.
- No new mental models, file roles, phases, prefixes, or required artifacts are added.
- The change is a small textual addition; surrounding rules are not rewritten.
- Both the Claude and Codex versions of each skill carry equivalent wording so the contract stays symmetric across consultants and across phases. Preexisting Codex-only reviewer identity fields in the Codex `check-issue` Review Addendum format remain unchanged.

## Done Means

- Both planning consultant files (`planning/claude.md` and `planning/codex.md`) carry substantive independent positions and substantive `## Rebuttal Addendum` sections.
- Planning synthesis has produced one merged `planning/plan.md` with a finalized `## Decision`.
- The issue root has advanced from `P-draft-fix-check-implement-issue` through `P-synth-fix-check-implement-issue` to `I-draft-fix-check-implement-issue` once planning synthesis is approved and implementation consult begins.
- The implementation phase will then own the actual edits to the four `SKILL.md` files; this planning phase only owns the decision.

## Addendum Log

- 2026-05-09 — Issue created from imported portable seed report `issues/P-draft-fix-check-implement-issue.md`. User clarification recorded: the rule is not a prohibition on creating new code, helpers, modules, scripts, documents, or folders. It is a prohibition on inventing them when the host codebase already provides a primitive that fits. New work is allowed when no existing primitive fits, with the reason made visible to the QA reviewer pass and to `check-issue`.

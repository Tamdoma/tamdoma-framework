# Position

The implementation should stay a skill-text-only repair to both `check-issue` trees. The planning decision is already specific enough to execute: preserve one literal `## Review Addendum` H2 container, add owned `### Review - Claude` / `### Review - Codex` subsections, aggregate all unchecked required-fix items across present reviewer subsections, compose the phase deterministically, and require fresh-read-before-write before any verdict or phase write. `planning/plan.md`

The current `implementation/plan.md` is still the import-time scaffold: it says planning was not synthesized, treats Fork A/Fork B as unresolved, and leaves the ordered execution structure provisional. Implementation synthesis should rewrite that brief before execution so `implement-issue` receives one current contract instead of inheriting a stale scaffold plus a separate planning brief. `issues/check-verdict-ownership/implementation/plan.md`

The smallest safe executable change is to replace the old single-writer addendum wording in `## Review Standard` steps 6-7 and `## Review Addendum Format` in both live skill copies. The old text still says to maintain exactly one active `## Review Addendum` section and refresh it with the current summary, which is the clobbering lane this issue exists to close. `~/.codex/skills/check-issue/SKILL.md`

# Recommended Direction

Rewrite `implementation/plan.md` during synthesis into a concrete execution contract with four workstreams:

1. **Plan catch-up.** Replace the stale pending status with the planning synthesis outcome. Keep the inherited intent, but remove references to unresolved Fork A/Fork B and make the direct two-tree skill edit the selected path. `planning/plan.md`
2. **Codex skill edit.** Update `~/.codex/skills/check-issue/SKILL.md` in place: step 6 should compute target state from all present reviewer subsections; step 7 should require fresh reads of live `plan.md` and `state.yaml`, reconcile peer writes, and persist only the current reviewer-owned subsection plus allowed verified checkbox flips. `~/.codex/skills/check-issue/SKILL.md`
3. **Claude skill edit.** Apply the same wording to `~/.claude/skills/check-issue/SKILL.md`, differing only where the current tree's reviewer identity must say `Claude` instead of `Codex`. `~/.claude/skills/check-issue/SKILL.md`
4. **Verification.** Diff the two edited review sections, verify downstream readers still find the literal `## Review Addendum`, and run a text walkthrough proving divergent reviewer outcomes compose to `C-fix` without a self-loop writer call. `issues/.scripts/lifecycle.ts`

Do not edit `issues/.scripts/lifecycle.ts`. It already supplies the allowed transitions and writer functions, and `C-ready -> C-fix`, `C-fix -> C-ready`, `C-ready -> D-merge`, and `C-fix -> D-merge` are already the relevant legal transitions. Same-phase outcomes are no-write holds because self-loops are not listed in `allowedTransitions`. `issues/.scripts/lifecycle.ts`

Do not run or alter the init-issues payload refresh path. `.claude/workflow/scripts/refresh-init-issues-payload.ts` copies only `issues/.scripts` payload files, not skill `SKILL.md` text. `.claude/workflow/scripts/refresh-init-issues-payload.ts`

Do not coordinate edits to `implement-issue` or `consult-issue`. The selected H2 container preserves their literal `## Review Addendum` lookup/preservation contract, and the new per-reviewer subsections stay under that existing surface. `~/.codex/skills/implement-issue/SKILL.md`; `~/.codex/skills/consult-issue/SKILL.md`

# Risks

- **Stale implementation brief risk:** executing from the current scaffold would preserve obsolete "planning pending" and unresolved-fork language. Synthesis should repair the brief before implementation starts. `issues/check-verdict-ownership/implementation/plan.md`
- **Cross-tree drift:** hand-editing two home-directory skill copies can leave semantically different rules. The implementation plan should require a focused section diff, with only reviewer identity text allowed to differ. `~/.codex/skills/check-issue/SKILL.md`; `~/.claude/skills/check-issue/SKILL.md`
- **Illegal self-loop risk:** wording like `C-fix -> C-fix` can suggest a writer call that `allowedTransitions` rejects. The implementation should say same-phase results are no-write holds. `issues/.scripts/lifecycle.ts`
- **Checklist ownership confusion:** reviewers own verdict prose, metadata, and fix-item set changes in their own subsection, while implementer/QA may check verified items. The wording must separate those authorities so a stale reviewer rewrite does not undo verified checkbox progress and an implementer write does not rewrite a verdict. `planning/plan.md`
- **Over-scoped distribution risk:** changing lifecycle scripts or refresh payloads would add blast radius without serving the selected plan. The payload script's file list is scripts-only. `.claude/workflow/scripts/refresh-init-issues-payload.ts`

# Simpler Alternative

The simpler alternative is to leave `implementation/plan.md` as a scaffold and implement directly from `planning/plan.md`. I do not recommend that. It saves one synthesis rewrite but makes the execution contract split-brained: `implementation/plan.md` still says the forks are pending while `planning/plan.md` says they are resolved.

The better low-complexity path is a short implementation synthesis that rewrites only the stale parts of `implementation/plan.md`, then a two-file skill edit. That keeps the canonical execution file current without adding new code paths, helper scripts, or downstream reader changes.

# Checklist

- [ ] Rewrite `implementation/plan.md` from pending scaffold to current execution contract, carrying the resolved planning decision and removing unresolved Fork A/Fork B language.
- [ ] In both `check-issue` skill copies, replace the single shared verdict model with one preserved `## Review Addendum` container and reviewer-owned `### Review - Claude` / `### Review - Codex` subsections.
- [ ] State that each reviewer creates or refreshes only its own subsection and never rewrites the peer subsection.
- [ ] State that all unchecked required-fix items across all present reviewer subsections are mandatory repair inputs until verified-and-checked.
- [ ] State the implementer/QA exception for checking verified fix items without altering reviewer verdict prose, metadata, or peer content.
- [ ] Replace the old step-6 phase mapping with deterministic composition: any present reviewer subsection with open required fixes targets `C-fix`; clean present subsections mean merge-ready hold in `C-ready` or `C-fix`.
- [ ] State that same-phase outcomes are no-write holds and that a normal review never advances to `D-merge`.
- [ ] Require a fresh read of live `implementation/plan.md` and `state.yaml` immediately before verdict or phase writes, followed by reconcile-not-clobber behavior.
- [ ] Verify `implement-issue` and `consult-issue` still resolve/preserve the literal `## Review Addendum` heading.
- [ ] Verify the two edited `check-issue` sections are byte-aligned except reviewer identity text.
- [ ] Walk through the divergent-reviewer scenario and show the composed result lands on `C-fix` by rule, not write order.

## Rebuttal Addendum

Claude's implementation position is directionally right and sharper than my initial position on the concrete skill-text patch. I accept its recommendation to show both `### Review - Claude` and `### Review - Codex` subsections in both trees' `## Review Addendum Format` block. That makes the desired two-subsection shape visible from either reviewer tree and reduces the persistent cross-tree difference to the imperative identity line, which is a better fit than letting each tree show only its own subsection. `~/.claude/skills/check-issue/SKILL.md`; `~/.codex/skills/check-issue/SKILL.md`

I also agree that demoting each nested checklist heading to `#### Fix Checklist` is acceptable, provided implementation verification confirms the downstream reader still treats the active `## Review Addendum` and its sub-checklists as mandatory repair inputs. The live `implement-issue` contract reads the active `## Review Addendum` and its open checklist items and sub-checklists generically, rather than anchoring on a literal `### Fix Checklist` heading depth. `~/.codex/skills/implement-issue/SKILL.md`

The main thing I would not let Claude's line-range precision obscure is the stale execution brief. `implementation/plan.md` still says planning is pending, Fork A/Fork B are unresolved, and the ordered execution structure is provisional. Before implementation begins, synthesis should rewrite that file into the current execution contract. Otherwise `implement-issue` would receive a contradictory canonical execution brief even though the inherited planning decision is settled. `issues/check-verdict-ownership/implementation/plan.md`; `planning/plan.md`

I would also soften two implementation details from Claude's proposed direction:

1. Target section anchors, not fixed line numbers. The live in-scope surfaces are `## Review Standard` steps 6-7 and `## Review Addendum Format`; line numbers are useful evidence from this pass but should not become the execution contract because they drift as soon as nearby text changes. `~/.claude/skills/check-issue/SKILL.md`
2. Normalize the sample block to plain ASCII fenced markdown when synthesizing. Claude's rendered proposal appears to include an invisible/fence-protecting character before the inner code fences in this transcript; whether that is a display artifact or authored text, the implementation plan should require ordinary markdown fences and no hidden characters in `SKILL.md`. `~/.claude/skills/check-issue/SKILL.md`; `~/.codex/skills/check-issue/SKILL.md`

Claude's "only writer call a normal review ever makes is `C-ready -> C-fix`" is consistent with the synthesized planning decision as long as the wording also preserves the legal no-write holds: open fixes while already in `C-fix` hold without calling the writer, clean present subsections hold merge-ready in the current review phase, and `D-merge` remains reserved for a separate explicit operator-approved invocation. The live lifecycle writer rejects self-loops and allows only the listed transitions, so the implementation should phrase same-phase outcomes as holds rather than transitions. `issues/.scripts/lifecycle.ts`

With those refinements, the synthesis should largely merge Claude's concrete edit recipe with my plan-catch-up requirement: first rewrite `implementation/plan.md` so the canonical execution brief is current, then edit both `check-issue` trees in the three section-anchored surfaces, then verify downstream heading preservation, cross-tree drift, and the divergent-review walkthrough.

## Addendum Log

- 2026-06-01 - Scaffold created during issue import. Awaiting implementation phase.
- 2026-06-01 - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding docs, and live framework surfaces; peer implementation position not read.
- 2026-06-01 - Codex implementation rebuttal written against Claude's independent implementation position only; Claude's rebuttal addendum was not read.

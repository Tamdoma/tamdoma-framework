# Position

The implementation phase should not jump straight to editing `issues/00-browser-platform-tracker.md` or running `merge-issue`. The approved planning decision says the next durable step is implementation planning: convert the synthesized planning plan into an execution brief that can be reviewed, rebutted, synthesized, and then approved as `I-ready`.

The current `implementation/plan.md` is still a placeholder. Codex's implementation position is that the implementation plan must be rewritten around one narrow first deliverable: **Band 0 tracker-truth preflight**. Band 0 is the only implementation work this issue itself should own. Bands 1 through 4 are workflow handoffs after Band 0 is committed, not direct code changes to perform inside this issue's implementation.

That boundary matters because the planning synthesis explicitly requires Band 0 to be committed as this tracker issue's own self-contained change before `merge-issue` runs on 05 or 10. If the implementation plan also tries to execute the merge/check workflows, it risks mixing this issue's tracker cleanup with other issue closures and blurring ownership. The cleaner execution contract is:

1. Rewrite the tracker file narrowly.
2. Verify the tracker no longer misleads operators.
3. Commit the Band 0 tracker edit under this issue.
4. Hand off the next workflow action: `merge-issue` on issue 05, then issue 10.

# Recommended Direction

Rewrite `implementation/plan.md` into a concrete Band 0 execution brief with the inherited intent from `planning/plan.md`, then synthesize implementation positions before execution. The implementation plan should make `issues/00-browser-platform-tracker.md` the only file targeted for Band 0 content edits.

The execution brief should specify these exact tracker edits:

- Correct issue 10 lifecycle wording so it is merge-ready, not already merged.
- Add a checkbox legend that distinguishes "current phase complete" from "program workflow closed."
- Annotate the `04 -> 05` graph relationship as historical, preserving the scope-amendment reason rather than silently erasing the old sequence.
- Add explicit "open after issue 10 merges" gates for request-interception activation and the `eval` request-mutation gap.
- Add a `set_geolocation` audit-debt pointer under issue 07.
- Add a one-line note that issue 08 is reserved.

The implementation plan should also define the verification work:

- Confirm the tracker no longer describes issue 10 as both merged and `D-merge`.
- Confirm no follow-on language can be read as unlocked before its parent gate.
- Confirm the issue 08 reservation is visible.
- Confirm `set_geolocation` remains documented as shipped in issue 05 and audit debt for issue 07.
- Confirm no numbered issue internals were modified.
- Confirm the implementation handoff still names `merge-issue` on 05 as the next workflow action after Band 0 is committed.

After Band 0 is executed and committed, this issue's implementation should stop. It should not run Band 1 or Band 2 itself unless the synthesized implementation plan explicitly scopes those as separate workflow handoffs rather than this issue's own file edits.

# Risks

- **Scope creep in the tracker edit.** The tracker has many stale-looking lines, but Band 0 is limited to immediate truth hazards. Broad cleanup would violate the approved plan.
- **Accidental workflow execution.** Running `merge-issue` during this issue's implementation would mix tracker-preflight ownership with issue 05 or 10 closure ownership.
- **Ambiguous checkbox wording.** The legend must clarify existing meaning without requiring a full checkbox convention migration.
- **Historical dependency loss.** Rewriting the dependency graph too aggressively could erase why 05 advanced before 04. The implementation should annotate, not silently delete.
- **Premature follow-on creation.** Band 0 should add gates only; it must not create or promote follow-on issue roots.
- **Commit-boundary failure.** If Band 0 tracker edits remain uncommitted when later merge workflows run, the history becomes muddied.
- **Main/worktree drift.** The issue folder exists in the active worktree while the main checkout currently has the standalone tracker file. Any later prefix transition or merge must respect the consult workflow's sync and duplicate-root rules.

# Simpler Alternative

The simpler alternative is to edit the tracker immediately from the planning checklist and skip implementation-phase synthesis. That would probably produce the same six tracker text changes.

Codex does not recommend it because the workflow is already in `I-draft`, the implementation brief is placeholder-only, and the approved planning decision explicitly says implementation planning is next. A short but complete implementation-plan synthesis gives the executor a clean file-edit contract and prevents the Band 0 commit from blending into Band 1 merge work.

# Checklist

- [ ] Keep the issue root in `I-draft` after this pass because Codex's implementation rebuttal remains pending and the peer implementation position still needs its workflow steps.
- [ ] Rewrite `implementation/plan.md` during synthesis before execution.
- [ ] Inherit the approved `planning/plan.md` intent:
  - [ ] This issue owns a narrow Band 0 tracker-truth preflight.
  - [ ] Bands 1 through 4 are ordered workflow handoffs after Band 0.
  - [ ] Do not rewrite issue 03, 05, 09, or 10 internals.
  - [ ] Do not create follow-on issue roots during Band 0.
- [ ] Limit Band 0 content edits to `issues/00-browser-platform-tracker.md`.
- [ ] Specify the six Band 0 edits in `implementation/plan.md`:
  - [ ] Fix issue 10 as merge-ready, not merged.
  - [ ] Add checkbox semantics legend.
  - [ ] Annotate `04 -> 05` as historical.
  - [ ] Gate both issue 10 follow-ons on issue 10 merge completion.
  - [ ] Add `set_geolocation` audit-debt pointer under issue 07.
  - [ ] Add issue 08 reserved-slot note.
- [ ] Specify preservation constraints:
  - [ ] Keep the program intent section intact unless directly needed for Band 0 wording.
  - [ ] Preserve issue 05's explanation that `set_geolocation` shipped through the scope amendment.
  - [ ] Preserve issue 09's no-framework-owned-secret-backend posture.
  - [ ] Preserve issue 10's contract-only scope and non-activation language.
  - [ ] Preserve follow-on separation from parent contract issues.
- [ ] Specify verification:
  - [ ] Run `git --no-pager diff -- issues/00-browser-platform-tracker.md`.
  - [ ] Search the tracker for `implemented and merged (` and confirm the issue 10 contradiction is gone.
  - [ ] Search for issue 08 and confirm the reserved-slot note is present.
  - [ ] Search for `set_geolocation` and confirm both shipped-under-05 and audit-under-07 meanings are present.
  - [ ] Search for `Open after issue 10 merges` or equivalent gate language for both request-interception activation and `eval` gap follow-ons.
  - [ ] Confirm no numbered issue internals changed in the Band 0 diff.
  - [ ] Confirm the next workflow handoff remains `merge-issue` on `D-merge-05-pack-promotion`.
- [ ] Specify commit handling:
  - [ ] Commit Band 0 tracker edits as this tracker issue's own self-contained change.
  - [ ] Do not run `merge-issue` on issue 05 or 10 before that commit exists.
  - [ ] Leave later merge/check actions to their owning workflow commands after this issue reaches the appropriate execution point.

## Rebuttal Addendum

Claude's independent implementation position is stronger than the placeholder implementation plan and aligns with Codex on the most important boundary: this issue should execute Band 0 only, touching `issues/00-browser-platform-tracker.md` in one self-contained commit, while Bands 1-4 remain downstream workflow handoffs.

Codex accepts Claude's three correctness hinges:

1. **One file, six edits, one commit.** This is exactly the right implementation ownership boundary for Band 0.
2. **Preserve tracker shape.** The implementation should avoid heading churn, list restyling, or graph rewrites beyond the approved six edits.
3. **Verify by re-read and diff.** This is a markdown tracker repair, so human-readable verification plus scoped diff inspection is more appropriate than inventing tests.

Codex also accepts several useful specifics from Claude's position: put the checkbox legend directly under `## Execution Order`, put the historical `04 -> 05` note below the dependency graph rather than inside the ASCII code block, insert the issue 08 reservation between 07 and 09 without a checkbox, and append follow-on gates to the existing follow-on descriptions. Those choices minimize diff size and preserve the tracker structure.

The one place Codex would narrow Claude's wording is the proposed commit requirement inside the implementation plan. The plan should require a single self-contained Band 0 commit, but it should not make the exact commit message body normative. A proposed message is useful as guidance; the execution contract should be "one commit that names the six edits and touches only `issues/00-browser-platform-tracker.md`." Requiring a verbatim multi-line commit message adds review surface without improving the tracker.

Codex would also push back on Claude's "acceptable" simpler alternative of dropping Edit 6. The approved planning synthesis made issue 08 reservation part of Band 0 acceptance criteria. Deferring it would create a mismatch between planning approval and implementation execution, and the implementation plan should not reopen that scope unless the user explicitly re-approves a narrower Band 0. Edit 6 is cheap, visible, and already approved; keep it.

One additional verification detail should be added during synthesis: before editing, check whether `issues/00-browser-platform-tracker.md` has changed since the implementation positions were written. Claude mentions this as a pre-execution item, and Codex agrees. The final execution brief should require a quick diff/status check so the executor does not overwrite concurrent tracker edits.

Net position after rebuttal: adopt Claude's concrete six-edit execution structure, keep Band 0 as one markdown-only commit, preserve the exact tracker shape, include the pre-edit freshness check, keep all six edits including issue 08, and treat Claude's commit message as a suggested template rather than a required literal.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal narrows the implementation disagreement to one real fork and a few synthesis refinements. Codex accepts the refinements:

1. Text-search verification should be primary, with human re-read and markdown rendering as secondary checks.
2. `implementation/plan.md` must be rewritten and approved before execution starts.
3. Structural preservation constraints and content preservation constraints should both appear in the synthesized implementation plan.
4. Claude's proposed edit wording should be treated as useful default wording for synthesis, not as locked text.
5. Verification should cover both the tracker file and the implementation plan's downstream handoff text.

Codex also accepts Claude's point that concrete wording drafts reduce synthesis ambiguity. The final plan can carry Claude's wording as proposed text while still allowing synthesis-level tuning where a shorter or clearer phrase better satisfies the approved planning decision.

Codex does not accept preserving "drop Edit 6" as an implementation fallback inside the execution plan. This is the one real remaining fork.

The reason is procedural as much as substantive. The approved planning synthesis made the issue 08 reserved-slot note one of Band 0's acceptance criteria, not an optional cleanup. Dropping it during implementation synthesis would silently narrow an approved planning decision after the user had already approved it. That is exactly the kind of scope drift this workflow is meant to prevent.

The substance also favors keeping it. Edit 6 is small, local, and low-risk. It adds one non-checkbox reserved-slot bullet between 07 and 09. It does not touch runtime behavior, issue internals, or follow-on activation. Its value is not that issue 08 is the most dangerous tracker defect; its value is that it closes a visible numbering gap while the tracker is already being repaired in a single bounded pass.

If future scope pressure truly requires dropping Edit 6, the right path is not to leave it as an executor-level fallback. The right path is to ask the user to approve a narrowed Band 0 or to amend the implementation synthesis explicitly. The default execution contract should remain six edits.

Net final Codex stance after the deeper exchange: synthesize Claude's concrete execution plan, use text-search verification plus structural/content preservation checks, keep the exact commit message as a suggested template, and keep all six approved Band 0 edits. No user choice is required unless someone wants to reopen the approved planning scope and remove Edit 6.

## Addendum Log

- 2026-04-24: Initial independent implementation position written by Codex from `implementation/plan.md`, approved `planning/plan.md`, and `issues/00-browser-platform-tracker.md`. Claude's implementation position was not intentionally reviewed for this pass.
- 2026-04-24: Rebuttal addendum written against Claude's independent implementation position. Claude's rebuttal addendum was not intentionally reviewed.
- 2026-04-24: Extra rebuttal-of-rebuttal addendum written at the user's explicit request after reading Claude's implementation rebuttal addendum. This is a deeper-debate note, not a new prerequisite for synthesis.

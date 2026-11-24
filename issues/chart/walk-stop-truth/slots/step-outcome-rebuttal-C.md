# Rebuttal: walk-stop-truth / step-outcome (Slot C)

## Q1 (#854, #848)

- **Reject A's `result: HALT`:** `OUTCOME_VALUES` is `['DONE', 'PARTIAL', 'FAILED']` (`log-facts.ts:30`, not `:29`), and `log-facts.ts:156-163` + `validate-phase-sequence.ts:346` branch on `FAILED`/`PARTIAL`/`DONE`. Adding a fourth outcome splits failure handling across every reader; adding `halt_code` (or `halt`) beside `result: FAILED` keeps one failure outcome.
- **Missing pitfalls in A+B's one-shot `SubagentStop` log-refusal:** I can accept a one-shot refusal as a 4a spend guard *only* if two unaddressed gaps are closed first:
  1. **Early-stop race (`subagentstop-skill.ts:90-105`):** When `SubagentStop` arrives before `PostToolUse:Skill` binds the forked receipt (`!dispatch`), the hook holds a `PendingSkillStop` and has no `handoff.outputs.log_path` to check or refuse on. The merge does not note that A+B's hook silently misses this race.
  2. **Unverified host mechanics:** `stop_hook_active` appears nowhere in `.claude/hooks/` today, and blocking `SubagentStop` after a worker already succeeded on `SubagentHandback` is unproved. Make this part of the shared Q4 host probe before committing to it.

## Q2 (#862)

- **Do not leave `repairs_used` open for the plan:** Merge line 21 notes A left `repairs_used` open while C deferred blocked rows. Decide now at charting: per-site `kind: "design"` findings (e.g., 360px header overflow) always write `design-review-request.json`, whereas a `same_design` pair involving a site that is *also* halting on home-photo convergence must not write `homepage-design-blocked.json` (and should not consume `DESIGN_REPAIR_ALLOWANCE` if `same_design` has no non-imagery reason).

## Q4 (#858)

- **Keep the 1-line `run.md` fix alongside the hook:** Merge line 40 rejects the `run.md` sentence as "per-skill prose." `dev-render-satellite/subroutines/phases/run.md:36` instructs the worker to run multi-minute `run-sites.ts` with zero invocation guidance; stating "run foreground or await host notification, never a `pgrep` wait loop" is not replacing a structural guard (past mistake #4), it prevents the worker from spawning the broken wait loop in the first place.
- **Leaf grouping (merge line 63):** Grouping Q1-worker and Q4 into one leaf is file overlap (`subagentstop-skill.ts`), not a real dependency. Run one shared charting probe on `SubagentStop` blocking + `stop_hook_active` + `TaskStop` access, then keep Q1 and Q4 as independent leaves (or split only if both end up implementing the same block helper).

## Q5 (#802) — Choice: **B + C3** (with two guards)

Given B's evidence, I switch from pure C to **B + C3** and reject A:

- **Why B + C3 beats pure C:** B is right that widening per-unit handoff output lists duplicates what each script writes and will break again on the next new file (`weave-manifest.json`, `.fontsource.json`, `display-copy-handoffs/*`). Checking HEAD confirms: `design-prep.ts:365-368` *already* declares `outputs.deliverable_dir` (`<site>/05-design-system/site-design/`), which `resolveStepOutputs` (`step-baseline.ts:64-87`) throws away whenever `work.items` is non-empty; and `terminal_snapshot` has zero readers outside `resolveRetryTransfers` (`step-commit.ts:46,161`). Committing changed blocklist-filtered paths under the closing phase's declared `outputs.deliverable_dir` root(s) at phase close lets us **delete** `resolveRetryTransfers`, `captureTerminalSnapshot`/`terminal_snapshot`, `stageDeletedDispatchFiles`, and root holds at close — solving C1, C2, C4, and ad-hoc prep helpers (`design-prep.ts`, `unit-outcomes.json`) by removal.
- **Why pure B is incomplete without C3 + two guards:**
  1. **C3 is mandatory:** `skill-completion.ts:923-926` skips commits for `actor === 'system'`. Without removing that skip (keeping `actor === 'user'` + `manual`/`internal` only), `foundation-init` still never commits.
  2. **Slot-close & parallelizable guard:** Commit only when a slot actually closes (never mid-slot while a sibling `computePhaseSlots` phase is running), and once at `advance-phase` close for `parallelizable` phases (also letting us delete `overlap_roots`). Direct-mode dispatches (no phase close) commit their `outputs.deliverable_dir` (falling back to `work.items` only when `deliverable_dir` is absent).
  3. **`held_files` (B's 1a question):** Once phase close commits the deliverable root and `stageDeletedDispatchFiles` is deleted, `git status` is the single home for uncommitted files; delete `held_files` and `held-files.ts` rather than keeping a shadow list.
- **Why reject A:** Refusing `completed` on open `held_files` keeps the broken hold machinery and blocks finished walks on holds that never caused the missing commits.

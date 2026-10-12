# Step commit ownership

## Question
Q1. How does a step commit know which files it owns: explicit produced-file records, or a file baseline captured at dispatch start and compared at completion?
Q2. When ownership cannot be proved, does the commit hold with a reason, or commit with a warning?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- [closed step-commits brief](../../../closed/phase-commits/step-commits/brief.md)
- [audit-dispatch-contracts](../../audit-dispatch-contracts/CHART.md) removes the `/seo/` trigger but not the defect

## Findings
- Without work-item paths `resolveStepOutputs` returns the whole `deliverable_dir` `.claude/hooks/infrastructure/step-commit.ts:60`, `:87`; status scan and staging of every descendant `:157-175` (A,B).
- Reproduced: `?? seo/` collapses old and new untracked files; staging it takes both (B, E4). Git returns an untracked directory as one entry `git-ops.ts:74` (B).
- Output windows record authority and timestamps, not a file baseline `.claude/hooks/infrastructure/hook-state-tracking.ts:83` (B).
- Explicit records need every producer, shell scripts included, to report; a baseline must define modified, deleted, renamed files and concurrent writers (B). B prefers holding the commit over absorbing a directory.
- Round 2026-10-12: notes [A](../slots/step-commit-ownership-A.md), [B](../slots/step-commit-ownership-B.md), [merged](../slots/step-commit-ownership-merged.md), [B rebuttal](../slots/step-commit-ownership-rebuttal-B.md).
- Agreed (A,B): admission baseline with content hashes, commit set frozen at verified completion and reused by checkpoint approval and `advance-phase`, pre-dirty file edited during the step holds, exact files only reach `git add`, hold does not consume the commit key, hold leaves progression unchanged.
- Differ: A takes candidates from the baseline diff, B requires exact writer file lists (route `outputs_written`, unit outputs, log `inventory`). Measured: 60 of 505 subroutine files declare non-empty `outputs_written` (71 have the key, 11 empty); route-level audit not done (A, B F2).
- B F1: overlap evidence must be retained across the whole window because windows are deleted on close `hook-state-tracking.ts:916-936`. Neither pick attributes edits by unregistered writers (operator, outside processes).

## Taken
Operator 2026-10-12: "1a, 2a," (after the plain restatement).
1. 1a: at admission the hook records a baseline of every path under the step's declared outputs (absent, clean tracked, dirty tracked, untracked, with content hash for non-clean, untracked enumerated per file). At verified completion it freezes the files new or changed since the baseline, with hashes, in the dispatch record. Completion, checkpoint approval and `advance-phase` commit only that frozen list, never a fresh scan; content drift since freezing holds. Only exact files reach `git add`. Binding avoidance mechanisms: a file dirty or untracked at baseline and changed during the step holds; overlap with another registered dispatch on intersecting roots is recorded across the whole admission-to-completion interval (retained, not read from open windows) and the overlapping files hold; capture failure holds, never downgrades. Accepted limit: edits by unregistered writers (operator, outside processes) inside the folder during the step are not attributed. This replaces the whole-directory rule of the delivered step-commits brief criteria 1 and 3.
2. 2a: a hold skips only the affected files' commit, prints the reason and paths, leaves worktree and index untouched, does not consume the commit key, and is a result distinct from disabled, duplicate, nothing-changed and git failure. Phase progression is unchanged. Never commit unproven files with a warning.

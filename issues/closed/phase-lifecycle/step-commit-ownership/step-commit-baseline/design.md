# Design: step-commit-baseline

## Binding decisions, verbatim
From [step-commit-ownership](/home/ivan/Work/infra/tamdoma/framework/issues/chart/phase-lifecycle/forks/step-commit-ownership.md), Taken, operator 2026-10-12: "1a, 2a,"
1. 1a: at admission the hook records a baseline of every path under the step's declared outputs (absent, clean tracked, dirty tracked, untracked, with content hash for non-clean, untracked enumerated per file). At verified completion it freezes the files new or changed since the baseline, with hashes, in the dispatch record. Completion, checkpoint approval and `advance-phase` commit only that frozen list, never a fresh scan; content drift since freezing holds. Only exact files reach `git add`. Binding avoidance mechanisms: a file dirty or untracked at baseline and changed during the step holds; overlap with another registered dispatch on intersecting roots is recorded across the whole admission-to-completion interval (retained, not read from open windows) and the overlapping files hold; capture failure holds, never downgrades. Accepted limit: edits by unregistered writers (operator, outside processes) inside the folder during the step are not attributed. This replaces the whole-directory rule of the delivered step-commits brief criteria 1 and 3.
2. 2a: a hold skips only the affected files' commit, prints the reason and paths, leaves worktree and index untouched, does not consume the commit key, and is a result distinct from disabled, duplicate, nothing-changed and git failure. Phase progression is unchanged. Never commit unproven files with a warning.

Foreclosed: writer-supplied file lists as the ownership source (1b), Write/Edit event journal, narrower `deliverable_dir` alone, committing with a warning, blocking progression on a hold.

Excluded binding decisions: promotion-ignored-state (owned by promotion-without-git), checkpoint-skip (owned by skip-advances-phase; its transition calls this leaf's commit entry unchanged). Step commits keep excluding `.spec/` and `.temp/` (`step-commit.ts:31-38`).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, read as: criteria 1-6 are hook behavior proven by the smallest real-boundary test, a temporary git repository driven through the real admission, completion and commit entry points with the existing test runner and helpers (no new machinery). Criterion 1 is a bug fix shown red on base and green on head. Criteria 2-6 are new behavior, each shown by one deliberate break. No live run, no outside call. Proof runs in the blocking `selftest` check.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/infrastructure/step-commit.ts`: candidate selection from the frozen list, hold result type, commit-key marking only after git success.
- `.claude/hooks/infrastructure/git-ops.ts`: per-file enumeration of untracked paths under declared roots (`-uall` or equivalent) and content identity reads.
- Baseline capture where admission opens the declared output window (`.claude/hooks/pretool/pretool-skill.ts` and `.claude/hooks/infrastructure/hook-state-tracking.ts` `openDeclaredOutputWindow`), persisted on the dispatch record, with retained overlap evidence across the interval (windows are deleted on close, `hook-state-tracking.ts:916-936`).
- `.claude/hooks/infrastructure/hook-state-core.ts` dispatch record types for baseline, overlap evidence and frozen list.
- Freezing at verified completion and the three commit callers: `.claude/hooks/posttool/skill-completion.ts` (~:342), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (~:333-385), `.claude/workflow/scripts/advance-phase.ts` (~:850-931).
- Tests under `.claude/hooks/tests/` (existing `step-commit.test.ts`, `step-commit-disposition.test.ts` updated where their whole-directory expectation is now false, with the reason).
- Documentation of step-commit behavior where it states the whole-directory rule.

Interfaces: `commitStepOutputs` takes the frozen list and dispatch identity instead of `resolveStepOutputs(handoff)` paths; its result distinguishes committed, held (paths and reasons), disabled, duplicate, nothing-changed, git-failure.

Baseline scope: declared roots from the resolved handoff (`work.items` output paths, else `outputs.deliverable_dir`), after the existing blocklist. Scope capture to those roots for hook deadline; a capture failure records a hold reason.

Exclusions: no change to deliverable verification, promotion, phase transition semantics, or what counts as a declared output. No patch splitting, no stash or reset.

# Design: drop-log-collision-guard

## Binding decisions, verbatim

Copied from the chart `issues/chart/issue-loops/`. A's picks and corrections are A's under the operator's Full autopilot grant (2026-12-02), never operator words.

### Signposts (forks/signposts.md, Taken, excerpt)

2a: Narrow blocking authority to deterministic invariants read from one source of truth. Delete checks that pin source form rather than runtime behavior, and duplicate vetoes.

### Hook gates, question 2 (forks/hook-gates.md, Taken with the 2026-12-02 correction)

Answer 2a: delete the guard. Reason: posttool never credits a stale log to a new dispatch, so the guard duplicates that protection, and it sits behind four reports. Foreclosed: 2b (narrow it to admit drifted units: a second reader of the unit store inside admission).

As corrected: the four scripts `design-prep.ts`, `run-satellite-cadence-capture.ts`, `blueprint-run.ts` and `run-analytics-preflight-inputs-proof.ts` do not handle the block code. They number distinct log paths or reset pre-dispatch state, and `design-prep.test.ts` relies on that numbering. They stay. Only comments that give the guard as the reason are corrected. `block-ledger.test.ts` moves its cross-worktree ledger case to a PreToolUse block that survives. The plan checks whether `retired_completion_notices` keeps a reader after the delete.

Pitfall avoided: a second run that finishes on the same log could advance a phase twice. Criterion 2 runs that case.

Exclusions: acceptance currency and orphan retirement (leaf accepted-complaints-survive-edits), source-text tests (leaf drop-source-text-pins).

### Standing design

Installed path: /home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md.

Interpretation: criterion 1 is a bug fix and shows its test red on the base. Criterion 2 proves the remaining protection through the real posttool completion path with a temporary log, no new machinery. Tests that assert the guard's refusal are false expectations after this change and are deleted with that reason. The two fixture capture scripts that mention the guard keep their behavior. Their comments are corrected and no recording is re-captured.

## Leaf architecture

Owned surfaces: `.claude/hooks/pretool/pretool-skill.ts` (the declared-log block and its helpers that have no other caller, such as the DONE frontmatter sets and `replayCommand` if unused), the tests that assert `log-collision` (`pretool-skill.test.ts`, `gate-runs-outside-hooks.test.ts`, `phase-advance-replays.test.ts`, `unit-verdict-blocks.test.ts`, `block-ledger.test.ts`), and the guard comments in the four scripts, the two fixture capture scripts and `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (B,C). The block-ledger cross-worktree case moves to a surviving PreToolUse block (C).

Changed state and its consumers:
- A dispatch on a DONE log path now gets a dispatch record. Consumer: `skill-completion.ts`, where `isStaleLog` and the unproven-log rule decide crediting. Checked: `isStaleLog` compares the log and sidecar mtimes to the dispatch open time.
- `retired_completion_notices` stays: `completionNoticeRecords` in `hook-state-tracking.ts` reads it for `takeCompletionNotices` (B). Only the guard's replay-hint read goes.
- Open for the plan: which surviving PreToolUse block the block-ledger case uses.

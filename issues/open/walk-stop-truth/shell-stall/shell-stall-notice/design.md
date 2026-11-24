# Design: shell-stall-notice

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### step-outcome (forks/step-outcome.md), heading `## Taken`, A's pick under full autopilot, 2026-11-23

A's pick under full autopilot, 2026-11-23, after blind notes, merge, rebuttals and one final-shape check (slots/step-outcome-final-shape.md, -final-check-B.md, -final-check-C.md). Signposts that decided: 3a (one halt rule, one admission fact), 1a (one home for phase position and for uncommitted files), 4a, 5a, and the operator's "remove before add".

Q4 worker shells. The suspension notice is queued for `shell-running` as it is for `child-not-terminal`, naming the shell id and description (`backgroundTasksOf` keeps `description`). The hook kills nothing. The refusal of a handed-back stop with a running own shell is cut with Q1.2 (same probe, N5); its re-charting shape: refuse a `suspended` stop whose conditions hold `shell-running` and whose entry holds a handback, and probe that the worker's tool list can stop a shell.
Rejected: ignore shells once handed back (a real process escapes phase close); the hook kills (no pid); a `run.md` line (per-skill prose; standing dissent C, who would add it beside the hook).

- Correction 2026-11-23 after the leaf review (A's pick, one batch):
  - Q4: the notice is a branch of its own, outside the `child-not-terminal` re-judge gate, and queues only when the stopping worker has handed back and a condition is `shell-running`. A mid-run wait on an own shell before handback is the normal case and stays silent (B S1, C).
  - Q5: closing roots are collected by a pure helper on every advance, including `completed`; `deleteBlueprintPhaseRecords` stays skipped at `completed`, where the walk receipt needs the records (C). The close-time call of `stageDeletedDispatchFiles` and its root holds go; `rewindChecked` keeps its call (C).
  - Q1.3: the hook code `killed-run-no-log` and its "treating the run as killed" message are renamed with the record (B H1).

Exclusions: The refusal of a handed-back stop with a running shell is cut with Q1.2 (Off route, needs row N5). Q1-Q3 and Q5 belong to the other leaves.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: new behavior: one deliberate break (removing the handed-back branch) turns criterion 1 red. The criterion 1 sequence reorders recorded payloads inside the test; no recording is hand-patched and no machinery is built.

## Held disagreements

- not a decision, the decision stands: against Q4's rejection of a `run.md` line. C holds that a line in the network-build `run.md` (run `run-sites.ts` in the foreground, never a pgrep loop) removes the trigger at its source. Raised by C in its blind notes and rebuttal; unanswered by the operator.

## Leaf architecture

- Owned surfaces: `.claude/hooks/posttool/subagentstop-skill.ts` (notice branch and `backgroundTasksOf`), `.claude/hooks/posttool/posttool-skill.ts` (early-stop drain), the `background_tasks` types in `hook-state-core.ts` and `hook-state-tracking.ts` (gain `description`), their tests.
- The recorded payload's background tasks carry `id`, `type`, `status`, `description` and `command` (`events-p10.jsonl`); `backgroundTasksOf` drops `description` today (B, C).
- Today the notice fires only when `rejudge !== null`, and `rejudge` is computed only when every condition is `child-not-terminal` (B S1); extending that predicate would queue nothing for a shell, so the branch is separate.
- Open for the plan: what happens to a queued shell notice when the same worker's stop later completes after the shell exits; the recorded handed-back replay ends with no stale notice for a completed dispatch (B S2).

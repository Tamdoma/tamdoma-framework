# Design: trial-append-order

## Binding decisions, verbatim

From `issues/chart/hook-evidence-integrity/forks/split.md`, A's pick under autopilot, 2026-10-22: 1a, three standalone issues with one leaf each.

- Reason: the fixes share no file or mechanism, and separate completion owners let each GitHub report close when its own fix lands.
- Rejected: one issue with three parallel leaves, and an epic.

From the opening map (`issues/chart/hook-evidence-integrity/slots/map-merged.md` K5): order attempts by the append-ordered evidence `collectAttempts` already reads, not by mtime. (A,B) File age, equal mtimes, copies and restores cannot establish order. (B rebuttal B7)

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

- This is a bug fix with an existing red test (criterion 1). Criterion 2 adds the explicit-mtime cases to the ledger's own tests (`.claude/hooks/tests/satellite-trial-ledger.test.ts`), because the self-test only creates ties by accident of timing.
- No machinery is built. Temporary capture directories inside tests are allowed.

## Leaf architecture

Owned surfaces:

- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts`: `collectAttempts` ordering.
- `.claude/hooks/tests/satellite-trial-ledger.test.ts`: criterion 2.

Exclusions:

- `archivedCopyOf`, `linksOf` and `answersAttempt` stay as they are. The archive keeps the first parseable copy already.
- `Attempt.at` stays the capture mtime. `LedgerLine` does not carry it, so `run-ledger.jsonl` is unaffected. (A,B)
- The guard hook and `writeTrialSettings` in `.claude/workflow/scripts/run-satellite-live-replay.ts` are unchanged.

States the change alters, with their consumers:

- Attempt order (consumers: `buildLedger`, whose answered search scans only earlier attempts; `judgeProbe` in `.claude/workflow/scripts/lib/satellite-trial-cases.ts`, which takes the first hit in ledger order; `countRounds`; `run-satellite-live-replay.ts`, which writes `run-ledger.jsonl` and polls `collectAttempts` repeatedly).
- Open for the plan: confirm the trial guard hook appends one line for every captured Skill call in the trial sessions, allowed or denied, before or at the time of the call. If a captured call can lack a guard line, it is reported through the existing `incomplete` evidence list with a new reason, never ordered by a guess.
- Open for the plan: a call can have several guard lines. Use the first line's position as its order.
- Open for the plan: `.claude/workflow/scripts/run-satellite-cadence-capture.ts` also names the segment guard. Check whether it calls `collectAttempts` or relies on its order.

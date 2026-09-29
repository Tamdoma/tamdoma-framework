# Stuck failures

## Question
Q1. How are mismatch failures already recorded in consumer installs cleared after the fix ships?

### Carries
- fix-mechanism answer.

## Findings
- `skill-completion.ts:296-306` clears only on a matching verified record. A failure recorded before the fix keeps blocking until cleared.
Research: better-than-training · `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:49-68` · every `mismatch` entry from `listEffortFailures()` blocks every Skill spawn except a same skill/phase/handoff rerun · a failure recorded before the fix keeps blocking.
Research: better-than-training · `.claude/hooks/posttool/skill-completion.ts:294-306` · clearing happens only when `guarded && status === 'verified'`. After fix-mechanism the 8 skills have no pin, so `expected` is null, `guarded` is false, and a rerun neither sets nor clears · without a change the old failure blocks forever and the rerun remedy stops working at all.
- Options: the block rule ignores a failure whose skill no longer carries an `effort` pin (self-heals on update, no migration); a one-time cleanup run by the framework update; the operator clears hook state by hand.

## Taken
2026-09-29 operator: "1a"
The effort-failure block ignores a failure whose skill no longer carries an `effort` pin in the current skill registry, including a skill that no longer exists. Stuck installs heal on update with no operator step. `effort-evidence.jsonl` records stay. Reason: no migration code, and a failure cannot outlive its pin. Foreclosed: one-time cleanup in the framework update, manual hook-state edits.

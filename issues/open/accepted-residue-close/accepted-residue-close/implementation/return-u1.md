# U1 return — accepted-residue-close, the LOG_RESIDUE excuse

Commit: 331f4cf09b fix: #680 excuse accepted-current LOG_RESIDUE at shared completion (1 commit on top of 24fd010d7c, detached HEAD)

Changed files and reasons:
- .claude/hooks/posttool/skill-completion.ts (+25/-3) — D1 only:
  - `let residueExcused = false` beside `doneUnits`; inside the log-facts try, after
    `recordLeftoverProblems`, it is set when the failure code is LOG_RESIDUE and every
    residue obligation maps to a live (non-retired) leftover problem matching obligation,
    normalized log location, and this attempt's dispatch key, with a
    `residueDisposition(readHookState(true), id, readResidueFreshness())` of
    accepted+current.
  - `gateSkipReason`: the log-failure arm is bypassed when excused, so
    `consumeVerificationGates` consumes the runs recheck executed.
  - `failureEvidence`: `?? (residueExcused ? null : logFailureEvidence)` — nothing is
    stamped as failure evidence; a real HALT/STATUS signal still wins.
  - Result chain: the logFailure arm requires
    `!(logFailure.code === 'LOG_RESIDUE' && residueExcused)`. LOG_RESULT_FAILED and
    LOG_FACTS_UNRESOLVED stay outside the excuse; gateExcused untouched, so a freshly
    failing gate still returns GATE_FAILED.

Tests run:
- `akrogon run-check --name promotion-recheck -- bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts`
  → 35 pass, 1 fail; check promotion-recheck: 1
  /home/ivan/Work/infra/tamdoma/framework/issues/open/accepted-residue-close/accepted-residue-close/implementation/check-promotion-recheck-1794995144075-76044.log
- Typecheck: `bun run hooks:typecheck` clean.
- Verification with U2 scratch-applied (uncommitted, reverted): all 36 pass, 0 fail;
  check promotion-recheck-scratch: 0
  /home/ivan/Work/infra/tamdoma/framework/issues/open/accepted-residue-close/accepted-residue-close/implementation/check-promotion-recheck-scratch-1794995117056-27555.log

Mismatch (returned to A, not fixed — test files and record-residue-acceptance.ts are out of U1 scope):
- The C1 case fails only at `summary.recheck_command` being `undefined` — that field is
  U2's deliverable (brief-2) and does not exist in this wave-1 worktree, so plan row
  "no inter-unit prerequisite" does not hold for this test in isolation. With a scratch
  implementation of brief-2's section 4 applied to record-residue-acceptance.ts, all 36
  tests pass; my code closes the accepted residue end to end (gates run, shared root
  promoted, phase advanced to finish, PARTIAL log bytes unchanged, git index/status
  untouched, unrun-check problem cleared).

Known limitations: none known — the U1 unit itself is complete and verified.

Unverified criteria: C1's printed-command leg is verified via a scratch U2 (all 36 green),
but the file is not green in this worktree until U2 lands.

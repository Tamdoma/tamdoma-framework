# Review B

Date: 2026-10-21
Phase: check.review
Base: `70541b90a287e78ab4197943eab49f2ab910e5d6`
Reviewed head: `f335ed68b1c35d1a9668cba5461c8b8e8dbd6e40`
Verdict: **ready**

## Findings

No Fixes or Nits. The diff adds only `onFailure: "block"` to the command hook for PreToolUse `Skill` / `pretool-skill.ts`, retaining `timeout: 8`, and adds the planned test. Other settings entries, host floor, evidence classification and runtime TypeScript are unchanged. The worktree is clean. No debate artifacts were present or required, and no peer review was read.

## Verification

Criterion 1: the new test reads the real settings file, selects the Skill hook by its command, and asserts both the failure policy and timeout. The saved before-product run fails specifically because `onFailure` is undefined, with 5 pass / 1 fail. The saved final-head run has 6 pass / 0 fail. Both logs were read with `akrogon log`:

- `check onfailure-key: 1 implementation/check-onfailure-key-1792590240212-3962006.log`
- `check onfailure-key: 0 implementation/check-onfailure-key-1792590294778-4029326.log`

The test's last change is commit `682e413f715b17ed63b514b0a3ce9384acf306a6`, before the final-head green run. No later test, helper, fixture, runner or configuration changes invalidate that proof. The implementation ran the exact planned `bun test ./.claude/hooks/tests/hook-runtime-overhead.test.ts` command without filtering. The earlier missing-package run was resolved by setup before the meaningful red and green runs.

Host behavior is covered by the charting proof in `readiness.yaml` and `issues/chart/denied-dispatch-scan/forks/fail-closed.md`: on Claude Code 2.1.306, the control timeout launched the Skill, while the same project-level hook with the key rejected it. The recorded sessions are `5e2e4bae` and `3eb998ad`. Cleanup absence checks are recorded. No model call or live mutation was performed in this review. The charting grant expired at handoff and does not authorize another model call.

The current [Claude Code hooks reference](https://code.claude.com/docs/en/hooks#block-the-action-when-a-hook-fails), read 2026-10-21, confirms the key belongs on the command hook, requires 2.1.295+, and covers timeout, start failure, non-0/2 exit and invalid JSON/schema output. The chart proof directly exercises only timeout. Older-host behavior remains the design's accepted residual.

Criterion 2: the complete base-to-head diff contains exactly the settings key and the new test. No excluded runtime code or other hook entry changed.

Required checks: the implementation records `akrogon verify` green on the reviewed head and `verify cheap: 0`. Read back `implementation/check-cheap-1792590332572-4032404.log` with `akrogon log`; it contains the configured cheap suite's completed results. No planned check was skipped, filtered or disabled. Merge verification remains the merge stage's responsibility. Existing current-head evidence is sufficient, so no tests were rerun.

Review inspection receipts, stored under this leaf and read back with `akrogon log`:

- `check review-b-diff: 0 implementation/check-review-b-diff-1792590378905-4111786.log`
- `check review-b-contracts: 0 implementation/check-review-b-contracts-1792590391511-4128432.log`
- `check review-b-docs: 0 implementation/check-review-b-docs-1792590402428-4132055.log`
- `check review-b-proof-integrity: 0 implementation/check-review-b-proof-integrity-1792590413071-4136726.log`

## Documentation and Test-Change

Followed `docs/reference-index.md` to `.claude/hooks/AREA.md`, then opened `.claude/hooks/README.md` and `.claude/docs/validation.md`. No existing documented behavior claim needs correction. No AREA file or index pointer changed. The settings reader consumes configuration without rewriting it, and consumer replay materializes file content rather than reconstructing hook fields.

The only `Test-Change:` trailer in base..HEAD is in `682e413f715b17ed63b514b0a3ce9384acf306a6`:

> Test-Change: .claude/hooks/tests/hook-runtime-overhead.test.ts added fail-closed settings case asserting onFailure "block" and timeout 8 on the pretool-skill PreToolUse Skill entry, no existing expectation changed

The path matches `src/test-files.ts` in akrogon. The trailer accurately describes the diff and is supported by brief criterion 1 and design's required real-file assertion. Existing assertions and fixtures remain unchanged. The new assertion checks executable configuration values, not prose wording.

## Operator actions

None.

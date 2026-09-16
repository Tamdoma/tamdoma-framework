# Brief: selftest-shell-runtime

## What
Give the one test at `.claude/hooks/tests/write-lane-reachability.test.ts:911-962` (declaration at :911, per-command spawn loop at :953-960) a current-HEAD verdict and fix (B: one test, not two). Run it on a clean HEAD checkout, measure where the time goes, and classify the failure as product defect, stale fixture or assertion, or runtime cost. Apply the remedy the measured cause names. Per-command spawned-hook coverage at :953-960 is what the test proves and stays; if the remedy is a timeout it must be justified by the measurement in the report, and if the remedy reduces spawn cost it must keep one hook invocation per command (B).

## Why
The consumer baseline (1423 pass / 6 fail on WSL2, bun 1.4.2) named this case. It has no verdict at framework HEAD, and greening it by loosening timeouts without a measurement would hide a real reachability regression.

## Done-criteria
1. The leaf report states the verdict with the observed failure output and the measured timing from HEAD.
2. The case passes in `bun run hooks:selftest` on the leaf worktree, and any changed assertion or timeout is justified in the report by the verdict.
3. Every command in the list at :912-952 still results in its own spawned hook invocation (B).
4. `bun run hooks:parity && bun run contracts:verify` exit 0.

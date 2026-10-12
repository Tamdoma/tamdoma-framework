---
check: selftest
first_failure_log: implementation/selftest-flake-first.log
verdict: inconsistent
counterpart_log: implementation/baseline-verify-6c1869090.log
---

# Compare: selftest flake on parallel leaf run

## Failure record

- command: `bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests` (via `hooks:selftest` under `run-with-checkout-guard`, inside `akrogon run-check --name selftest`)
- args: configured selftest command, verbatim
- cwd: worktree `/home/ivan/.akrogon/worktrees/framework/parallel-selftest`
- scope: repo-wide test suite
- material conditions: `akrogon run-check` sets its own short TMPDIR (`/tmp/akr-1000/6855/705d2f20/run-k2LU5h`); parallel scheduler at N=8
- revision at failure: `68ea710cc` (leaf head)
- failure unit: `capture-failure-mode.test.ts > capture-review.ts --case record keeps named failure evidence at the caller holder`
- failure shape: session-trace threw `claude result missing session_id (exit 0)` with empty stdout/stderr instead of the expected `claude exited 1` from the PATH-prefixed stub
- rerun status: passed on retry (run 4, `implementation/check-selftest-*.log` newest-passing, wall 133.35s); two further consecutive runs passed (93.37s), restoring the three-consecutive criterion
- run completeness: complete — suite finished, 1 fail / 3671 pass

## Cause assessment

Not caused by the diff: no shared state involved — the case owns private `HOME`, `TMPDIR`, `PATH` bin dir, and evidence root. The mechanism is a probe bug in un-owned production code: `.claude/workflow/scripts/lib/session-trace.ts` polls `/proc/<pid>/stat`; when the child is reaped (`state === null` or `Z`) while `proc.exitCode` is still null, the loop breaks early and `exitCode ?? 0` misreads the stub's exit-1 as exit-0 with empty output. Parallel load widens that timing window. Product-code fix is deferred to its owner — the leaf cannot touch `lib/session-trace.ts` (not in the leaf's owned files).

## Counterpart record

- command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests` (sequential `hooks:selftest` under the same checkout guard, inside the controlled baseline `framework:verify` run)
- args: configured selftest command on the sequential wiring
- cwd: `/tmp/ps-baseline`
- scope: same suite minus the parallel-only proof file
- revision: `6c1869090` (reviewed head `af9dc7daf` minus wiring/proof only; measurement treatment recorded in `report.md`)
- run completeness: complete, green — `implementation/baseline-verify-6c1869090.log` line 6005 shows this exact unit `(pass)` at 3902ms.

## Outcome

Flake classified `inconsistent`: timing probe misread under parallel load, no state corruption, sequential counterpart stable (the same unit passed at line 6005 of `implementation/baseline-verify-6c1869090.log` on revision `6c1869090`). Retried the leaf's configured check once: passed. Criterion 1 stands on three consecutive green leaf runs. Residual risk noted in report.md: `session-trace.ts` `/proc` probe misreads reaped children as exit 0 — a fix belongs to the slot owning that file.

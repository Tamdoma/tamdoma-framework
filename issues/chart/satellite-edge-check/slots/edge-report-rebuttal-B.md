# Rebuttal, slot B: edge-report

Disagreements only, against edge-report-merged.md, 2026-12-03, main 7277b65be1. Code evidence is tier better-than-training, inspected 2026-12-03, in `.claude/skills/dev-cf-pages-deploy/scripts/`.

## Q1

### D1. "Prints nothing" on the hash-identical path has no mechanism, and the reconciled path contradicts it

Merged lines: "`maybeHashIdenticalUpdate` ... records and prints nothing, so an old result is never shown as fresh" and "run-network reports those sites' edge too" for reconciled sites.

Evidence:
- deploy-core.ts `maybeHashIdenticalUpdate` ends `if (priorLog !== null) return priorLog;`. `runSingleSiteDeploy` returns that log to run-network unchanged. After this leaf the prior log holds an `edge_check` from an earlier run.
- deploy-core.ts `finishActivatedDeploy`: when `recorded` is true it runs no liveness and returns `priorLog` as `settledLog`. Merged line 14 keeps that guard as it is. So a reconciled site can also return a stored result.
- run-network.ts receives only a `DeployLog` from `runSingleSiteDeploy` and `reconcilePendingSite`. Nothing in that value says whether this run ran the check.

Consequence if built as written: the natural build prints `log.edge_check` from the returned log. The hash-identical path then prints the old result, which is the exact case line 12 says never happens. An operator who fixed the edge by hand and reran sees the old failure. The reconciled `recorded` case does the same.

What I would write instead: one rule for every path. A line prints only when this run ran the check. The deploy functions hand run-network this run's edge result beside the log, absent when the check did not run. The plan picks the carrier. Two cases follow from the rule with no special handling: hash-identical prints nothing, and a reconciled site prints only when `recorded` was false.

### D2. The final shape's test list does not pin three agreed lines

A's proposed final shape lists six probe cases and one schema case. It has no test for:
- shutdown writing its log without `edge_check` when the receipt holds one (merged line 12, shutdown-core.ts `{ ...receipt, ... }`);
- a dry run and a `skip_liveness_check` run recording `{ skipped: true, reason }` (merged line 9; `checkLiveness` returns a made-up 200 on a dry run, so the copy-paste path yields a fake pass);
- the reply text: a line for a failing site, no line for a passing site, no line on the hash-identical path (merged lines 11 and 12, and D1).

Consequence if built as written: each of these is a one-line slip that every listed test still passes. The shutdown one fails late: the stale field lands in a real network's log at shutdown, where N7 means no run will show it before then.

## Q2

none

## Q3

none

## Q4

none

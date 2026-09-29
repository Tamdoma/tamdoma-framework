# Brief 9: repair network deploy capture + liveness (B-F2, B-F3, N1, N2, N4)

## 1. Goal

Repair review findings B-F2, B-F3 and nits B-N1, B-N2, B-N4 (plan Implementation notes 2026-09-28). All in run-network/deploy-core.

## 2. Numbered acceptance criteria

1. B-F2: reconcile halts (`reconcilePendingSite` in the pre-loop, including non-affected pending holders) and `republishMissingSnapshot` halts are captured per site into failed outcomes with the specific code preserved in the reason/output; the run continues with remaining sites and ends `NETWORK_INCOMPLETE` naming each failed site. A halted non-affected pending holder forces `NETWORK_INCOMPLETE`, never DONE. Existing C15 single-site assertions (exit 1, specific code in output, site left deploying, pending kept) still pass.
2. B-F2 multi-site test: one reconcile-halted site (unrelated version) + one deployable site in one network run: both attempted, deployable one live, exit 1 with `NETWORK_INCOMPLETE` naming the halted site and its code.
3. B-F3: `finishActivatedDeploy` `recorded` check excludes logs with `liveness_check.skipped === true`. Rerun without the skip flag performs liveness and completes; rerun with the flag still passed re-halts `LIVENESS_SKIPPED`. Both paths tested on the offline seam.
4. B-N1: STATUS render failure is recorded in the run log (no unconditional `STATUS: <path>` claim when render threw).
5. B-N2: reconcile halt ledger entries aligned with plan D7 (`DEPLOY_PENDING_RECONCILIATION`, cause kept in deploy_error.json) — or, if the specific code in the entry is load-bearing for a test/reader, keep it and record a one-line plan-note deviation with the evidence. Either way the two recorders agree by stated rule.
6. B-N4: network dry-run performs no mutation: gate the reconcile loop (and any other mutating step) on `!dry_run`, or remove the `dry_run`/`skip_liveness_check` network-variant reachability with evidence for which is correct. Whichever: a dry-run network test proves no ledger/state/pending mutation.
7. Existing suites stay green: network-deploy, redeploy-reconcile, offline self-test, deploy-core, satellite-network workspace tests.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` (reconcile loop, skip-check, STATUS catch, terminal rule)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`recorded` check, `reconcilePendingSite`, `recordReconcileHalt`, `resetPendingAttempt`)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` (child-process run helper, setupNetwork)
- `.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (C15 assertions that must keep passing)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `run-network.ts`: try/catch around per-site reconcile (affected + non-affected holders) and republish; failed outcomes carry `reason` containing the specific halt code; pending-site list drives `NETWORK_INCOMPLETE` including non-affected failures. STATUS catch records failure into the log lines. Dry-run gating per criterion 6.
- `deploy-core.ts`: `recorded` gains `liveness_check.skipped !== true`; N2 alignment in `recordReconcileHalt` (check readers of the entry error first: `existingSkippedDeployLog` needs `LIVENESS_SKIPPED`; nothing else branches — verify by grep before changing).
- Tests: extend `redeploy-reconcile.test.ts` (criteria 2-3), `network-deploy.test.ts` (criterion 6 dry-run; N1 STATUS-failure case only if inducible without mocking the unit — e.g., unwritable STATUS path — else record why untested).
- `DeployHalt` message shape: verify whether `error.message` already contains the code; if not, format reason as `CODE: message` so C15 output assertions survive the capture.

## 5. Do-not, reasons and exceptions

- Do not change single-site reconcile semantics: same halts, same pending/state outcomes, same exit-1. Capture changes only multi-site continuation and the terminal code. Exception: none.
- Do not weaken C15 assertions: each must still see its specific code. Exception: none.
- Do not touch purchase/approve/ledger-schema files: brief-8 owns them. Exception: none.
- Do not mock run-network or deploy-core in tests: child-process + offline seam only. Exception: none.
- Restated: single-site behavior frozen, C15 assertions intact, purchase files out of scope, no unit mocks; scope clashes return as mismatch unless B revises the brief.

## 6. Ordered steps

1. Reconcile/republish capture (criteria 1-2): verify halt message shape, implement capture, multi-site test red/green, C15 suite green.
2. Liveness-skipped recorded fix (criterion 3): both rerun paths red/green.
3. STATUS log + entry code + dry-run (criteria 4-6).
4. Suite greens (criterion 7) + section 7 commands.

Advisory size: about 5 files and under 20 turns; beyond that return mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=4755f583eae9b5b2b8d74a17a23faad9a16b79ab
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-pages-deploy/test/network-deploy.test.ts ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts ./.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

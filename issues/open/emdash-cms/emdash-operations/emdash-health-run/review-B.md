# Slot B review

Date: 2026-10-02. Phase: `check.review`. Verdict: **fix**.

Base: `f8668fbccf057d8eedbd9147899ced04150b92ab`.
Reviewed head: `e621dc04c0c11ec6745c65a11b36acb3d2b447b8`.

Read the brief, plan, design, implementation report and evidence, affected route documentation, reference index, and whole implementation diff. Debate is off, so no positions or rebuttal artifacts were expected. This review was blind to slot A. No code edits or live mutations were made.

## Fixes

### F1. The new extension phase breaks the required hooks check

Source: the production extension registry loads `.claude/extensions/emdash-cms/extension.yaml:35`, which now includes `emdash-alert-test`. Its companion `.claude/extensions/emdash-cms/extension.md:19` still connects restore-drill directly to go-live-ready and never classifies the new phase.

Consequence today: `bun run hooks:selftest` exits 1. The failing test is `production extension registry and blueprint attach points verify cleanly`, at `.claude/hooks/tests/extension-verify-gates.test.ts:549`, with:

```text
.claude/extensions/emdash-cms/extension.md ## Phase Contracts [phase-contracts] extension_id=emdash-cms [unclassified-phase] Phase is not classified in Phase Contracts: emdash-alert-test
2058 pass
1 fail
```

Gate: the plan's hooks-selftest verification and D11 extension splice. Update the existing Phase Contracts to include the alert-test phase and its checkpoint. This checks functional phase coverage, not exact prose. The red check is directly caused by the added phase, so no detached-base comparison is needed.

### F2. R2 usage is fetched but discarded

Source: each real health run calls `wrangler r2 bucket info <media_bucket> --json` at `scripts/libraries/health-checks.ts:286`. The installed wrangler used by the live fixture emits `object_count` and `bucket_size` (its `wrangler-dist/cli.js:344376–344382`). At line 303 the check keeps only the JSON output's line count. `health-site.ts:115–121` persists that CheckResult and never persists the runner's invocation output.

Consequence today: the health record contains no R2 usage measurement. A growing bucket has the same recorded observation as a small one. The statement `r2 info recorded (8 lines)` claims a record that does not exist.

Authenticated read-only probe on the existing TAMDOMA backup bucket, using the fixture's project-local wrangler and account deploy identity, returned:

```json
{"object_count":"60","bucket_size":"2.69 MB","recorded_by_check":"r2 info recorded (8 lines)"}
```

The backup bucket was used because the fixture media bucket was already deleted. It exercises the same real command and output contract. No resource was created or modified, and no credential value was printed.

Gate: the brief's D1/R2/Images usage requirement, design's usage section, and plan N3 requiring R2 and Images to be recorded in `observed`. Preserve the actual R2 measurements in the CheckResult. The existing test named `79% of the D1 limit passes and records all three sources` asserts D1 and Images only and would not catch this loss. Add an assertion for the R2 measurements using wrangler's actual JSON shape.

### F3. Final runner-watch live proof is missing from the cited evidence

Source: implementation report line 49 claims a final runner sent record and deduplication across two cron windows, citing `evidence/v2/runner-alert-cron*.txt` and an unspecified lane re-proof. Those saved logs cover the 18:50 and 19:00 ticks, contain no runner sent object, and correspond to the implementation before `e621dc04c` added runner sent records. `evidence/v2/commands.txt:29` explicitly states that runner alerts were NOT written under `_alerts/sent/` in that run. Searching the saved implementation evidence found no later `runner-health` sent record or re-proof capture.

Consequence today: criterion 5 cannot be verified on the final Worker. The old successful email/watch-state evidence does not prove the newly added durable sent write or its behavior across a second cron. Unit tests cover the new write but cannot prove the live R2/email/cron integration.

Gate: done-criterion 5 and the plan's required live verification after a live-surface change. Save the claimed final re-proof with the deployed revision, aged heartbeat, runner sent record containing `ok: true` and messageId, and the second cron's unchanged delivery/state. If that evidence does not exist, A must run the required live proof and save cleanup read-backs for the rerun. This is a required live-run/evidence item, not an operator-only finding.

## Nit

N1. `subroutines/phases/health.md` still says sitemap uses `canonical_host` and Images uses `imagesInvocationsAdaptive`. The implementation uses the site URL hostname and `imagesRequestsAdaptiveGroups`. The runnable route command is correct, so this is deferred documentation drift. Evidence that an operator or agent follows these stale descriptions into a wrong command or health judgment would promote it to a Fix.

## Verification

- `bun run test:emdash-fleet`: 255 pass, 0 fail, 675 assertions, 16 files. Log: `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/tmp.EHjFvmvYAX/fleet.log`.
- `bun run hooks:selftest`: exit 1, 2058 pass, 1 fail, 13152 assertions, 131 files. Log: `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/tmp.EHjFvmvYAX/selftest.log`. Full-suite evidence was missing from the report, which recorded only the ten extension-selection tests. Failure and cause are F1.
- Reviewed the reported passing `skills:typecheck`, `hooks:parity`, and `contracts:verify` results. No redundant reruns or merge checks were run.
- Reviewed live health/transition, install bindings/cron, alert-test messageId, timer/service, and cleanup captures. Criterion 5's final proof gap is F3. Existing `sites/` backups and the other leaf's upgrade objects are retained resources, not cleanup targets for this review.
- No `AREA.md` changed in the reviewed diff. Changed behavior documentation was opened, including the unchanged extension Phase Contracts. No lesson claim was introduced by the diff.
- The worktree was clean after verification. Review artifact saved under the authoritative leaf, outside the code worktree.

## Operator actions

None.

## 2026-10-02 check.repair

Repair base: `e621dc04c0c11ec6745c65a11b36acb3d2b447b8`. Repaired head: `bdc9d771fbe0403d854da74989bd143b3a761f75`. Read both reviews at the reviewed head. No plan/design changes, env-file access, live mutations, new fixtures, or unrelated edits were made. Each doable Fix has separate commits.

### Repairs and evidence

| Finding | Commits | Before and after evidence |
|---|---|---|
| B F1 | `4ce651f6f` | Before: coverage connected `emdash-restore-drill` directly to `emdash-go-live-ready`, and the production registry test failed with `unclassified-phase: emdash-alert-test`. After: coverage connects restore-drill → alert-test → go-live-ready and describes operator receipt confirmation. `extension-verify-gates.test.ts`: 19 pass, 0 fail, 59 assertions. |
| B F2 | Test `5794bdfb2`, fix `e2199de5a` | Before: the new measurement assertion failed, receiving `d1 7.90 GiB of 10 GiB; r2 info recorded (1 lines); images requests last hour 128`, missing `60`. After: the observation retains the actual trimmed R2 JSON, including `object_count: "60"` and `bucket_size: "2.69 MB"`. The same test passes, 6 assertions. This preserves the existing source output without a second parsing/projection layer. |
| A Fix 1 | `fb194a0ac` | Before: sitemap was documented as checked against `canonical_host`. After: the doc names the hostname of `worker.emdash.site_url`, matching `healthContext` and its pre/post go-live behavior. |
| A Fix 2 | `a856f249d` | Before: the usage description named `imagesInvocationsAdaptive`. After: it names `imagesRequestsAdaptiveGroups`, matching the live-fixed query and fixture. |
| A Fix 3 | `bdc9d771f` | Before: the fixture README treated the Images dataset as an assumption mirroring Worker analytics. After: it records the 2026-10-02 verification of `imagesRequestsAdaptiveGroups`, `datetime_gt`, and `sum.requests`, and states that the old field was rejected. |

B N1 is resolved by A Fixes 1 and 2. Other review Nits were left deferred.

Logs are under `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/tmp.UT9lLVmTxW/`: `F2-red.log`, `F2-green.log`, `F1-green.log`, and the full command logs below. The first targeted invocation omitted the required `./` path prefix and selected no tests. It was corrected before the regression-test commit. `F2-red.log` contains the actual assertion failure, not that invocation error.

### Done-criterion proof

| Criterion | Repair-pass evidence and disposition |
|---|---|
| 1 | `bun run test:emdash-fleet`: exit 0, 255 pass, 0 fail, 677 assertions, 16 files (`fleet.log`). Includes transition, threshold, overdue, scheduler, queue retry/messageId, and runner planner/executor coverage. |
| 2 | Prior live health and heartbeat captures were audited in review. The changed usage observation needs a fresh live health record confirming actual R2 measurements. Handed to A below. |
| 3 | Existing `implementation/evidence/v1/alerts-after-{break,rerun,restore}.json` proves the negative run, repeat suppression, and recovery. Transition and persistence logic were not changed by this repair. |
| 4 | Existing `implementation/evidence/v2/watch-readbacks.txt`, `watch-install.log`, and `alerts-after.txt` prove bindings, cron, disabled subdomain, first invocation, and queued-alert delivery. Installer and queued-alert executor were not changed by this repair. |
| 5 | Final runner sent-record proof remains B F3. The cited pre-fix logs do not satisfy it. Handed to A below. |
| 6 | Existing `implementation/evidence/v2/alert-test-{halt.txt,pass.log,sent.json}` proves the missing-watch halt and successful sent record. The alert-test route was not changed by this repair. |
| 7 | Current fleet suite verifies `OnCalendar=hourly UTC`, `Persistent=true`, both unit pairs, and installer read-backs. Prior live timer/service proof is in `implementation/evidence/v2/timers-reinstall.txt` and `health-service-show.txt`. Timer code was not changed by this repair. |
| 8 | Existing deletion and systemd read-backs were audited in review. Any resources recreated for A's live rerun require fresh cleanup and absence evidence. This repair created no live resources. |
| 9 | `bun run skills:typecheck`: exit 0 (`typecheck.log`). No compiler diagnostics. |

### Configured checks

All checks were run with `AKROGON_BASE=f8668fbccf057d8eedbd9147899ced04150b92ab`:

- `parity`: `bun run hooks:parity`, exit 0, 17 pass (`parity.log`).
- `contracts`: `bun run contracts:verify`, exit 0, `contracts: ok` (`contracts.log`). Existing warnings are in the unrelated backlink-portfolio skill.
- `test`: `bun run hooks:parity && bun run contracts:verify`, exit 0, 17 pass and contracts ok (`test.log` plus captured terminal output).
- `test_changed`: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0, 17 pass and contracts ok (`test_changed.log` plus captured terminal output).
- `selftest`: `bun run hooks:selftest`, exit 0, 2059 pass, 0 fail, 13152 assertions, 131 files (`selftest.log`). This fixes the previously red production extension coverage check.

`git diff --check` passed. Saved changes and the six repair commits were inspected. The code worktree is clean. No merge checks were run.

### Handed to A

- B F3: save the claimed final runner-watch proof, or perform the required live run showing the aged heartbeat, deployed revision, sent messageId, and no duplicate after the second cron, then prove cleanup. Required live runs belong to A under check.repair.
- B F2 live verification: code repair and regression proof are complete. Run the health route on the real fixture and save a persisted health record with R2 object count and size, plus heartbeat read-back, for criterion 2 after the usage change. Required live runs belong to A under check.repair.

No operator-only actions are open. The next destination is `check.fix` for A's live verification, not merge.

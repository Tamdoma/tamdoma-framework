# Review B: verify-lane-balance

Date: 2026-10-28. Phase: check.review. Verdict: **ready**.

Base: `c2d25d82cca263c6e5c27008580af2a7191ed1c4`.
Reviewed head: `1520752bf8e56add2b151b84834f834e4c9d1147`.

## Findings

No blocking findings or outstanding Nits. Reviewed independently without reading A's review. No code changed or committed during review.

Only the five permitted package.json membership lists changed. The four sequential rest lanes, parallel core, failure propagation, script bodies, emdash pair ordering and variant-parity exclusion from rest-b remain intact. The final arrangement differs from plan D7 after the reported measurements, but stays inside the design's owned membership surface. No runner or dependency was added.

No documented behavior changed. Read `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/README.md`, `.claude/guides/testing.md`, and the existing stage runner and root-state guard. No AREA.md is in the diff, so the changed-area path listing rule does not apply.

## Verification

### C1: timing and order

The implementation's final head evidence ran core before cheap and its reported cheap-stage numbers differ from the kept command durations. To resolve the missing ordered observation, B ran the existing stage runner on the reviewed head after the configured setup under the install lock:

```sh
akrogon run-check --name review-b-stage-sequence-retry -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core'
```

The retry used the same command, arguments, directory and head as the first B run. The existing timer observes the criterion's literal cheap-then-core sequence and retains nonzero failure propagation. Setup is outside the measured stages. The report's correction from the rejected configured merge command to direct stage invocations preserves all scripts and cases. Existing verify-aliases tests exercise deliberate failures in parallel lanes and the stage runner, so the corrected proof retains the equivalence guard. No planned test, case, runner configuration or assertion was removed, skipped or disabled.

| Observation | Base | B green head run |
|---|---:|---:|
| cheap stage | 14.875s | 14.2s |
| core stage | 308.894s | 219.7s |
| combined | 323.769s | **233.9s** |
| rest-a | 212.99s | 214.26s |
| rest-b | 250.49s | 209.64s |
| rest-c | 193.81s | 217.92s |
| rest-d | 308.86s | 219.65s |

Base stage durations are the recorded successful run-check `duration_ms` observations in `issues/timings.jsonl`; base lane walls come from the corresponding logs. Head stage walls are the runner's explicit `verify-stage` observations. Both head stages exit 0. This beats the 240.6s limit by 6.7s and beats the base. These observations correct the report's conservative stage-number discrepancies without changing its acceptance result. C3's unsuccessful-arrangement exit is not needed.

Kept evidence, read back with `akrogon log`:

```text
check review-b-stage-sequence: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-stage-sequence-1793200203824-2815422.log
check review-b-stage-sequence-retry: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-stage-sequence-retry-1793200455149-2984534.log
check review-b-timing-records: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-timing-records-1793199948770-2814962.log
check review-b-final-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-final-evidence-1793200472631-3153115.log
```

Base logs: `implementation/check-verify-base-cheap-1793197065583-914607.log` and `implementation/check-verify-base-core-1793197376156-922708.log`.

### C2: membership and results

Compared the base and head manifests directly: exactly 157 stage members, each once, with identical multisets. The only changed bodies are core and rest-a through rest-d. The base and implementation's final green core logs each contain the same 136 completed member names. B's green ordered run completes all 157 members with no `(fail)` records, preserving the base's passing results. The 28-test alias suite is green in `implementation/check-aliases-r4-1793199134032-2430934.log`, and the same suite passes again through hooks:selftest in B's green ordered run. The test and its helpers are unchanged, and the latter proof runs against the final reviewed content.

```text
check review-b-proof-summary-read: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-proof-summary-read-1793199931630-2814354.log
check review-b-result-parity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-result-parity-1793200258010-3029884.log
```

The recorded `akrogon verify` leaf receipt is green for the exact reviewed SHA and tree `81898c1176ad250834126aaf616bfd3987ae2a13`. Its configured cheap command exits 0, with kept log `implementation/check-cheap-1793199792132-2801755.log`, read back during review. B did not run merge_checks.

### Inconsistent run disposition

B's first ordered run completed cheap in 14.2s and core in 224.0s, but core exited 1 because `capture waits for the current document load after a previous document loads during goto` observed no recorded `/loaded.txt` response at `deploy-core.test.ts:10259`. That source and capture implementation are untouched by the diff. The scheduling change could affect contention, but there is no demonstrated new resource collision or changed capture contract. B used the single same-command retry to distinguish an intermittent observation from a persistent failure. It passed that test and every stage, so the first run is **inconsistent**, not known-red and not a passing run.

The implementation's final-arrangement r5 red / r6 green pair has the same inconsistent disposition. The report's citation to seed #470 does not establish this failure's cause: that seed concerns a networkidle timeout, whereas the observed failure is a missing captured response assertion. The test passes in both the recorded base and r6 logs. No baseline-red exemption or filing is claimed, and no further retry was taken after B's green run.

```text
check review-b-flake-source: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-flake-source-1793200018434-2882109.log
check review-b-failure-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-failure-trace-1793200038110-2900949.log
check review-b-baseline-failure-check: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/merge-verify-time/verify-lane-balance/implementation/check-review-b-baseline-failure-check-1793200406185-3133692.log
```

## Test-Change trailers

Target range: `c2d25d82cca263c6e5c27008580af2a7191ed1c4..1520752bf8e56add2b151b84834f834e4c9d1147`.

One commit, `1520752bf8e56add2b151b84834f834e4c9d1147`. No `Test-Change:` trailers. Only `package.json` changes, which does not match `src/test-files.ts`'s test-path rule. No existing test expectation, fixture or assertion changed.

## Operator actions

None. No missing environment values or live fixture operations. Both review runs completed and printed their check receipts. Final head and clean worktree were confirmed after verification.

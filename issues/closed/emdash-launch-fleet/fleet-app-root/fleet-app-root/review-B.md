# Slot B review

- Base `141061cc2e0209c6e3736220cd2e8ef2651976f1` (`origin/main`)
- Reviewed head `15f2de3af62d6ec8cdf9afe7f2c0f870edd6246e`
- Verdict `fix`

## Fix

**F1. Check 6 reports disconnected requests as successful.** The seven-day Cloudflare response in [charting proof P4](../../../../chart/emdash-launch-fleet/forks/charting-proofs.md) contains 89,017 `success` and 73 `clientDisconnected` requests. When those statuses occur in the same hour, the check receives both through `workersInvocationsAdaptive`. The new filter correctly returns `pass`. The formatter in `scripts/libraries/health-checks.ts:219` labels the combined count “89090 requests in the last hour, all success” in the replay. `health-site.ts:111–124` persists and logs that observation, and `health-rules.ts:19–32` copies it into recovery alerts. The operator gets a false account of what Cloudflare observed. This affects criterion 4 and the `CheckResult.observed` contract in `subroutines/phases/health.md`. Keep the allowlist and make the observation accurate for a mixed-status response. The existing mixed-status case checks only `status` and `raw_status`, so the repair needs evidence for the observation as well.

Replayed the charted groups through the production check and recovery formatter. [Kept output](implementation/check-review-b-p4-observation-1795890075173-3872747.log).

## Verification

| Criterion | Kept run | Result |
|---|---|---|
| 1. Wrangler app root | [c1-wrangler-app-root](implementation/check-c1-wrangler-app-root-1795889684131-3755127.log) | 16 passed, including the six script cases. All production callers pass the context, and the restore deploy runner receives the drill app directory. The alert case's [captured invocations](implementation/check-review-b-alert-cwd-reach-1795890095086-3874063.log) include the alert write, read-back and delivery poll. |
| 2. Token file, redaction and missing-token halt | [c2-token-env-file](implementation/check-c2-token-env-file-1795889684777-3755863.log) | 2 passed. The shared reader registers the token and launch's fresh-claim registration remains in place. |
| 3. Absolute fleet file handoffs | [c3-fleet-file-inputs](implementation/check-c3-fleet-file-inputs-1795889685020-3756168.log) | 4 passed. All five requested declarations, including register's output, use `string`. |
| 4. Check 6 status allowlist | [c4-worker-errors-statuses](implementation/check-c4-worker-errors-statuses-1795889685307-3756270.log) | 7 passed. F1 concerns the resulting observation. |

- All four implementation runs used the commands in the plan after the final rebase. No proof or runner inputs changed after those runs. The final commit adds `test:emdash-fleet` to `framework:verify:rest-d`. The [fleet suite](implementation/check-emdash-fleet-suite-1795889844270-3805406.log) passed 310 tests. `akrogon verify` has a green `cheap` receipt on the exact reviewed tree, run `551a3200-de2c-4d72-a957-0998797a0925`. [Kept check](implementation/check-cheap-1795889908844-3817354.log).
- The planning correction added `./` to the Bun file selectors, preserving the named paths and filters. The kept main runs show the intended failures for those cases. In an isolated copy of the reviewed head, making setup use the repo root failed the [cwd assertion](implementation/check-review-b-c1-setup-root-break-1795890115395-3876400.log), independently of the old `--repo` requirement. Removing token registration failed the [redaction assertion](implementation/check-review-b-c2-redaction-break-1795890151730-3883337.log). Adding the two error statuses to the allowlist failed [both negative cases](implementation/check-review-b-c4-errors-break-1795890151375-3883338.log), filling the gap in the plan's deliberate-break record, which only exercised rejection of `clientDisconnected`.
- Reviewed the fleet skill, the five changed subroutines, and the skills and hooks area pointers. The documented setup command, app-root token location, fleet paths and status rule agree with the code. The implementation report's last section still calls the fleet suite unwired. The committed `package.json` and the report's checks section reflect the actual wiring.
- `git diff --check` passed. Reviewed worktree clean. No live or paid operations.

## Test-Change trailers

All three are on `1e267390f0`. The three other test paths are additions from planning, whose blobs match the planning record.

- `Test-Change: .claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts added the script-boundary and token cases and adapted the pin cases to the new createFleetRunner signature; no existing expectation changed`. Verified against brief criteria 1–2 and D1. Existing pin expectations are preserved.
- `Test-Change: .claude/skills/admin-emdash-fleet/test/health-checks.test.ts added worker-errors status cases with the charting P4 names; no existing expectation changed`. Verified against criterion 4 and P4. The two production statuses and the error status from P4 are covered, and the test adds `exceededResources` as the out-of-allowlist case.
- `Test-Change: .claude/skills/admin-emdash-fleet/test/live-probe.ts adapted createFleetRunner call sites to the new signature; no expectations involved, it is a live probe script`. Verified against the brief's call-site list. Both calls supply the same directory and account as before.

## 2026-11-28 check.repair

Both initial reviews cover `15f2de3af62d6ec8cdf9afe7f2c0f870edd6246e`. A recorded three deferred nits and zero fixes. B confirmed one fix, F1. The [P4 replay](implementation/check-review-b-p4-observation-1795890075173-3872747.log) shows the false observation and recovery alert, while the [seven existing worker-errors tests](implementation/check-c4-worker-errors-statuses-1795889685307-3756270.log) pass on the same behavior. No code or test edits in this pass. The reviewed head and previous verification evidence carry forward to the handoff.

### Handed to A

- **F1** needs the check 6 observation corrected and a fail-before/pass-after regression proof for the mixed P4 groups. The existing mixed-status case asserts the pass verdict and raw status only. No unchanged proof checks the reported observation, so the product change and its proof go together to A.

## 2026-11-28 check.review after repair 1

- Reviewed base `141061cc2e0209c6e3736220cd2e8ef2651976f1`. Examined the repair diff from `15f2de3af62d6ec8cdf9afe7f2c0f870edd6246e` to `610c0d8574a3ed79cf509cd2921b037a3cb8f48b` on the same base. Verdict `ready`.
- **F1 resolved.** The check counts successes and disconnects separately for a mixed hour, and the recovery alert carries the corrected observation. An independent replay returned `89017 success, 73 clientDisconnected requests in the last hour`, preserved the success-only result and confirmed `scriptThrewException` still fails. The health subroutine documents both counts. [Replay](implementation/check-recheck-b-p4-observation-1795890672283-3993358.log).
- Reproduction commit `fbe0ac08f9` failed before the fix on the success-count assertion against the combined total. The same case passed on repair commit `610c0d8574`, and all 43 health tests passed. [Red reproduction](implementation/check-checkfix-red-f1-1795890388106-3929224.log), [green health suite](implementation/check-checkfix-suite-1795890567804-3959728.log).
- All four planned proofs passed on the repaired head ([C1](implementation/check-c1-wrangler-app-root-1795890578083-3963028.log), [C2](implementation/check-c2-token-env-file-1795890578735-3963850.log), [C3](implementation/check-c3-fleet-file-inputs-1795890579010-3964123.log), [C4](implementation/check-c4-worker-errors-statuses-1795890579293-3964271.log)). The `cheap` verification receipt `7736cb29-b585-4c75-a603-ada81a8173db` matches the repaired commit and tree. [Kept check](implementation/check-cheap-1795890607314-3964983.log).
- `Test-Change: .claude/skills/admin-emdash-fleet/test/health-checks.test.ts added one reproduction case asserting the mixed-status observation tells statuses apart; no existing expectation changed, citing review-B F1's P4 replay`. Verified against F1, the charted groups and the red reproduction. Existing expectations were preserved.
- `git diff --check` passed and the worktree was clean. The repair has no AREA.md edits and used no live or paid operations.

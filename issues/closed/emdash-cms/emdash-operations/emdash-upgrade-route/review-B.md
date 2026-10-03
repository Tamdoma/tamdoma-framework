# Review B — check.review

Date: 2026-10-02
Base: `f8668fbccf057d8eedbd9147899ced04150b92ab`
Reviewed head: `76b3d6a26477af711d35290f4dc009069776c11b`
Verdict: **fix**

## Scope and grounding

Read akrogon config, plan, design, implementation report, brief done-criteria, reference index, affected skill/subroutine docs, quickref, runner/library/schema/spec/tests, and consumed Access/backup/deployed-commit contracts. Debate is off and there are no positions-B/rebuttal-B artifacts. No peer review was read. No AREA.md changed. Changed documented behavior is the new upgrade route and its recovery commands.

## Fixes

### F1 — The documented recovery command cannot unfreeze a real site

Source: an agent follows `subroutines/upgrade.md:74` after the scheduled-due halt or another failed run. The command omits `--registry <registry_path>`.

Trace: `run-upgrade.ts:635-637` requires registry when constructing the real Cloudflare client. Executed the documented argument shape with the shipped open gate fixture and no injected client. It exits 2 with `USAGE: unfreeze needs --registry <path> to build the Cloudflare client`, before any deletion or network operation.

Consequence today: the recovery instructions leave client editing blocked. Unit tests include the flag and inject a client, so they do not catch the documented command failure.

Contract hit: D12/D13, design unfreeze/subroutine behavior, criterion 3 recovery and criterion 1 open-freeze recovery. Add the missing flag to the documented command and keep the command consistent with the real CLI requirements.

### F2 — A failed no-op verification is marked successful and can authorize later upgrades

Source: the operator runs upgrade for the already-pinned version. A real failure source is the framework's shipped EmDash Astro config, `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:21-22`, importing `build-origin.cjs` and `site-url.cjs`. The implementation report confirms `emdash migrate` fails on these CJS helpers and the live fixture was converted to MJS to bypass that failure. A failed served-page or sitemap check is another normal source.

Trace: `noopVerification` records failures as `ok:false`, and `run-upgrade.ts:1400-1405` immediately runs the go sequence and `finalizeRun` without checking those results or offering a checkpoint. `finalizeRun` sets success and publishes the successful canary marker. A temporary regression probe reused the existing CLI harness with the current exact pair and migration exit 1. It completed normally with `status:success` and `results.migrate_check:{ok:false,exit_code:1}`. The assertion that failure must not succeed failed. This probe supplements the real source above rather than establishing source by itself.

Consequence today: failed verification is reported as success, the freeze closes without a decision, and a canary marker permits the same target on other client sites. The existing no-op test also encounters real sitemap DNS failures for its fixture host and still passes.

Contract hit: D5 no-op verification, the successful-canary prerequisite, and the design's `migrate --check` passing contract (exit 0, pending 0, unknownApplied 0). Ensure failed no-op verification cannot finalize success or publish a successful canary. Keep push-stage failure recording and its operator checkpoint as designed.

### F3 — Rollback never prints the promised operator restore instructions

Source: the operator chooses no-go at the push checkpoint and needs the manual Time Travel recovery instructions. This exact path ran live on the fixture.

Trace: `run-upgrade.ts:1159-1167` constructs `rollback.time_travel_instructions` only inside the JSON record. There is no output call for the instruction. The live CLI log `implementation/review-B-evidence/rollback-cli.log` contains only `UPGRADE_NO_GO: operator declined the push checkpoint; bump reverted and freeze closed`. The corresponding upgrade record does contain the bookmark and instructions.

Consequence today: the command output does not give the agent/operator the recovery step promised by the route. They must discover and inspect an undocumented nested record field to obtain it. The live evidence demonstrates the missing output, not merely a wording preference.

Contract hit: D8, design rollback (printed, never run), brief step 7, and `subroutines/upgrade.md:65`. Print the instructions with the recorded bookmark without executing the restore command or exposing secrets.

## Verification

- `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`: 54 pass, 0 fail. Specific concerns justified the rerun. No red configured check occurred.
- `bun run skills:typecheck`: exit 0 and all three required upgrade files are in its file list.
- Temporary targeted F1/F2 probes: results retained in `implementation/review-B-evidence/probes.txt`; temporary files removed.
- Reviewed and preserved the actual final rollback/canary/scheduled-due upgrade records plus the successful restore-drill record under `implementation/review-B-evidence/`. Final rollback build/smokes passed, freeze login proof is 302/200. Canary migration check is exit 0/pending 0/unknownApplied 0, its backup commit matches the bump, and drill status is passed with cleanup proven. Negative record contains due=1 and UPGRADE_SCHEDULED_DUE.
- Reported hooks parity/contracts/selftest evidence accepted without redundant reruns. Main fixture cleanup is asserted in the implementation report; no fresh live mutation or fixture recreation was performed. Recovery exports remain retained under the bucket lock by design.
- Access proveGate retry change is consistent with propagation behavior. Focused Access suite passes.

## Operator actions

None.

## 2026-10-02 — check.repair

Repair base: `76b3d6a26477af711d35290f4dc009069776c11b`.
Repair head: `219c97991`.
All Fixes from both initial reviews repaired. A-F1 and B-F1 identify the same command defect. Peer Nits were not expanded into unrelated work.

### F1 / A-F1 — repaired

Commit: `340d09338`.
Before: `unfreeze --project-path <project_path> --workspace <workspace> --deploy-config <deploy_config_path>`.
After: same command with `--registry <registry_path>`.
Before evidence: real CLI exited 2, `USAGE: unfreeze needs --registry <path> to build the Cloudflare client` (initial probes.txt).
After evidence: documented command now provides the argument consumed by cmdUnfreeze; focused open-gate and scheduled-due recovery tests pass with the full command shape. No extra client-construction changes were needed.

### F2 — repaired

Fail-first test commit: `8ee4360ac`.
Fix commit: `d9b125b4e`.
The no-op branch checks migration and each smoke result before go/finalization. Failure raises `UPGRADE_VERIFICATION_FAILED`, preserves failed results and the open freeze, and never publishes a canary success marker. Push-stage operator decisions retain their designed behavior.

Failing command: `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts --test-name-pattern 'no-op .* failure'`.
Before output: both migration and sitemap cases printed `upgrade: no-op, target already pinned`, then failed with `expected coded error, call succeeded` (0 pass, 2 fail).
Passing command: same cases plus the existing successful no-op case (3 pass, 0 fail).
The tests assert halted status, closed=false, zero canary writes, no closeGate and no restore drill. Their liveness/sitemap dependencies now use representative typed success evidence instead of making DNS requests to the fake fixture host. cliMain remains the real unit under test.

### F3 — repaired

Fail-first test commit: `a07e53c5e`.
Fix commit: `219c97991`.
Rollback prints its existing recorded manual restore instruction before closing the freeze. No restore command is executed.

Command: `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts --test-name-pattern 'rollback prints'`.
Before: `Expected: true; Received: false` for the command/bookmark output assertion (0 pass, 1 fail).
After: 1 pass, 0 fail. Assertion covers the runnable command and fixed bookmark reference rather than surrounding prose.

### Done-criteria proof

- Criterion 1: upgraded CLI/library suite plus Access suite: 57 pass, 0 fail, including all original cases and the three new regressions. Evidence: `implementation/review-B-evidence/repair-unit.log`.
- Criteria 2–4: revalidated the retained real canary/rollback/negative records and matching restore-drill manifest. Canary migration is exit 0/pending 0/unknownApplied 0; backup/drill commit matches the bump; smokes and anonymous login proof pass. Negative record has due=1 and UPGRADE_SCHEDULED_DUE. Rollback build/smokes and login proof pass, db_restore=not_run. These are existing live runs, not new runs after repair. Repairs affect command arguments, failed no-op finalization, and printed output, so the successful live upgrade integrations did not need fixture recreation.
- Criterion 5: prior main fixture cleanup remains supported by the implementation report. Retained restore-drill cleanup records independently show every resource deletion proven. No new live resources were created by this repair; locked recovery exports stay retained by design.
- Criterion 6: `bun run skills:typecheck` passed, including the required upgrade file list. Evidence: repair-typecheck.log.

Configured checks parity, contracts, test, and test_changed passed. Their full output is retained in repair-<check>.log. Contract warnings concern the untouched test-audit-backlink-portfolio files. Selftest completion is recorded below. No merge_checks were run.

### Handed to A

None.

### Open operator actions

None.

Selftest: `bun run hooks:selftest` exited 0. Final output:

```text
(pass) batch-lane module commands pass the guard on guarded workspace paths [0.42ms]

 2059 pass
 0 fail
 13136 expect() calls
Ran 2059 tests across 131 files. [89.81s]
```

All configured checks passed. Code worktree is clean at `219c97991`. Ready for merge.

## 2026-10-02 — merge

Prior reviewed/repaired head: `219c97991d973f71ac0d6546d7a11d257cee73ce`.
Old base: `f8668fbccf057d8eedbd9147899ced04150b92ab`.
Rebase target / refreshed AKROGON_BASE: `8465991d70d9ea9d26aaddf2de8dc9d5e52a9d8c`.
Resolved head: `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`.

Resolved package.json conflict by preserving main's typecheck list and adding the three upgrade files plus test:emdash-upgrade. No paths were removed. Rebase completed. Full `git range-diff <old-base>..<prior-head> <target>..<resolved-head>` output: implementation/review-B-evidence/merge-range-diff.log.

Rebased checks all exited 0: parity, contracts, test, test_changed (with refreshed AKROGON_BASE), selftest (2059 pass), focused upgrade/Access tests (57 pass), and skills:typecheck. Outputs retained in implementation/review-B-evidence/merge-<name>.log. The package conflict resolution retains every main typecheck entry. git diff --check passed. No advisory commands are configured.

`bun run framework:verify` exited 0. Full output: implementation/review-B-evidence/merge-verify.log. Audit fixture Lighthouse warnings did not fail the check. All required merge checks are green at rebased head `b2fa0a7b0c6fc7f3ff172955eabf3f6e92501423`.

Fast-forward push confirmed: `git push origin HEAD:main` exited 0, `8465991d7..b2fa0a7b0 HEAD -> main`. No force push.

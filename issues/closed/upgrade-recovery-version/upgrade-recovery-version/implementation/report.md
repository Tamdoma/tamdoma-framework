# Implementation report: upgrade-recovery-version

Base: `3a145c8fd0d1690b3b8d8f0fd171174fcd0b5776`
Committed head: `c8c7639cabeba77f88c24621c11ab1d3038c0cde`

## Refreshes

- Before first step: fetched `origin`. Prior base `3a145c8fd0d1690b3b8d8f0fd171174fcd0b5776`, new base same. Prior head `3a145c8fd0d1690b3b8d8f0fd171174fcd0b5776` (`origin/main`), new head same. No rebase, branch did not move.
- After commit: fetched `origin`. Prior base `3a145c8fd0d1690b3b8d8f0fd171174fcd0b5776`, new base same (`AKROGON_BASE` from `akrogon config` unchanged). Prior head `c8c7639cabeba77f88c24621c11ab1d3038c0cde`, new head same. No rebase, branch did not move.

## Changed files

- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`: deleted `newestDeployment` and the `listDeployments` call in `recoveryPoint`. `recoveryPoint` now returns `{ bookmark, export_key: exportKey, collections }`.
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts`: `gateClient` `listDeployments` fake replaced with `unexpectedCall("listDeployments")` per plan gap decision 1. No existing expectation changed. Commit `c8c7639cab` carries the `Test-Change:` trailer naming this file, the plan source, and no-expectation-changed reason.

No docs changed. Per the plan, neither `SKILL.md` nor `subroutines/upgrade.md` names `active_worker_version` or the recovery keys, and `learnings/LESSONS.md` plus its history file stay unchanged because the fleet backup and launch paths still read `versions[].version_id`. Final grep for `active_worker_version` under `.claude/skills/dev-build-emdash/` returns no matches.

## Criterion 1 proof (recorded run)

Command, working directory the leaf worktree, copy regenerated from the current `upgrade.test.ts` before each run per gap decision 2 (absolute imports, `HERE` rewritten to the worktree test directory, one appended case):

`akrogon run-check --name criteria-red -- bun test /home/ivan/Work/infra/tamdoma/framework/issues/open/upgrade-recovery-version/upgrade-recovery-version/criteria-red-upgrade.test.ts -t "criteria-red recovery keys and deployments count"`

- On base (planning red, recorded in `plan.md`): `recovery_keys=["active_worker_version","bookmark","collections","export_key"]`, `active_worker_version="deploy-1"`, `deployments_calls=1`, `code=UPGRADE_NO_GO`.
- On committed head `c8c7639cabeba77f88c24621c11ab1d3038c0cde`: `CRITERIA_RED code=UPGRADE_NO_GO`, `CRITERIA_RED recovery_keys=["bookmark","collections","export_key"]`, `CRITERIA_RED active_worker_version=null`, `CRITERIA_RED deployments_calls=0`, `CRITERIA_RED bookmark="00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0"`, 1 pass 0 fail. Log: `check criteria-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/upgrade-recovery-version/upgrade-recovery-version/implementation/check-criteria-red-1797149407442-487811.log`.

The same green result was observed on the uncommitted fixed tree before the deliberate break below.

## Criterion 2 proof (kept test)

Command: `akrogon run-check --name criterion2-kept -- bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts -t "recovery point saves the recorded bookmark and the uploaded export holds the recorded SQL"`

- On committed head `c8c7639cabeba77f88c24621c11ab1d3038c0cde`: 1 pass, 27 filtered out, 0 fail. Log: `check criterion2-kept: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/upgrade-recovery-version/upgrade-recovery-version/implementation/check-criterion2-kept-1797149407712-487964.log`.
- Full file on the fixed tree before commit: `akrogon run-check --name upgrade-suite -- bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` gave 28 pass, 0 fail. Log: `check upgrade-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/upgrade-recovery-version/upgrade-recovery-version/implementation/check-upgrade-suite-1797149398738-486276.log`.

## Deliberate break for the criterion 2 kept test

The kept test never went red during planning (it passes on the base, where the bookmark is still saved), so it was proven by one deliberate break of the real code: `recoveryPoint` return changed to `bookmark: "deliberate-break"`, then the criterion 2 command above was run through `akrogon run-check`. Result: 0 pass, 1 fail, `expect(received).toBe(expected)` with Expected `00000000-0000000c-00005106-b147a60fb1808596d3f1658db38619a0`, Received `"deliberate-break"`. Log: `check criterion2-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/upgrade-recovery-version/upgrade-recovery-version/implementation/check-criterion2-break-1797149394483-485666.log`. The break was reverted before committing. No new test file was added, so no break-and-delete applied.

## Checks

`akrogon verify` on committed head `c8c7639cabeba77f88c24621c11ab1d3038c0cde`: setup 0, cheap 0, `verify leaf c8c7639cabeba77f88c24621c11ab1d3038c0cde: green`. Logs: `check-setup-1797149412136-488451.log`, `check-cheap-1797149420741-488451.log` in this folder. No `merge_checks` run.

All commands above ran in seconds. No paid session, no grant, no live Cloudflare call.

## Limitations

Old upgrade records in the backup bucket are not rewritten, per the design exclusions. The criterion 1 recorded-run copy stays in the leaf folder and is never committed, per gap decision 2.

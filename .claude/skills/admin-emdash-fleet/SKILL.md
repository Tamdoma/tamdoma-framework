---
name: admin-emdash-fleet
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Backs up every EmDash site in an agency fleet file to its Cloudflare account's R2 backup bucket and proves restores. Sets up the locked backup bucket, runs the daily D1, media and manifest backup with one heartbeat per account, restores a backup into throwaway Workers, D1, KV and R2 resources, registers new sites in the fleet file, and installs the systemd user timers. Runs hourly health checks per site with alerts through the emdash-fleet-watch Worker, and proves alert delivery with a sent-record read-back.
model: claude-opus-5-5
effort: medium
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
routes:
  default:
    - phases/backup
  setup:
    - phases/setup
  backup:
    - phases/backup
  restore-drill:
    - phases/restore-drill
  register:
    - phases/register
  schedule-install:
    - phases/schedule-install
  health:
    - phases/health
  watch-install:
    - phases/watch-install
  alert-test:
    - phases/alert-test
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS" --page 10`


# EmDash Fleet Backup

## Purpose

Protect every EmDash site the agency runs. Each account keeps one locked R2 backup bucket. A daily run writes each site's D1 export, media copies and manifest there, and a restore drill proves a backup rebuilds a serving site in throwaway resources that are deleted with read-back proof. An hourly health run checks every site and queues alerts to each project's inbox; the emdash-fleet-watch Worker delivers them, and the alert test proves one delivered alert end to end.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/setup` | Create the backup bucket, lock and expire `sites/`, and prove the lock with a refused delete read back. | A backup bucket does not exist yet, once per bucket. | no | repo_root, workspace | setup_record_path |
| `phases/backup` | Back up every fleet site to its account bucket and write one heartbeat per account. | The daily timer fires or the operator backs up by hand. | no | fleet_path | backup_exit_code |
| `phases/restore-drill` | Restore one backup into throwaway resources, prove it serves, and delete everything with read-back proof. | The operator proves a backup restores. | no | workspace, run_id | restore_drill_evidence_path |
| `phases/register` | Add the site to the fleet file and prove one backup for it. | The account bucket exists and a site joins the fleet. | no | workspace, EMDASH_FLEET_FILE | fleet_file, backup_run_record |
| `phases/schedule-install` | Install and prove the daily backup and hourly health systemd user timers. | The fleet file exists and the operator schedules the fleet runs. | no | fleet_path | schedule_installed |
| `phases/health` | Run the hourly health checks on every fleet site and write one health heartbeat per account. | The hourly health timer fires or the operator checks by hand. | no | fleet_path | health_exit_code |
| `phases/watch-install` | Deploy the emdash-fleet-watch Worker and prove it runs on its cron. | The account has no watch Worker yet; once per account. | no | workspace | watch_installed |
| `phases/alert-test` | Queue a test alert and prove the watch Worker delivers it. | Alert delivery must be proven before handoff, after watch-install. | no | workspace | alert_test_passed |

When the resolved route carries no entries, run `phases/backup`.

## Routes

Each route runs its one Bash command. Read the matching `subroutines/phases/<name>.md` for steps, outputs and halt codes.

| route | command |
|---|---|
| `setup` | `bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --repo <repo_root> --workspace <workspace>` |
| `backup` | `bun .claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet <abs path>` |
| `restore-drill` | `bun .claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts --workspace <workspace> [--run-id <run_id>]` |
| `register` | `bun .claude/skills/admin-emdash-fleet/scripts/run-register.ts --workspace <workspace>` |
| `schedule-install` | `bun .claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts --fleet <abs path>` |
| `health` | `bun .claude/skills/admin-emdash-fleet/scripts/run-health.ts --fleet <abs path>` |
| `watch-install` | `bun .claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts --workspace <workspace>` |
| `alert-test` | `bun .claude/skills/admin-emdash-fleet/scripts/run-alert-test.ts --workspace <workspace>` |

Run `restore-drill`, `register`, `watch-install` and `alert-test` with the client repo as the working directory. `register` reads the fleet file path from `EMDASH_FLEET_FILE`.

## Dispatch

Load and validate the handoff before any work. A resolved route with entries runs only the listed targets in order. When the resolved route carries no entries, run `phases/backup`.

## Invariants

- Halt on the first non-zero script exit with the script code and named detail.
- Never print env values, tokens, or `d1 export` URLs. Names only in errors.
- Nothing under `sites/` is deleted. Expiry is the 31 day lifecycle rule.
- No script restores the live database. That is an operator step.

## Return

Write the ordinary handoff execution log and return only `DONE` plus its log path.

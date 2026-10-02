---
name: admin-emdash-fleet
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Backs up every EmDash site in an agency fleet file to its Cloudflare account's R2 backup bucket and proves restores. Sets up the locked backup bucket, runs the daily D1, media and manifest backup with one heartbeat per account, restores a backup into throwaway Workers, D1, KV and R2 resources, registers new sites in the fleet file, and installs the systemd user timer.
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
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-emdash-fleet "$ARGUMENTS"`


# EmDash Fleet Backup

## Purpose

Protect every EmDash site the agency runs. Each account keeps one locked R2 backup bucket. A daily run writes each site's D1 export, media copies and manifest there, and a restore drill proves a backup rebuilds a serving site in throwaway resources that are deleted with read-back proof.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/setup` | Create the backup bucket, lock and expire `sites/`, and prove the lock with a refused delete read back. | A backup bucket does not exist yet, once per bucket. | no | repo_root, workspace | setup_record_path |
| `phases/backup` | Back up every fleet site to its account bucket and write one heartbeat per account. | The daily timer fires or the operator backs up by hand. | no | fleet_path | backup_exit_code |
| `phases/restore-drill` | Restore one backup into throwaway resources, prove it serves, and delete everything with read-back proof. | The operator proves a backup restores. | no | workspace, run_id | restore_drill_evidence_path |
| `phases/register` | Add the site to the fleet file and prove one backup for it. | The account bucket exists and a site joins the fleet. | no | workspace, EMDASH_FLEET_FILE | fleet_file, backup_run_record |
| `phases/schedule-install` | Install and prove the daily systemd user timer. | The fleet file exists and the operator schedules the daily backup. | no | fleet_path | schedule_installed |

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

Run `restore-drill` and `register` with the client repo as the working directory. `register` reads the fleet file path from `EMDASH_FLEET_FILE`.

## Dispatch

Load and validate the handoff before any work. A resolved route with entries runs only the listed targets in order. When the resolved route carries no entries, run `phases/backup`.

## Invariants

- Halt on the first non-zero script exit with the script code and named detail.
- Never print env values, tokens, or `d1 export` URLs. Names only in errors.
- Nothing under `sites/` is deleted. Expiry is the 31 day lifecycle rule.
- No script restores the live database. That is an operator step.

## Return

Write the ordinary handoff execution log and return only `DONE` plus its log path.

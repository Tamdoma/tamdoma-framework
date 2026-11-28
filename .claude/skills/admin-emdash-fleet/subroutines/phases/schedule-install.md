---
name: schedule-install
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Install and prove the daily fleet backup and hourly fleet health systemd user timers.
inputs:
  required:
    - key: fleet_path
      type: string
      description: Absolute path of the fleet file the scheduled backup reads.
outputs:
  - key: schedule_installed
    type: boolean
---

# Schedule install

## Operator prerequisite

Linger must be on for the operator's user, or the user timer stops at logout. This is an operator step the script never runs:

```bash
loginctl enable-linger <user>
```

## Run

```bash
bun .claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts --fleet <abs path>
```

The script, in order:

1. Refuses a repo or fleet path containing a backslash, naming the path. Refuses a captured PATH on which `bun`, `node`, `python3` or `git` does not resolve, naming the tool. Reads `loginctl show-user <user> -p Linger` and halts unless it is exactly `Linger=yes`. No file is written before these pass.
2. Writes the `emdash-fleet-backup` and `emdash-fleet-health` service and timer units under `~/.config/systemd/user/`. Each service quotes every ExecStart argument, doubles `%` in WorkingDirectory and carries `Environment="PATH=..."` captured at install with Bun's directory first. The backup timer fires daily at `03:00:00 UTC` and the health timer fires hourly; both are UTC with `Persistent=true`.
3. Runs `systemctl --user daemon-reload`.
4. Starts each service once (blocking) and reads `systemctl --user show <service> -p Result -p ExecMainStatus` requiring `Result=success` and `ExecMainStatus=0`. The health service's first run is a real hourly health check.
5. Only after both service checks pass: for each unit pair, runs `systemctl --user enable --now <timer>`, reads `systemctl --user list-timers <timer>` and requires the timer with a next run. A failed check enables no timer and never disables one that was already enabled.

The unit carries no credentials beyond the captured PATH. Each site's backup loads its own client repo `.env`, and the runner passes only ordinary variables (`PATH`, `HOME` and similar) to it. The unit paths point at the checkout that runs this script, so run it from the checkout that will stay, not from a worktree. When the checkout moves, re-run this script from the new location before removing the old one. When Bun or another runtime moves, re-run this script with the new runtime on PATH before removing the old runtime.

## Outputs

- Units installed and enabled in `~/.config/systemd/user/`.
- One summary line with the timer's next run.

## Halts

- `FLEET_LINGER_OFF`: Linger is not on. Stop and hand the `loginctl enable-linger <user>` step to the operator, then rerun.
- `ScheduleInstallError`: a command failed, a timer is missing or has no next run, or a service run did not end with `Result=success` and `ExecMainStatus=0`. The error names the unit and carries the command output.

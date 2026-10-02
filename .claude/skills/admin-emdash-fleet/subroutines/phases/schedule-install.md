---
name: schedule-install
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Install and prove the daily fleet backup and hourly fleet health systemd user timers.
inputs:
  required:
    - key: fleet_path
      type: path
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

1. Reads `loginctl show-user <user> -p Linger` and halts unless it is exactly `Linger=yes`. No file is written before this passes.
2. Writes the `emdash-fleet-backup` and `emdash-fleet-health` service and timer units under `~/.config/systemd/user/`. The backup timer fires daily at `03:00:00 UTC` and the health timer fires hourly; both are UTC with `Persistent=true`.
3. Runs `systemctl --user daemon-reload`.
4. For each unit pair: runs `systemctl --user enable --now <timer>`, reads `systemctl --user list-timers <timer>` and requires the timer with a next run, starts the service once (blocking), then reads `systemctl --user show <service> -p Result -p ExecMainStatus` requiring `Result=success` and `ExecMainStatus=0`. The health service's first run is a real hourly health check.

The unit carries no credentials. Each site's backup loads its own client repo `.env`, and the runner passes only ordinary variables (`PATH`, `HOME` and similar) to it. The unit paths point at the checkout that runs this script, so run it from the checkout that will stay, not from a worktree.

## Outputs

- Units installed and enabled in `~/.config/systemd/user/`.
- One summary line with the timer's next run.

## Halts

- `FLEET_LINGER_OFF`: Linger is not on. Stop and hand the `loginctl enable-linger <user>` step to the operator, then rerun.
- `ScheduleInstallError`: a command failed, a timer is missing or has no next run, or a service run did not end with `Result=success` and `ExecMainStatus=0`. The error names the unit and carries the command output.

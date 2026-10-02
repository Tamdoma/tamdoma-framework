---
name: schedule-install
parent_skill: admin-emdash-fleet
version: "1.0.0"
description: Install and prove the daily fleet backup systemd user timer.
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
2. Writes `emdash-fleet-backup.service` and `emdash-fleet-backup.timer` under `~/.config/systemd/user/`. The timer fires daily at `03:00:00 UTC` with `Persistent=true`.
3. Runs `systemctl --user daemon-reload` and `systemctl --user enable --now emdash-fleet-backup.timer`.
4. Reads `systemctl --user list-timers emdash-fleet-backup.timer` and requires the timer with a next run.
5. Starts the service once (blocking) and reads `systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus`, requiring `Result=success` and `ExecMainStatus=0`.

The unit carries no credentials. Each site's backup loads its own client repo `.env`, and the runner passes only ordinary variables (`PATH`, `HOME` and similar) to it. The unit paths point at the checkout that runs this script, so run it from the checkout that will stay, not from a worktree.

## Outputs

- Units installed and enabled in `~/.config/systemd/user/`.
- One summary line with the timer's next run.

## Halts

- `FLEET_LINGER_OFF`: Linger is not on. Stop and hand the `loginctl enable-linger <user>` step to the operator, then rerun.
- `ScheduleInstallError`: a command failed, the timer is missing or has no next run, or the service run did not end with `Result=success` and `ExecMainStatus=0`. The error carries the command output.

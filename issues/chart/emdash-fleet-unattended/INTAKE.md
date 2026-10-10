# Intake: emdash-fleet-unattended

## Scope
admin-emdash-fleet backup and health timers run unattended on real hosts: repo paths with spaces or %, and boots before the login environment loads.

Grouping approved by operator 2026-10-10 ("1a"), split from `emdash-fleet-hosts` by systems round 5a 2026-10-10.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#198
- GitHub: Tamdoma/tamdoma-framework#200
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#198
# admin-emdash-fleet schedule-install writes unquoted systemd ExecStart, so backup and health timers never start when the repo path contains a space

Source: Tamdoma/tamdoma-framework#198
URL: https://github.com/Tamdoma/tamdoma-framework/issues/198

Unverified intake.

## Observation
`run-schedule-install.ts` writes systemd user units whose `ExecStart` arguments are unquoted. systemd splits `ExecStart` on whitespace, so when the consumer repo path contains a space the daily backup and hourly health services can never start.

With repo root `/home/rudi/Work/Erica/See Beyond - Medicine & Shop` the journal shows:

```
bun: error: Module not found "/home/rudi/Work/Erica/See"
```

and the install halts with:

```
ScheduleInstallError: command failed: systemctl --user start emdash-fleet-backup.service
```

A path containing `%` would also be mangled by systemd specifier expansion. The test fixture uses `/repo/consumer` (no spaces), so the tests pass.

Related, but a separate surface: #190 (verify:core is red with a space in the checkout path).

## Location
- `.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts`, `renderService` and `renderHealthService`:
  `ExecStart=${bunPath} ${consumerRepo}/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet ${fleetPath}`
- Phase 26, schedule-install.

## Reproduction
1. Use a consumer checkout whose path contains a space.
2. Run `run-schedule-install.ts --fleet <fleet.yaml>`.

It fails every time.

## Expected behavior
Each `ExecStart` argument is double-quoted (escape `\` and `"`, double `%`), so the timers run from any path.

## Urgency
High for affected operators: no scheduled backups or health checks, and go-live readiness is blocked.

Workaround: a local patch that quotes each `ExecStart` argument. With it, the backup service ran ok via systemd.

## Source: Tamdoma/tamdoma-framework#200
# admin-emdash-fleet backup and health timers fail at boot with "Executable not found in $PATH: bun", so the missed daily backup is skipped

Source: Tamdoma/tamdoma-framework#200
URL: https://github.com/Tamdoma/tamdoma-framework/issues/200

Unverified intake.

## Observation
After a reboot, the Persistent catch-up runs of `emdash-fleet-backup.service` and `emdash-fleet-health.service` both failed at 08:19 local time, about a minute after boot. The journal shows:

```
bun[1219]: error: Executable not found in $PATH: "bun"
bun[1219]:   path: "bun",
emdash-fleet-backup.service: Main process exited, code=exited, status=1/FAILURE
```

The unit's `ExecStart` uses the absolute bun path (`process.execPath` at install time, e.g. `/home/<user>/.local/share/mise/installs/bun/1.4.2/bin/bun`), so the top-level script starts. The failure comes from the child processes the scripts spawn as bare `"bun"` (`run-backup.ts:57,74,105`, `run-health.ts:51,68,94`). At boot, the systemd user manager's PATH doesn't yet contain the operator's bun directory. The desktop session imports the login PATH later, which is why later hourly health runs succeeded and the install-time verification passed. The daily backup had no later run that day, so the backup was skipped. The operator only noticed through the alert emails.

## Location
`.claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts`: `renderService` and `renderHealthService` set no `Environment=PATH`. Bare `"bun"` spawns are in `run-backup.ts` and `run-health.ts`. Seen during phase 28 of the EmDash launch (fleet on an operator laptop, Linux, bun installed via mise, lingering enabled).

## Reproduction
1. Install bun outside systemd's default PATH, either with mise or the default `~/.bun/bin` installer.
2. Run `run-schedule-install.ts --fleet <fleet.yaml>`. It passes, because the session PATH has already been imported.
3. Power off before 03:00 UTC and boot after it. The Persistent backup run fires at boot and fails as above.

Happens on every boot that triggers a catch-up run before the login environment is imported.

## Expected behavior
Scheduled runs find bun and node no matter when the user manager started, for example by writing an explicit `Environment="PATH=<bun dir>:<install-time PATH>"` into both service units. A local patch doing exactly that (`<bun dir>` first, then the install-time PATH) plus a unit test fixed it in the consumer repo.

## Urgency
Medium-high for laptop-hosted fleets: the daily backup is silently lost on any day the machine boots after 03:00 UTC, and the health check fails right after boot. Workaround: add the `Environment=PATH` line to both installed units and run `systemctl --user daemon-reload`, then start the backup manually for the missed day. A framework update that re-renders the units would remove a local patch.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

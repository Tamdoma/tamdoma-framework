# Brief U5: schedule-install route

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u5 (detached at leaf head after wave 1 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write the `schedule-install` route: render and install a systemd user timer that runs the daily backup, gated on Linger. Plan decisions D1, D12, S7. Prerequisite landed: U1. Owns exactly: `scripts/run-schedule-install.ts`, `subroutines/phases/schedule-install.md`, `test/schedule-install.test.ts`. Shared test resource: none for unit tests (the live run installs on the agency machine in a later unit).

## 2. Acceptance criteria
1. Pure `checkLinger(loginctlOutput: string): void` throws `FleetHalt` `FLEET_LINGER_OFF` unless the text is exactly `Linger=yes` (trim). The message names the operator step `loginctl enable-linger <user>`. A recorded `Linger=no` fails; `Linger=yes` passes.
2. Pure `renderTimer(): string` contains `OnCalendar=*-*-* 03:00:00 UTC` and `Persistent=true` and `[Install]` `WantedBy=timers.target`.
3. Pure `renderService(ctx: {consumerRepo: string; fleetPath: string; bunPath: string}): string` has `ExecStart=<bun> <consumerRepo>/.claude/skills/admin-emdash-fleet/scripts/run-backup.ts --fleet <fleetPath>` and `WorkingDirectory=<consumerRepo>`, `Type=oneshot`.
4. Exported constant `FLEET_UNITS: ReadonlyArray<{filename: string; render: (ctx: UnitContext) => string}>` holds the service and the timer (filenames `emdash-fleet-backup.service` and `emdash-fleet-backup.timer`). The installer loops over it, so L12 appends entries.
5. `installSchedule(ctx, deps)` order: read `loginctl show-user <USER> -p Linger` first and call `checkLinger` (refusal happens before any file write); write units under `~/.config/systemd/user/`; `systemctl --user daemon-reload`; `systemctl --user enable --now emdash-fleet-backup.timer`; read back `systemctl --user list-timers emdash-fleet-backup.timer` and require the timer name in the output with a next run; `systemctl --user start emdash-fleet-backup.service` (blocking oneshot); read `systemctl --user show emdash-fleet-backup.service -p Result -p ExecMainStatus` and require `Result=success` and `ExecMainStatus=0`. `deps` injects `exec(cmd: string[]): Promise<string>` and `writeFile`, so the unit test runs the whole sequence with fakes and asserts command order, no write when Linger=no, and failure on `Result=failed`.
6. The script path never contains the string `enable-linger` as a command it runs (the string may appear in the refusal message only) and never runs it.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/design.md` (run-schedule-install.ts block) and `issues/chart/emdash-cms/operations/emdash-operations.md` (S5, S7 rows)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{halt,contracts}.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (script entry pattern)
- `.claude/skills/dev-build-emdash/subroutines/launch/acceptance.md` (subroutine doc pattern)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- `run-schedule-install.ts --fleet <abs path>`: consumer repo = `git rev-parse --show-toplevel` of the script's own location (unit tests inject it); bun path = `process.execPath`; `import.meta.main` guard runs `installSchedule` with real `exec` (`Bun.spawn`) and prints a one-line summary.
- `subroutines/phases/schedule-install.md`: route doc with the Bash command `bun .claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts --fleet <abs path>`, the Linger prerequisite stated as an operator step, outputs, halts.
- `export type UnitContext = {consumerRepo: string; fleetPath: string; bunPath: string}`.

## 5. Do-not, reasons, exceptions
- Never run `loginctl enable-linger` (human-only system setting; the plan forbids scripts from changing it). Exception: none.
- Do not touch the real systemd or the home directory in unit tests (use injected fakes and temp dirs).
- Do not edit outside owned paths (U3, U4 own others), do not stage `.claude/settings.json`, stage explicit paths.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: no enable-linger (operator-owned), no real systemd in tests (state leakage), owned paths only, settings.json untouched, mismatch over scope change.

## 6. Ordered steps (about 3 files, under 20 turns)
1. `bun install --frozen-lockfile`.
2. Write `test/schedule-install.test.ts` for criteria 1 to 6, red first.
3. Write `run-schedule-install.ts` and `schedule-install.md`.
4. Commit: `emdash-fleet-backup U5: schedule-install route`.

## 7. Commands
- `bun test ./.claude/skills/admin-emdash-fleet/test/schedule-install.test.ts`
- AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/run-schedule-install.ts .claude/skills/admin-emdash-fleet/test/schedule-install.test.ts`

## 8. Done-when, evidence and report
Every criterion passes with pasted output, each linked to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.

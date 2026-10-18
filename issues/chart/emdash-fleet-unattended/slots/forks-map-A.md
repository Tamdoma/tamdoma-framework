# Fork map A: emdash-fleet-unattended (autopilot, 2026-10-17, origin/main 4df23a318)

## System
- ExecStart is rendered by string interpolation with no quoting (`admin-emdash-fleet/scripts/run-schedule-install.ts:57`, `:79`). systemd splits on whitespace and expands `%` specifiers, so a repo path with a space or `%` never starts (#198).
- The units set no PATH. ExecStart uses the absolute install-time bun (`:157`, `process.execPath`), but its children are found through PATH: bare `bun` (`run-backup.ts:57`, `:74`, `run-health.ts:51`, `:68`), `python3` and `git` (`backup-site.ts:89`, `:96`, `:118`), and the project-local Wrangler (`dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:33-45`), which is a node script and so needs `node` on PATH. Children get only ordinary env including PATH (`run-backup.ts:99-107`).
- At boot the user manager's PATH lacks mise or `~/.bun/bin` until the desktop imports the login env, so catch-up runs fail and the daily backup is lost (#200).
- Wrong sensor: install verification starts the service after login (`run-schedule-install.ts:119-125`), when the manager already holds the session PATH. It passes while the boot case fails.

## Forks
- Q-exec: quote every ExecStart argument by systemd rules (double quotes, escape `\` and `"`, double `%`), in one renderer for both units.
- Q-path: the unit carries an explicit `Environment="PATH=..."` built at install from the resolved directories of bun, node, python3 and git, then the install-time PATH. A unit Environment= value overrides the manager's imported PATH, so boot and session runs see the same PATH and the sensor gap closes for PATH. Absolute paths at every spawn would touch shared Wrangler and backup code and still miss Wrangler's own `node` lookup.
- Q-verify: install fails when any required executable does not resolve, and verification runs the started service with the rendered PATH only, so it no longer depends on the session.

## Pitfalls
- A mise upgrade that removes the old bun or node directory breaks the unit, as `process.execPath` already does today. Re-running schedule-install re-renders. Whether a framework update or the health check should catch a stale path is a question for B.
- Quoting must be tested with space, `%`, `"`, `\` and `$` in the repo path.

## Proposed leaves
1. unit-runtime (#198, #200): one renderer change plus the install check. One leaf, since both edit the same two unit templates and the same verification.

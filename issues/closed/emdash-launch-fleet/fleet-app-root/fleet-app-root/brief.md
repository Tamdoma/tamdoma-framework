# Brief: fleet-app-root

## What

Fleet scripts take the site's app root from the site context, never a free path, and read the admin token where launch writes it:

- `createFleetRunner` (`.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts`) takes `Pick<SiteContext, "account" | "appRoot">` instead of `account` and a root string. The six scripts that pass `process.cwd()` (health-site, write-heartbeat, write-health-heartbeat, run-setup, run-watch-install, run-alert-test) pass the context `resolveSite` builds; run-restore-drill's worktree runner passes `{ account, appRoot: <worktree app root> }`. The other call sites the signature changes follow: backup-site, run-register, run-restore-drill, `test/wrangler-pin.test.ts` and `test/live-probe.ts` (B).
- run-setup's `--repo` flag is deleted, with setup.md's `repo_root` input and command line and the `setup` row in `admin-emdash-fleet/SKILL.md`; run-setup takes the repo from its cwd like the other scripts (B,C).
- health-site reads `EMDASH_TOKEN` from `<appRoot>/.env`, the file launch writes, through launch's existing `.env` reader moved from `dev-build-emdash/scripts/launch-core.ts` into `.claude/skills/_shared/libraries/secret-env`. The moved reader registers the value it returns for redaction; launch-core imports it from there. A missing token halts `MISSING_ENV` naming the variable and the file path. The `health.md` line saying health-site loads `EMDASH_TOKEN` from the client repo's `.env` names `<appRoot>/.env` (C).
- Subroutine docs `admin-emdash-fleet/subroutines/phases/backup.md`, `health.md`, `schedule-install.md` (`fleet_path`) and `register.md` (`EMDASH_FLEET_FILE` input, `fleet_file` output) declare the host-absolute fleet file as `type: string`.
- Health check 6 (`scripts/libraries/health-checks.ts`) fails on any invocation status outside `success` and `clientDisconnected`; the `health.md` check 6 line says so.

## Why

On a subfolder site, six fleet scripts ran Wrangler at the repo root (no wrangler config there), setup doubled `website/website` from a relative `--repo`, and health could not find the token launch wrote to `website/.env` (#892, #906). #197 fixed call sites only, so a new script repeated the bug. Handoff path checks refuse the out-of-repo fleet file (#895). Health alerted on visitors closing the tab (#907).

## Done-criteria

1. For a subfolder fixture site resolved by `resolveSite`, every fleet script that runs Wrangler runs it with cwd `<repo>/website`, with a recording stub Wrangler in the fixture's `website/` and the live site and Cloudflare REST calls faked. Proof: cases at the script boundary beside `admin-emdash-fleet/test/wrangler-pin.test.ts`, red on main for the six scripts.
2. health-site on a subfolder fixture site with no `EMDASH_TOKEN` in the process env reads the token from `<repo>/website/.env`; a check output containing the token is redacted in the health record; a missing token halts `MISSING_ENV` naming `EMDASH_TOKEN` and the file path. Proof: cases in the admin-emdash-fleet tests.
3. Handoff schema validation admits the backup, health, schedule-install and register subroutines with an absolute fleet file path outside the repo, which main refuses. Proof: a case running `.claude/hooks/validation/validate-handoff-schema.ts` over those declarations.
4. Health check 6 passes on `success` plus `clientDisconnected` groups and fails on `scriptThrewException` or an unknown status. Proof: a case in `admin-emdash-fleet/test/health-checks.test.ts` with the status names from charting proof P4.

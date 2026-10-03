# Brief U8: register route and extension overlap

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u8 (detached at leaf head, waves 1 and 2 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write the `register` route and insert two phases into L8's `emdash-cms` extension. Plan decisions D1, D4, F4. Landed: U1 (`readFleet`, `addSite`, `siteContext`, halts), U3 (`readBackupObject`), `test/helpers/fake-runner.ts`. Owns exactly: `scripts/run-register.ts`, `subroutines/phases/register.md`, `test/register.test.ts`, `.claude/extensions/emdash-cms/extension.yaml`, `.claude/extensions/emdash-cms/extension.md`. Shared test resource: none.

## 2. Acceptance criteria
1. `run-register.ts --workspace <ws>` (cwd = client repo): builds `siteContext({repo_root: cwd, workspace})`; lists the account's R2 buckets with `client.listR2Buckets()`; when the bucket named by `ctx.bucket` is absent it throws `FleetHalt` `FLEET_SETUP_MISSING` whose message names `admin-emdash-fleet setup`, BEFORE any fleet-file read or write (test: fake client lacks the bucket; assert no file write call and no spawn call).
2. Reads `EMDASH_FLEET_FILE` from env; empty or unset throws `FLEET_FILE_MISSING`.
3. Reads the fleet file (`readFleet`); when the file does not exist yet, starts from `{_schema_version: "1.0.0", sites: []}`; adds `{repo_root: cwd, workspace}` through `addSite` (idempotent) and writes YAML (js-yaml `dump`) only when the site was absent; the written file validates against `data/emdash-fleet.schema.json`. Registering the same site twice leaves the file byte-identical.
4. Then runs one backup for that site by invoking the injected spawn `bun <skill>/scripts/backup-site.ts --workspace <ws>` with `cwd` = the client repo, parses the LAST stdout line as `SiteResult` (U6 defines `SiteResult = {worker, status, alert_inbox, account_label, run_id}` in `contracts.ts`; if that type is not in `contracts.ts` yet, declare the parse locally and report to A), then reads `_runner/backup/<worker>.json` back through `readBackupObject` and requires `status: "ok"`; a failed backup throws with the recorded error code and message.
5. Extension: in `.claude/extensions/emdash-cms/extension.yaml` insert, directly after `emdash-acceptance`, `{name: emdash-fleet-register, skill: admin-emdash-fleet, route: register, checkpoint: false}` then `{name: emdash-restore-drill, skill: admin-emdash-fleet, route: restore-drill, checkpoint: false}`; `emdash-go-live-ready` stays last. `extension.md` lists the two phases (match its existing wording style). The test parses the YAML (js-yaml) and asserts the phase order, the routes and `checkpoint: false`.

## 3. Read-first list
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{fleet,halt,backup-store,contracts}.ts`, `scripts/run-setup.ts` (entry pattern), `test/helpers/fake-runner.ts`, `data/emdash-fleet.schema.json`
- `.claude/extensions/emdash-cms/extension.yaml`, `extension.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`listR2Buckets`)
- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md` (D4, F4), `design.md` (run-register.ts, extension phases)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- `run-register.ts`: exports `runRegister(deps, input)` with injected `client`, `runner`, `spawn`, `readFile`/`writeFile`, env; `import.meta.main` builds real seams and prints one summary line.
- `subroutines/phases/register.md`: route doc: command `bun .claude/skills/admin-emdash-fleet/scripts/run-register.ts --workspace <ws>`, halts `FLEET_SETUP_MISSING`, `FLEET_FILE_MISSING`, outputs.
- Extension edit is the overlap with L8's file: change only the insertion, nothing else in the file.

## 5. Do-not, reasons, exceptions
- Never write the fleet file before the bucket check passes: a failed setup check must leave the fleet file untouched. Exception: none.
- Do not touch other extension phases or L8 behavior; L8 does not depend on these phases.
- Do not edit outside owned paths (U6, U7 run in parallel); do not stage `.claude/settings.json`; stage explicit paths.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: bucket check precedes any fleet write (halt must leave no trace), only the two-phase insertion in the extension, own paths only, settings.json untouched, mismatch over scope change.

## 6. Ordered steps (about 5 files, under 30 turns)
1. `bun install --frozen-lockfile`.
2. Write `test/register.test.ts` for criteria 1 to 5; red first.
3. Write `run-register.ts`, `register.md`, the extension edits.
4. Commit: `emdash-fleet-backup U8: register route and extension phases`.

## 7. Commands
- `bun test ./.claude/skills/admin-emdash-fleet/test/register.test.ts`
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/run-register.ts .claude/skills/admin-emdash-fleet/test/register.test.ts`

## 8. Done-when, evidence and report
Every criterion passes with pasted output, each linked to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.

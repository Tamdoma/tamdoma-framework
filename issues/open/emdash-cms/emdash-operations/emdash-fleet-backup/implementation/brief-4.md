# Brief U4: setup route

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u4 (detached at leaf head after wave 1 landed). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Write the `setup` route: create the backup bucket, add the 30-day lock and 31-day expiry on `sites/`, and prove the lock with a refused delete read back. Plan decisions D1 (route doc), D6, S2 rule. Prerequisite landed: U1 and A's `test/helpers/fake-runner.ts`. Owns exactly: `scripts/run-setup.ts`, `subroutines/phases/setup.md`, `test/setup.test.ts`. Shared test resource: none for unit tests (the live run is a later unit).

## 2. Acceptance criteria
1. `run-setup.ts --repo <repo_root> --workspace <ws>` builds a `SiteContext` via U1 `siteContext({repo_root, workspace})`, creates the runner with L4 `createWranglerRunner(account, false, repo_root)`, and runs the steps below. The pure core `runSetup(runner, client, ctx, now): Promise<SetupRecord>` is exported and unit-tested.
2. Step 1: `client.listR2Buckets()` lacks `ctx.bucket` -> `wrangler r2 bucket create <bucket>`; present -> no create call. After a create, the list is read again and must hold the bucket.
3. Step 2: `r2 bucket lock add <bucket> backups-30d sites/ --retention-days 30` then `r2 bucket lock list <bucket>`; the list output must show rule `backups-30d`, prefix `sites/`, 30 days (parse it; the record stores the parsed rule). Skip `lock add` when the list already shows an equal rule.
4. Step 3: `r2 bucket lifecycle add <bucket> expire-31d sites/ --expire-days 31 --force` then `lifecycle list <bucket>` must show rule `expire-31d`, prefix `sites/`, 31 days. Skip add when already equal.
5. Step 4 lock proof: key `sites/_lockproof/<ts>`; `r2 object put` a small file, `r2 object delete`, then `r2 object get`. The proof passes only when the final get succeeds. The delete command's own output and exit code are never used as proof (the delete's non-zero exit is tolerated and recorded; use a runner call that does not throw on it, or catch `DeployHalt` for that one call only).
6. Failure paths throw `FleetHalt`/`DeployHalt` with context; a lock list that does not show the rule fails the run (no success-shaped result).
7. Record written to `<repo_root>/.spec/workspaces/<ws>/infrastructure/fleet-setup-<ts>.json` with lock rule, expiry rule and lock proof (key, get result present). Contains no env values.

## 3. Read-first list
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/{wrangler-runner,cf-rest}.ts` (runner, `createCfRestClient(account, dryRun)`, `listR2Buckets`)
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (a script entry pattern: arg parsing, main, JSON output)
- `.claude/skills/admin-emdash-fleet/{scripts/libraries/{fleet,halt,contracts}.ts,test/helpers/fake-runner.ts}`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/plan.md`, design `design.md` (run-setup.ts steps), `issues/chart/emdash-cms/operations/emdash-operations.md` (probe table: lock and lifecycle command forms and output shapes)
- `.claude/skills/dev-build-emdash/subroutines/launch/acceptance.md` (subroutine doc pattern)

## 4. Change list and interfaces
- `run-setup.ts`: exports `runSetup`, `SetupRecord` type; `import.meta.main` guard parses `--repo`, `--workspace`, builds real runner and client, writes the record, prints only a one-line summary. Parsing of `lock list` and `lifecycle list` output: find the real format in the probe table; if wrangler prints JSON use it, else parse the table text with one small pure function, tested with a recorded sample from the probe table.
- `subroutines/phases/setup.md`: route doc: purpose, the one Bash command (`bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --repo <repo_root> --workspace <ws>`), outputs, halt codes. Follow the style of `launch/acceptance.md`; include the front matter that file uses.
- No new halt code unless unavoidable; if needed, report a mismatch.

## 5. Do-not, reasons, exceptions
- Never use a delete command's output as proof (wrangler's delete output lies under a lock). Exception: none.
- Do not run or write the string `time-travel restore` or `enable-linger` anywhere.
- Do not edit outside owned paths (parallel U3, U5 own others), do not stage `.claude/settings.json`, stage explicit paths.
- Do not add fallbacks or broad try/catch; the single tolerated catch is the one lock-proof delete call.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: no delete-output proofs (it lies under locks), no forbidden strings, own paths only, narrow catch, mismatch over scope change.

## 6. Ordered steps (about 3 files, under 20 turns)
1. `bun install --frozen-lockfile`.
2. Write `test/setup.test.ts` with `fakeRunner` and a fake client for criteria 2 to 7 (create vs skip, equal-rule skip, lock list missing the rule fails, lock proof get succeeds vs fails). Red first.
3. Write `run-setup.ts` and `setup.md`.
4. Commit: `emdash-fleet-backup U4: setup route`.

## 7. Commands
- `bun test ./.claude/skills/admin-emdash-fleet/test/setup.test.ts`
- AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'
- `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts .claude/skills/admin-emdash-fleet/test/setup.test.ts`

## 8. Done-when, evidence and report
Every criterion passes with pasted output, each linked to its test name.
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return the commit ID.

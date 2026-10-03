# Brief U12: infer the deployed commit of a manual Build (review A finding F1, operator decision option 1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-u12 (detached at leaf head `3427837f7`). Skill root: `.claude/skills/admin-emdash-fleet/`.
Reminder: Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
L8's launch and go-live start production Builds through the Builds API. Those Builds record `build_trigger_source: "manual"`, `commit_hash: ""` and a `branch` (live example: `{"build_trigger_source":"manual","branch":"main","commit_hash":""}`). The single-Build endpoint has no other commit field. Today `resolveDeployedCommit` treats the empty hash as absent and halts `DEPLOYED_COMMIT_UNVERIFIED`, so `emdash-fleet-register` fails on every freshly launched site. The operator changed the locked decision (see `design.md` backup-site step 7, third bullet, and `plan.md` IN7): when the newest successful Build is manual, infer `deployed_commit` as the tip of `origin/<branch>` at the Build's `running_on`, from local history, and record it as inferred in the manifest.

Binding rule: `git rev-list -1 --first-parent --before=<running_on> origin/<branch>` run in the client repo (`repoRoot`). No `git fetch`. Local `HEAD` is never used. A missing `origin/<branch>` ref, a git failure, or an empty result halts `DEPLOYED_COMMIT_UNVERIFIED` with the branch and `running_on` in the context. Real data check (V0 fixture repo): the rule gives `bcfd66f4363e` for running_on `2026-10-02T10:12:47.091Z` and `2026-10-02T10:17:36.991Z`, which is the commit of the push Build at 10:12:44.

## 2. Acceptance criteria
1. The manifest has a required field `deployed_commit_source`: `"build"` when the Build's own `commit_hash` was used, `"inferred"` when the commit came from the rule above. Update `data/backup-manifest.schema.json` and the `BackupManifest` type in `scripts/libraries/contracts.ts`, and every manifest literal in tests.
2. `resolveDeployedCommit` keeps its selection of the newest successful Build and its window check for both sources. For a manual Build with a branch it returns the inferred commit with source `"inferred"`. For a push Build with a commit it returns source `"build"`. A Build with no commit and no branch halts `DEPLOYED_COMMIT_UNVERIFIED`.
3. The inference calls git through one small async seam injected into `BackupSiteDeps` (for example `localTipAt(branch, before): Promise<string | null>`). The production implementation runs the binding command with `Bun.spawn` in `repoRoot`. No `git fetch` anywhere (a text scan test for `git fetch` in the skill's scripts must stay green).
4. Tests (red first, then green):
   a. The existing test "halts DEPLOYED_COMMIT_UNVERIFIED when the newest successful Build was started manually with an empty commit_hash" is replaced by: a manual-newest Build sequence shaped like the live one (builds in `test/fixtures/builds.json` extended with a manual Build whose `branch` is `main`) records the inferred commit, `deployed_commit_source: "inferred"`, and the window check still applies (a deployment outside the manual Build's window halts and writes no manifest).
   b. A real-git test: a temp repo with three commits at controlled committer dates (`GIT_COMMITTER_DATE`), `refs/remotes/origin/main` pointing at the last, and a Build `running_on` between the second and third: the production seam returns the second commit. A commit after `running_on` and a local-only branch commit ahead of `origin/main` are not chosen.
   c. Missing `origin/<branch>` ref, and a `running_on` before the first commit, each halt `DEPLOYED_COMMIT_UNVERIFIED`.
   d. A push-triggered newest Build still records `deployed_commit_source: "build"` (existing tests updated).
5. `parseBuilds` in `cf-builds.ts` keeps the branch (`build_trigger_metadata.branch`, string or null) at the boundary schema. Empty strings stay normalized to null as today.
6. `subroutines/phases/backup.md` step 7 describes both sources and the halt. The manifest field list in the doc includes `deployed_commit_source`.
7. The drill (`run-restore-drill.ts`) needs no behavior change. Its manifest literal in `test/restore-drill.test.ts` gains the field. The suite stays green.

## 3. Read-first list
- `scripts/libraries/{deployed-commit,cf-builds,contracts}.ts`, `scripts/backup-site.ts` (`BackupSiteDeps`, `createBackup`, `main`), `test/backup-site.test.ts`, `test/fixtures/builds.json`, `test/fixtures/README.md`, `test/fleet.test.ts` and `test/restore-drill.test.ts` (manifest literals), `data/backup-manifest.schema.json`, `subroutines/phases/backup.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/design.md` backup-site step 7 and `plan.md` IN7
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
- `deployed-commit.ts`: `Build.build_trigger_metadata` gains `branch: string | null`. `DeployedCommit` gains `source: "build" | "inferred"`. Keep selection and window logic as is. Keep the function pure where you can: the git read is injected, so a small async wrapper or a two-step (`resolve` returns a pending-inference shape) is your choice. Smallest correct diff wins.
- `cf-builds.ts`: parse and keep `branch`.
- `backup-site.ts`: add the injected seam to `BackupSiteDeps`, wire the production implementation in `main`, put `deployed_commit_source` in the manifest.
- Own paths: `scripts/libraries/{deployed-commit,cf-builds,contracts}.ts`, `scripts/backup-site.ts`, `data/backup-manifest.schema.json`, `test/{backup-site,fleet,restore-drill}.test.ts`, `test/fixtures/builds.json`, `test/fixtures/README.md` (only if it documents the Build shape), `subroutines/phases/backup.md`.

## 5. Do-not, reasons and exceptions
- Do not edit L8 or L4 files (`.claude/extensions/**`, `.claude/skills/dev-build-emdash/**`, `.claude/skills/dev-cf-workers-deploy/**`): the operator excluded them. Exception: none.
- Do not edit `design.md`, `plan.md` or any file under `issues/`: A already updated them. Exception: none.
- Do not use local `HEAD`, `git fetch`, or a remote other than `origin`. A local commit ahead of production must never be chosen. Exception: none.
- No fallback chains: a missing ref or empty result halts, it never falls back to `HEAD` or the local branch.
- No `time-travel restore` string, no delete under `sites/`, no raw `d1 export` output in records. Test git repos live in temp dirs and use synthetic data only. Never open or print `.env` files.
- Do not stage `.claude/settings.json`. Stage explicit paths. Add no co-author line to commit messages.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: manual-Build inference only, rule exactly as bound, no HEAD/fetch/fallback, no L8/L4/issues edits, synthetic test data, settings.json untouched, no co-author, mismatch over scope change.

## 6. Ordered steps
Advisory size: about 9 files, 40 turns or fewer.
1. Write the tests of criterion 4 and the manifest-field assertions first. See them fail on current code and paste the red output.
2. `cf-builds.ts` branch, `deployed-commit.ts` inference shape, schema and `contracts.ts`.
3. `backup-site.ts` seam, production git implementation, manifest field.
4. Update manifest literals in `fleet.test.ts` and `restore-drill.test.ts`, then `backup.md`.
5. Run section 7 commands. Commit only your chunk with explicit paths: `git commit -m "emdash-fleet-backup U12: infer the deployed commit of a manual Build"`.

## 7. Commands
Install first: `bun install --frozen-lockfile`.
- `bun test ./.claude/skills/admin-emdash-fleet/test` (leading `./` is required).
- `AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bash -c ': "${AKROGON_BASE:?}" && bun run hooks:parity && bun run contracts:verify'`
- Typecheck of touched files: `./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun <touched .ts files>`

## 8. Done-when, evidence and report
Criteria 1 to 7 hold, red then green evidence for 4a to 4d is pasted, the suite is green, the commit ID is returned. Report these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

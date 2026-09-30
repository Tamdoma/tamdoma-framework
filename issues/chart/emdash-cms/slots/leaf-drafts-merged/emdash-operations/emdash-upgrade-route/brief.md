# Brief: emdash-upgrade-route

## What
`dev-build-emdash` (created by L7 `emdash-conversion`) gains the on-demand route `upgrade`. The operator asks an agent to run it in one client repo at a time. The freeze holds L5's service-token credentials in memory only, so everything from freeze through rollback runs in one process, `run-upgrade.ts run`. The agent starts it in the background. It stops at the two operator checkpoints the operations Taken names and waits for the decision that `run-upgrade.ts decide` records. (A,B,C)
1. `freeze`: L5's `openGate(client, pathFreezePlan(host, ["/_emdash/admin", "/_emdash/api"], ["/_emdash/api/media/file"], adminEmail, projectConfig), recordPath)` on the canonical host, with L5's record `<dirname(deploy_config_path)>/access-gate.json` as `recordPath`. A launch gate and an upgrade freeze share that one file, so neither opens while the other is open. It allows the agency admin and the service token on `<host>/_emdash/admin` and `<host>/_emdash/api`, and a more specific app bypasses `<host>/_emdash/api/media/file` for everyone (editor-access Probes, S5). `/_emdash/media/asset/*` stays outside the gate. Then a Playwright check proves that an anonymous visitor loads the homepage and its images and is blocked from the admin. (A,B,C)
2. `scheduled-check`: lists scheduled publications due inside the window through the freeze. It halts when any are due.
3. `recovery-point`: the Time Travel bookmark and a `d1 export`, stored in the locked backup bucket, plus the active Worker version and the pre-upgrade manifest collections.
4. `bump`: sets `emdash` and `@emdash-cms/cloudflare` to the same exact version, runs `bun install`, and commits `package.json` and `bun.lock`. When the target equals the current pair, the run is recorded as a no-op verification run with no commit, no push and no revert. Operator checkpoint. (A,B)
5. `push`: pushes, waits for Builds, records `emdash migrate --status`, sends the first request, runs `emdash migrate --check` and smoke checks. Failures here are recorded, not halts, so the run always reaches the next checkpoint with the credentials still held. Operator checkpoint. (A,B)
6. On go: a post-upgrade backup through L11's `backup-site.ts`, whose manifest `deployed_commit` must equal the bump commit. Then the freeze closes, and L11's `restore-drill --run-id <that run>` runs on the new code. (A,B)
7. On no-go: `rollback` reverts only the recorded bump commit and redeploys through Builds while frozen. If the data is incompatible, it prints the recorded bookmark for an operator-run Time Travel restore and records the undo bookmark the operator supplies. It never runs the restore. Then the freeze closes.
8. `unfreeze`: the only separate step. It calls L5's `closeGate(client, record, recordPath)` from the gate record alone, then proves the EmDash login page is reachable again. It is valid for any recorded open freeze, including one left by a halt before `push`. (A,B,C)

A non-canary run needs a successful canary record for the same version on the same account.

## Why
EmDash migrations only go forward and run on the first request. An upgrade that breaks a client database needs a known recovery point, taken while no one can write, and a go/no-go before clients edit again. The freeze must keep public pages and images working, because Access cannot filter by method, and public media is served under `/_emdash/api/media/file/`.

## Done-criteria
1. `bun test .claude/skills/dev-build-emdash/test/upgrade.test.ts` passes:
   - The freeze plan holds exactly these values: allow `<host>/_emdash/admin` and `<host>/_emdash/api`, bypass `<host>/_emdash/api/media/file`, for the domain host only. When the project keeps workers.dev served after go-live, `pathFreezePlan` with the parsed deploy config stops with `ACCESS_FREEZE_WORKERS_DEV_ENABLED` and changes nothing. (A,C)
   - `scheduled-check` fails on a recorded list holding an item due inside the window and on a published item with `scheduledAt` inside the window. It passes on one due after the window.
   - `bump` refuses two different versions, and refuses a range specifier.
   - `bump` with the target equal to the current pair records a no-op and makes no commit. `bump` halts with `UPGRADE_BUMP_NO_CHANGE` when `commitExactFiles` returns the pre-bump `HEAD`. `rollback` refuses unless the record holds a bump commit different from the pre-bump `HEAD`, so it never reverts unrelated work. (A,B)
   - A non-canary run without a canary record halts with `UPGRADE_CANARY_MISSING`.
   - `decide` refuses a step the record is not waiting on.
   - After a `UPGRADE_SCHEDULED_DUE` halt, `unfreeze` closes the recorded open freeze with a fake client and sets `closed_at`. (A,B)
   - The go path halts with `UPGRADE_DRILL_COMMIT_MISMATCH` when the post-upgrade manifest's `deployed_commit` differs from the bump commit. (A,B)
   - The upgrade record, the gate record and every captured log line hold neither the service-token client ID nor its secret. (A,C)
   - A scan finds no `time-travel restore` invocation.
2. Live, `TAMDOMA` account, on a throwaway EmDash site launched through L8's extension. L8's launch is the initialized-site fixture: setup claimed, one media item imported, and the `admin`-scoped `EMDASH_TOKEN` created. The fixture project is launched on the published EmDash release before the kit pin, so the bump to the kit pin is a real version change. (A,B,C) L7's `convert` writes the kit pin, so a fixture stage runs after `convert` and before `launch`. It sets `emdash` and `@emdash-cms/cloudflare` in `package.json` to the older exact equal pair and reinstalls. L8's pin check accepts that pair, and the launch commits it. L7 is unchanged. (A,B) The canary run goes through `run` with go at both checkpoints, after criterion 4's rollback run returned the site to the prior release. The upgrade record shows each of these:
   - the Playwright freeze check passed, with its trace path
   - the anonymous admin request got a 302 to `*.cloudflareaccess.com`
   - the service-token admin request got a 302 to `/_emdash/admin/login`
   - the export object is read back from the bucket
   - `migrate --check` exited 0
   - the smoke results
   - the post-upgrade backup run ID, with its manifest `deployed_commit` equal to the bump commit (A,B)
   - L5 `closeGate` proved deletion
   - the EmDash login redirect is back for anonymous requests
   - L11's drill passed on that run ID (A,B)
3. Live negative: a run on the same site after the canary with a scheduled entry due in 10 minutes (a draft created with `POST /_emdash/api/content/{collection}`, then `POST /_emdash/api/content/{collection}/{id}/schedule` with `scheduledAt`, verification Probes, S6). `run` halts with `UPGRADE_SCHEDULED_DUE` and leaves the freeze recorded open. `unfreeze` then removes it with read-back. (A,B)
4. Live rollback, run first on the fresh fixture: `run` bumps from the prior release to the kit pin, pushes, and gets no-go at the push checkpoint. No downgrade of a migrated database is needed, because this run comes before the canary. The record shows these results: (A,B)
   - the remote head's `package.json` holds the prior exact versions
   - the Builds run for that commit succeeded
   - `GET /workers/scripts/{name}/deployments` shows a new active version that replaced the upgraded one
   - smoke checks pass
   - the freeze closed with read-back

   The record holds the bookmark and states that no Time Travel restore ran.
5. Cleanup deletes the throwaway site through L4's cleanup steps, proven by list read-back. The recovery-point objects stay under the bucket lock by design.
6. `bun run skills:typecheck` passes with `run-upgrade.ts`, `libraries/upgrade-plan.ts` and `test/upgrade.test.ts` added to its file list. `hooks:typecheck` does not cover skills. (A,C)

## Credentials
- `<LABEL>_CF_ACCOUNT_ID`: the Cloudflare account ID, from the dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: the deploy token. `emdash migrate --check` needs D1 access, the freeze needs the Access permissions, and the Builds calls need the Builds permissions. All are already required by L4 and L5, and all returned 200 with the probe token (deploy-runtime Probes, S5, editor-access Probes, S5, operations Probes, S5).
- `<LABEL>_EMDASH_ADMIN_EMAIL`: the agency admin allowed through the freeze. This leaf reads it through the registry `emdash.admin_email_env` with `readSecret` and halts on an empty value. (A,B,C)
- `<LABEL>_EMDASH_BACKUP_BUCKET`: the backup bucket from L11, holding the recovery point. It is read through L11's `siteContext`. (A,B,C)
- `EMDASH_TOKEN`: per site, in the client repo `.env`. It is the agency admin's `admin`-scoped EmDash API token (the manifest needs `admin`, editor-access Probes, S6). L8 creates it at launch, which is why this leaf is blocked by `emdash-launch`. (A,C)
- Created at run time and held in the `run` process memory only: the freeze service token's client ID and secret. They are never written to disk, printed or recorded, and are deleted with the token at close. (A,B,C)
- Existing `<LABEL>_GITHUB_REPO_TOKEN`, only when `origin` cannot push, the same as the deploy skill.

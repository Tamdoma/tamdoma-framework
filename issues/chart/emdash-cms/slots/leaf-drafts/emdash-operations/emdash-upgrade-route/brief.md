# Brief: emdash-upgrade-route

## What
`dev-build-emdash` (created by L7 `emdash-conversion`) gains the on-demand route `upgrade`. The operator asks an agent to run it in one client repo at a time. It runs as separate steps, with an operator checkpoint where the operations Taken names one:
1. `freeze`: L5's `open-paths` on the site hosts. It allows the agency admin and a service token on the path destinations `<host>/_emdash/admin` and `<host>/_emdash/api`, and a more specific app bypasses `<host>/_emdash/api/media/file` for everyone (editor-access Probes, S5). `/_emdash/media/asset/*` stays outside the gate. Then a Playwright check proves that an anonymous visitor loads the homepage and its images and is blocked from the admin.
2. `scheduled-check`: lists scheduled publications due inside the window through the freeze. It halts when any are due.
3. `recovery-point`: the Time Travel bookmark and a `d1 export`, stored in the locked backup bucket, plus the active Worker version and the pre-upgrade manifest collections.
4. `bump`: sets `emdash` and `@emdash-cms/cloudflare` to the same exact version, runs `bun install`, and commits `package.json` and `bun.lock`. Operator checkpoint. `push` then pushes, waits for Builds, records `emdash migrate --status`, sends the first request, requires `emdash migrate --check` to pass, and runs smoke checks. Operator checkpoint.
5. `rollback` (only when the operator says no-go): reverts the bump commit and redeploys through Builds while frozen. If the data is incompatible, it prints the recorded bookmark for an operator-run Time Travel restore and records the undo bookmark the operator supplies. It never runs the restore.
6. `unfreeze`: L5's `close`, then proves the EmDash login page is reachable again. It then runs L11's `restore-drill` on the new code.

A non-canary run needs a successful canary record for the same version on the same account.

## Why
EmDash migrations only go forward and run on the first request. An upgrade that breaks a client database needs a known recovery point, taken while no one can write, and a go/no-go before clients edit again. The freeze must keep public pages and images working, because Access cannot filter by method, and public media is served under `/_emdash/api/media/file/`.

## Done-criteria
1. `bun test .claude/skills/dev-build-emdash/test/upgrade.test.ts` passes:
   - The freeze plan holds exactly these values: allow `<host>/_emdash/admin` and `<host>/_emdash/api`, bypass `<host>/_emdash/api/media/file`, for the domain host only. When the project keeps workers.dev served after go-live, the freeze stops with `emdash-access-gate`'s halt `ACCESS_FREEZE_WORKERS_DEV_ENABLED` and changes nothing.
   - `scheduled-check` fails on a recorded list holding an item due inside the window and on a published item with `scheduledAt` inside the window. It passes on one due after the window.
   - `bump` refuses two different versions, and refuses a range specifier.
   - A non-canary run without a canary record halts with `UPGRADE_CANARY_MISSING`.
   - Each step refuses to run when the previous step's record is missing.
   - A scan finds no `time-travel restore` invocation.
2. Live, `TAMDOMA` account, on a throwaway EmDash site deployed by L4 at the current pin, with one media item. The canary run goes through `freeze`, `scheduled-check`, `recovery-point`, `bump` (to a newer published EmDash version, or the same version when none is newer, recorded as such), `push` and `unfreeze`. The upgrade record shows each of these:
   - the Playwright freeze check passed, with its trace path
   - the anonymous admin request got a 302 to `*.cloudflareaccess.com`
   - the service-token admin request got a 302 to `/_emdash/admin/login`
   - the export object is read back from the bucket
   - `migrate --check` exited 0
   - the smoke results
   - L5 `close` proved deletion
   - the EmDash login redirect is back for anonymous requests
   - L11's drill passed on the new code
3. Live negative: a second run on the same site with a scheduled entry due in 10 minutes (a draft created with `POST /_emdash/api/content/{collection}`, then `POST /_emdash/api/content/{collection}/{id}/schedule` with `scheduledAt`, verification Probes, S6). `scheduled-check` halts with `UPGRADE_SCHEDULED_DUE`. `unfreeze` then removes the freeze with read-back.
4. Live rollback: a third run bumps, pushes, and then runs `rollback`. The record shows these results:
   - the remote head's `package.json` holds the prior exact versions
   - the Builds run for that commit succeeded
   - `GET /workers/scripts/{name}/deployments` shows a new active version that replaced the upgraded one
   - smoke checks pass
   - `unfreeze` completes

   The record holds the bookmark and states that no Time Travel restore ran.
5. Cleanup deletes the throwaway site through L4's cleanup steps, proven by list read-back. The recovery-point objects stay under the bucket lock by design.
6. `bun run hooks:typecheck` passes.

## Credentials
- `<LABEL>_CF_ACCOUNT_ID`: the Cloudflare account ID, from the dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: the deploy token. `emdash migrate --check` needs D1 access, the freeze needs the Access permissions, and the Builds calls need the Builds permissions. All are already required by L4 and L5, and all returned 200 with the probe token (deploy-runtime Probes, S5, editor-access Probes, S5, operations Probes, S5).
- `<LABEL>_EMDASH_ADMIN_EMAIL`: the agency admin allowed through the freeze.
- `<LABEL>_EMDASH_BACKUP_BUCKET`: the backup bucket from L11, holding the recovery point.
- `EMDASH_TOKEN`: per site, in the client repo `.env`. It is the agency admin's `admin`-scoped EmDash API token (the manifest needs `admin`, editor-access Probes, S6). L8 creates it at launch. On the throwaway site the leaf creates its own the same agent-only way, through L8's launch steps.
- Created at run time, never printed: the freeze service token, in `.emdash-access.env` from L5.
- Existing `<LABEL>_GITHUB_REPO_TOKEN`, only when `origin` cannot push, the same as the deploy skill.

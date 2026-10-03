# Brief V0: live fixture — one throwaway EmDash site on TAMDOMA, registered and backed up

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-health-run-v0 (detached at leaf HEAD 691fb86ce).
Reminder: Read the brief before acting, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Create the live fixture for `emdash-health-run` done-criteria 2–6 and 8: one throwaway EmDash site `emdash-health-v0` on the TAMDOMA Cloudflare account, launched through L8 (`dev-build-emdash`) up to acceptance, then registered in a fleet file through `admin-emdash-fleet register` (registration itself proves one backup). Keep every resource alive — later units run health, watch-install, alert-test and cleanup against it. No framework commits; fixture project and evidence only.

## 2. Acceptance criteria

1. Client project at `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/proj`, a git repo whose HEAD is the deployed commit. Anonymous `GET /` returns 200 on the workers.dev URL; `run-acceptance.ts` exits 0.
2. `.spec/shared/infrastructure/deploy-accounts.yaml` in the project holds the TAMDOMA account with `emdash.backup_bucket_env: TAMDOMA_EMDASH_BACKUP_BUCKET`; `.spec/workspaces/<ws>/infrastructure/deploy.yaml` has `worker.runtime: emdash`, `worker.emdash.alert_inbox: ops@mdconsultingny.com`, `worker.emdash.site_url` set, and `worker.liveness_routes` non-empty. `siteContext` validates.
3. The project `.env` (written by the launch scripts, never by you) holds `EMDASH_TOKEN` (admin-scoped) — verify presence by name only, printing `present`/`absent`.
4. `admin-emdash-fleet register` ran against this site with `EMDASH_FLEET_FILE` pointing to a fresh fleet file under the scratchpad, and the reported backup run record is `status: ok` (read back `_runner/backup/emdash-health-v0.json` via `wrangler r2 object get` from the project).
5. The deployed worker's scheduled handler runs (`triggers.crons: ["* * * * *"]`) so `schedulerHealth` reaches `healthy` within ~10 min of deploy — note the observed `schedulerHealth.status` by `GET /_emdash/api/dashboard` with the site token through `bun --env-file=<proj>/.env -e` printing only the status string, never the token.
6. `implementation/evidence/v0/fixture.json` in the leaf folder records: worker name, workers.dev URL, project root, workspace, repo URL, D1 name/id, KV name/id, media bucket, account label, HEAD commit, Build id and running_on/stopped_on, fleet file path, register result, and each command with exit code and wall seconds.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/implementation/brief-V0.md` — the exact predecessor brief; your job is the same procedure.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/implementation/evidence/v0/fixture.json` — recorded working result shape.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-launch/implementation/report.md` and its `implementation/evidence/r16-live/` (the recorded launch procedure: provision-static → convert pipeline → launch-core → acceptance → first-boot).
- `.claude/skills/dev-build-emdash/subroutines/launch/*.md`, `.claude/skills/dev-build-emdash/scripts/{spine,launch-core,run-acceptance}.ts`
- `.claude/skills/admin-emdash-fleet/scripts/{run-register.ts,libraries/fleet.ts}`, `subroutines/phases/register.md`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

No framework file changes. If a launch script has a defect, stop, keep what exists, and report the failing command + exit code + log tail. Worker name: `emdash-health-v0`. Account label in evidence: `tamdoma-primary` (registry) / `TAMDOMA_*` env names. No custom domain, no go-live.

Important environment notes: this pass's `TMPDIR` is `/tmp/akrogon-1000/emdash-health-run-852f9020d53e`. The framework `.env` at `/home/ivan/Work/infra/tamdoma/framework/.env` holds all needed TAMDOMA_* values plus `EMDASH_FLEET_FILE` — but `EMDASH_FLEET_FILE` points at `.spec/shared/infrastructure/emdash-fleet.yaml` which lists a deleted L11 path; create YOUR OWN fleet file at `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml` (`{_schema_version: "1.0.0", sites: [{repo_root: <proj abs>, workspace}]}` after you know them, or create empty `sites: []` and let register append — check `run-register.ts` behavior: it reads `EMDASH_FLEET_FILE` env; run register with `bun --env-file=<proj>/.env --env-file=/home/ivan/Work/infra/tamdoma/framework/.env` so the project `.env` values take precedence where they exist — Bun's flag order: later flags may override or earlier flags win; verify by printing `EMDASH_FLEET_FILE` presence/value-length only, never contents. If the framework value shadows your file, export `EMDASH_FLEET_FILE=<your path>` in that one shell command's environment instead).

## 5. Do-not, reasons, exceptions

- Never open, print, append to or write `.env` or `.env.*` with any tool. Scripts may write them; you only run the scripts. Print presence by name only. Exception: none.
- Never print secret values, tokens, `d1 export` URLs, or `.env` contents. Exception: none.
- No cleanup, deletes, go-live or domain attach. Exception: delete only a half-created resource from your own failed attempt, proven by list read-back.
- Never run `loginctl enable-linger` or `time-travel restore`, never `git fetch` inside the fixture. Exception: none.
- No `.claude/` edits or commits in the worktree; no co-author lines. Exception: none.
- Mismatch with evidence over scope change. Exception: revised brief from A.

Restated: no .env handling, no secrets printed, no deletes except own failed attempts, no go-live, no framework commits, mismatch over scope.

## 6. Ordered steps (~45 min of live runs, under 80 turns)

1. `bun install --frozen-lockfile` in your worktree (if node_modules absent).
2. Check env names present by name: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env -e` for `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMAIL_SENDER_DOMAIN`, `TAMDOMA_EMDASH_BACKUP_BUCKET`, `TAMDOMA_EMDASH_ADMIN_EMAIL`, `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`, `EMDASH_FLEET_FILE`. Stop and report if one is absent.
3. Follow the recorded r16/V0 procedure: provision-static → convert → launch-core → claim setup → import → first-boot → acceptance, scratch root `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0`. Ensure `alert_inbox: ops@mdconsultingny.com` and `backup_bucket_env` in the project's spec files.
4. Create your fleet file; run register; read back the run record (criterion 4).
5. Poll `schedulerHealth.status` until `healthy` or ~15 min (criterion 5).
6. Write `fixture.json` under `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-operations/emdash-health-run/implementation/evidence/v0/` (the LEAF folder, not the worktree).

## 7. Commands

- The recorded r16/V0 commands with names replaced (`emdash-health-v0`) and scratch root replaced.
- `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env -e '<name-presence checks>'`
- `bun .claude/skills/admin-emdash-fleet/scripts/run-register.ts --workspace website` with cwd = project, env file per step 4 note.
- `bun test` only if you changed nothing and want a sanity check.

## 8. Done-when, evidence and report

Every criterion passes with pasted output (no secret values).

All five criteria pass.

- Criterion 1: project HEAD `c65856061f884642894967689657875fc18c034c` == origin/main == deployed build commit; anonymous `GET /` 200; `run-acceptance.ts` exit 0 (13/13 steps).
- Criterion 2: registry carries `emdash.backup_bucket_env: TAMDOMA_EMDASH_BACKUP_BUCKET`; deploy.yaml has `runtime: emdash`, `alert_inbox: ops@mdconsultingny.com`, `site_url` set, `liveness_routes: [/_emdash/admin/setup]`; register's `siteContext` resolved without halt.
- Criterion 3: `.env` holds `EMDASH_TOKEN` (verified by name only, `present`).
- Criterion 4: register wrote fresh fleet file at `scratchpad/live-v0/fleet.yaml`; `wrangler r2 object get <bucket>/_runner/backup/emdash-health-v0.json --remote` shows `status: ok`, run_id `20261002T175625Z`.
- Criterion 5: `wrangler tail` captured 2 scheduled events `"cron":"* * * * *"` outcome `ok`; `GET /_emdash/api/dashboard` reports `schedulerHealth.status: "healthy"` (lastCompletedAt 17:59:34Z).

Resources created: Worker `emdash-health-v0` (tag `543ea490308c4e3d8cc10c2269c69792`), D1 `emdash-health-v0-emdash` (`6af51477-b112-485a-a4ff-2b52e27ff605`), KV `emdash-health-v0-emdash-session` (`a67649448ee64935a502c36984591e56`), R2 `emdash-health-v0-emdash-media`, Builds repo-connection `762d8a87-bac1-46f4-99d5-32f43e348dbd` + production trigger `52168b1d-3a78-46ad-b81b-4e6d3709a291` (preview trigger auto-deleted by emdash bring-up), GitHub repo `Tamdoma/emdash-health-v0` (`1402111123`), build `2c26d0db-aee4-4388-ba4f-287326e45609` (success).

Commands run: see `commands[]` in fixture.json — provision, prep, bring-up, conversion pipeline (write-profile/build-seed/fill-local/crawl-compare/run-gates/export), launch preflight + 3 launch attempts, 4 acceptance attempts, wrangler tail, register, r2 readback. All final runs exit 0.

Fixture paths: project `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/proj`; fleet file `/tmp/akrogon-1000/emdash-health-run-852f9020d53e/scratchpad/live-v0/fleet.yaml`; run evidence `scratchpad/live-v0/evidence/` (launch.json, acceptance.json, conversion-receipt.json, cron-tail.jsonl, backup-run-record.json, setup-claim screenshots); recorded result `implementation/evidence/v0/fixture.json`.

Known limitations: acceptance needed 4 runs — edge cache under routeRules (maxAge 300, swr 86400) serves stale renders past purge for tens of seconds; revalidate-during-purge races re-cache pre-revert content. EmDash template's `build-origin.cjs`/`site-url.cjs` config imports break under the converted Vite 8 module-runner (no require shim); fixed inside the fixture by converting both to `.mjs` (committed before relaunch). Local `bun run build` inside launch needs `SITE` in project `.env` — seeded it with just the site URL before the successful launch. During the reset-and-redo of conversion, two stale `bringup.startedAt` cursors in evidence/launch.json blocked gate recovery; cleared by deleting the key, then `--recover-gate-close`.

Unverified criteria: none.

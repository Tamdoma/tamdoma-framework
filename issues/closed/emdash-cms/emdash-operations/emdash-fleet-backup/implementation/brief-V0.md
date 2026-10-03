# Brief V0: live fixture, an L8 launch of one throwaway EmDash site on TAMDOMA up to acceptance

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-fleet-backup-v0 (detached at the leaf head after waves 1 to 4 landed).
Reminder: Read the brief before acting, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal
Create the initialized-site fixture that done-criteria 3 to 6 need: one throwaway EmDash site on the `TAMDOMA` Cloudflare account, launched through L8 (`dev-build-emdash`) up to and including `emdash-acceptance` (launch, setup claimed, import, first boot, acceptance). The site's imported content must hold at least one media item whose D1 `media.content_hash` is non-null (format `sha1:<hex>`). Keep everything alive when you finish: later units back it up, drill-restore it and clean it up. Owns: nothing in the framework (no commit). Fixture project directory and evidence only. Shared test resource: the TAMDOMA account, the fixture repo.

## 2. Acceptance criteria
1. A client-style project directory exists at `<scratchpad>/live-v0/proj` (scratchpad path is in your environment notes of the dispatcher: `/var/tmp/akrogon-1000/emdash-fleet-backup-5da071ff4517/claude-1000/-home-ivan-Work-infra-tamdoma-framework-issues-worktrees-emdash-fleet-backup/adc47027-2a34-45c1-a4b9-b536d5dbfa4b/scratchpad/live-v0/proj`) and is a git repo whose `HEAD` is the commit the Cloudflare Build deployed.
2. The live site serves: anonymous `GET /` is 200 on the workers.dev URL, setup is claimed, and `run-acceptance.ts` exits 0 (all steps incl. image change). First boot `verify-first-boot.ts` exit 0 is wanted but not required for this unit; record its result.
3. `.spec/shared/infrastructure/deploy-accounts.yaml` in the project holds the `TAMDOMA` account with `emdash.backup_bucket_env: TAMDOMA_EMDASH_BACKUP_BUCKET` (inspect `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.schema.json` for the exact field names), and `.spec/workspaces/<ws>/infrastructure/deploy.yaml` has `worker.runtime: emdash` and `worker.emdash.alert_inbox` set to `ops@mdconsultingny.com`. Both validate with `readFleet`/`siteContext` from `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` (call `siteContext({repo_root, workspace, ...})` against the project through `bun --env-file=<framework .env> -e`; print only `ok` or the halt code, never values).
4. Media with hashes: read `SELECT storage_key, content_hash FROM media` from the live D1 with project-local wrangler (`d1 execute <db> --remote --json --command ...`) and write it to `implementation/evidence/v0/media-rows.json`. At least one row has a non-null `content_hash`. If none does, find the way the importer or admin upload sets the hash, try it, and report the cause in section 8 if you cannot.
5. `implementation/evidence/v0/fixture.json` holds: worker name, workers.dev URL, project root, workspace name, repo URL, D1 database name and id, KV namespace name, media bucket name, account label, project HEAD commit, the Cloudflare Build id and `running_on`/`stopped_on` when you can read them, and each command with exit code and wall seconds.

## 3. Read-first list
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-launch/implementation/report.md` (section "Repair round 4 (live C8)" and the last section) and `implementation/evidence/r16-live/{command-results.json,fixture.json,bring-up.log}` in that leaf. It is the recorded procedure that worked: static baseline (`provision-static/resume-static.ts`), conversion (`write-profile`, `build-seed`, `fill-local`, `crawl-compare`, `run-gates`, `export`), `launch-core.ts --launch`, `run-acceptance.ts`, `acceptance-labels.playwright.ts`, `verify-first-boot.ts`. The scripts live in `.claude/skills/dev-build-emdash/scripts/` and `.claude/skills/dev-cf-workers-deploy/scripts/`.
- `.claude/skills/dev-build-emdash/subroutines/launch/*.md` and `.claude/skills/dev-build-emdash/test/fixture-simple-banner` and `.claude/skills/dev-build-emdash/test/fixture/` (the image section source named in that fixture.json)
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` (what `siteContext` reads)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces
No framework file changes. If a launch script has a defect that blocks you, do not fix it: stop, keep what exists and report the failing command, exit code and log tail (section 8). Worker name: `emdash-fleet-v0` (the prior fixtures used `emdash-launch-r16`; keep the same naming pattern so cleanup tooling matches). Domain, go-live and the human GitHub sign-in stay out of scope: no custom domain, no `confirm_cutover`.

## 5. Do-not, reasons, exceptions
- Never open, print, append to or write `.env` or `.env.*` with any tool. Run needed scripts as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>` (framework scripts) or `bun --env-file=<project>/.env <script>` where the recorded procedure says so. A launch script may itself write the project's `.env`. Reason: secrets must not enter the transcript. Exception: none.
- Never print secret values. Print presence by name only.
- Do not run any cleanup, delete a resource, run go-live or attach a domain. Reason: units V1 to V5 use this site. Exception: delete only a half-created resource from a failed attempt of your own, and prove it by list read-back.
- Never run `loginctl enable-linger`. Never run `time-travel restore`. Never `git fetch` in the drill.
- Do not edit or commit under `.claude/` in the worktree, do not stage `.claude/settings.json`, and add no co-author line to any commit. Reason: this unit has no framework commit.
- Mismatch with evidence over scope change. Exception: a revised brief from A.
Restated: no .env reads, no deletes, no go-live or domain, no framework edits, no co-author, mismatch over scope change.

## 6. Ordered steps (about 30 minutes of live runs, under 60 turns)
1. Verify four env names present by name with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env -e` printing `present`/`absent` for `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_EMDASH_BACKUP_BUCKET`, `EMDASH_FLEET_FILE`. Stop and report if one is absent.
2. `bun install --frozen-lockfile` in the worktree.
3. Follow the recorded r16 procedure through launch, acceptance and first boot, using `<scratchpad>/live-v0` as the scratch root. Make the project a git repo and make sure `HEAD` is the deployed commit.
4. Add the registry and deploy config fields (criterion 3) in the project and validate them.
5. Read the media rows (criterion 4), write `fixture.json` (criterion 5).
6. Leave everything running. Do not clean up.

## 7. Commands
- the recorded r16 commands, with `r16` replaced by the V0 name and the scratch root replaced
- `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env -e '<siteContext check>'`
- `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` only if you changed nothing and want a sanity check

## 8. Done-when, evidence and report
Every criterion passes with pasted output (no secret values).
Resources created: <Worker, D1, KV, R2 bucket, Builds trigger, repo, with names>
Commands run: <command, exit code, wall seconds>
Fixture paths: <project root, evidence files>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Also return: any real wrangler or Cloudflare output format you saw for `r2 object get` of a missing key, `r2 bucket lock list`, `r2 bucket lifecycle list`, and `d1 time-travel info --json` if you happened to run them (not required).

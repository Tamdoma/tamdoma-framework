# Review B: emdash-fleet-backup

Verdict: **fix**. Initial `check.review`, 2026-10-02.

Base: `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`.
Reviewed head: `8095ca722a3cd824f016f0318b2152727d56c90d`.

Reviewed the complete leaf behavior against `plan.md` including IN1–IN6, `design.md`, `implementation/report.md`, the affected skill/subroutine docs, extension docs, reference index and live L4 contracts. This is a `debate: no` leaf, so positions/rebuttal B are absent as expected. No peer review was read. The pre-existing uncommitted `.claude/settings.json` change is outside the reviewed implementation.

## Fixes

### F1. Concurrent registration loses a successfully registered site

Location: `.claude/skills/admin-emdash-fleet/scripts/run-register.ts:76–79`.

Realistic source: two client launches reach the shipped `emdash-fleet-register` extension phase concurrently. Both use the agency's shared `EMDASH_FLEET_FILE`. Each process reads the same fleet, adds its own site, then replaces the whole file without serialization. The second write discards the first site's entry. Both continue through their initial backup and return success.

Consequence today: one accepted client disappears from the daily fleet. Its initial backup succeeds, but subsequent scheduled backups never visit it. This is lost registration state under a reachable concurrent workflow.

Evidence: actual `runRegister` calls with schema-valid client configs and the same existing fleet, allowing both reads before the writes, returned two successful registrations but persisted only `two`. External Cloudflare/backup responses were faked. The source is the two shipped extension phases sharing one file, not an arbitrary malformed test input. See `review-B-evidence.json` → `register_concurrency` and `.claude/extensions/emdash-cms/extension.yaml:27–30`.

Contract/gap: U8 adds each site to the shared fleet without losing existing sites, and the skill protects every registered fleet site. Existing register tests check sequential append and idempotency only. Repair must serialize the shared read/add/write operation and test two successful concurrent registrations retaining both sites.

### F2. The manifest records a deployment ID as the active Worker version

Location: `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts:158`.

Realistic source: the real Cloudflare deployment response for the V2 fixture Worker `emdash-fleet-v0`. The existing L4 list helper retains deployment `id` and `created_on`, and this leaf puts `id` into `active_worker_version`.

Consequence today: the persisted V2 manifest says the active version is `d689449c-5fda-4617-89c3-6dea050340a9`, while the deployment actually serves version `056412bf-9c7f-42a4-99a6-61d1236cfc01` at 100%. The backup's version field cannot identify the serving Worker version for version inspection or recovery.

Evidence: a read-only live `GET /workers/scripts/emdash-fleet-v0/deployments` returned those distinct IDs. The deployment ID matches the stored V2 manifest. See `review-B-evidence.json` → `live_deployment` and `implementation/evidence/v2/readback.txt`. Cloudflare's [Builds API reference](https://developers.cloudflare.com/workers/ci-cd/builds/api-reference/#redeploy-current-deployment) reads the active version from `deployments[0].versions[0].version_id`.

Contract/gap: the brief's owned surface explicitly requires the manifest to record the active Worker version. The plan's existing deployment helper exposes too little data to meet this part of the contract. `backup-site.test.ts` currently calls a fabricated deployment ID `version-newest` and asserts that wrong mapping. Preserve the serving version identity at the API boundary and test against representative deployment output with different deployment and version IDs. Update `subroutines/phases/backup.md` step 6, which repeats the incorrect mapping.

### F3. The runner's credentials override each client's credentials

Location: `.claude/skills/admin-emdash-fleet/scripts/run-backup.ts:86–88`, with the consumer working directory in `run-schedule-install.ts:61` and env resolution in `scripts/libraries/fleet.ts:39–41`.

Realistic source: the installed service runs Bun from the consumer checkout, so Bun loads that checkout's environment files. It then forwards the entire resulting `process.env` to every child. A registered client's token can be rotated in its own environment file while the consumer's token under the same registry env name remains old. The shipped env template uses fixed per-account names such as `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, so this collision follows the normal integration path.

Consequence today: changing child `cwd` does not give the client credential precedence. Bun keeps inherited values over file values, so the client's valid replacement token is ignored. Backups continue using the obsolete token and fail. The same issue affects backup-bucket values and the heartbeat subprocess.

Evidence: installed `WorkingDirectory` in `implementation/evidence/v5/readback.txt`, the full environment forwarding above, and a local Bun 1.4.2 precedence check returned `inherited_environment_overrides_child_file: true`. The check used conflicting synthetic values in a temporary config file and printed only a boolean. Bun documents [automatic file loading](https://bun.sh/docs/runtime/environment-variables), and its [upstream precedence issue](https://github.com/oven-sh/bun/issues/18922) describes inherited values winning. See `review-B-evidence.json` → `environment_precedence`.

Contract/gap: design Standing design, “Secrets in the consumer repo .env”, and plan F3 require each per-site child to load the client repo's credentials. Existing runner tests inject a fake spawn and inspect only `cwd`, so they cannot catch this failure. Ensure per-site credential resolution is isolated from credentials loaded by the fleet parent and add a real subprocess precedence test. Preserve ordinary execution environment variables needed by the child.

### F4. A missing checkout aborts the fleet before later sites run

Location: `.claude/skills/admin-emdash-fleet/scripts/run-backup.ts:49–50,78,86–87`.

Realistic source: after a site is registered with an absolute `repo_root`, the operator moves or removes that local checkout. The next daily timer reads the unchanged fleet entry and calls `Bun.spawn` with the stale `cwd`.

Consequence today: `Bun.spawn` throws before returning an exit code. The rejection escapes `backupOne` and `runBackup`, so every later site is skipped and no heartbeat is written. One stale local path therefore stops unrelated clients' backups.

Evidence: actual `runBackup` with a first removed checkout and a second existing checkout attempted only the removed site and rejected with `Error`. This exercises real `Bun.spawn`, not an injected success/failure code. See `review-B-evidence.json` → `moved_repo`.

Contract/gap: U6 and the documented backup route require one failing site never to stop the next. Existing tests cover a child that returns a non-zero exit but never a spawn rejection. Handle the per-site spawn failure as a failed site outcome, continue the fleet, and test a moved checkout followed by a runnable site.

### F5. Pre-backup refusal drops the site from heartbeat and failure records

Location: `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts:220–223,231` and `scripts/run-backup.ts:46–47,68–71`.

Realistic source: a previously registered project undergoes the static rollback described in the design. Its valid deployment config now has `runtime: static`. The daily backup correctly refuses it through `siteContext`, but that refusal happens before `backupSite` owns failure recording and before the CLI prints `SiteResult`. Other early context errors follow the same route.

Consequence today: no failed run record or backup alert is written for the refusal. The parent manufactures an empty account identity and filters the site out of every heartbeat. A fresh account heartbeat can therefore contain only the successful peers while omitting the failing registered site.

Evidence: the actual backup-site CLI on a schema-valid static profile exited 1 with `RUNTIME_NOT_EMDASH` and no result line. Actual `runBackup` then produced a heartbeat containing only `good-site`. See `review-B-evidence.json` → `static_rollback`. The current runner test explicitly expects a child with no result line to be omitted, so this behavior is codified rather than covered by the acceptance rule.

Contract/gap: design requires a failed per-site run record and one backup alert on failure, and U6 requires the heartbeat to list both successful and failed sites. Retain the site's known identity through early refusal, report its failed outcome, and cover failure reporting through the actual CLI path. Missing credentials may prevent uploading to that site's bucket, but that does not justify omitting a site whose valid config already names its worker, account and inbox.

## Nit

### N1. Object-existence checks treat every Wrangler halt as absence

Location: `scripts/libraries/backup-store.ts:40–49`. A non-not-found `DeployHalt` during GET returns `false`, allowing a PUT attempt rather than preserving the GET error. Deferred because no observed run demonstrates an incorrect successful overwrite, and the configured R2 lock supplies the write protection for existing `sites/` objects. A representative authorization/transport failure causing a protected-write violation or a wrong successful result would promote this to a Fix. Matching the specific missing-key response would remove the ambiguity. This is already disclosed in the implementation report.

## Verification and documentation

- `bun run test:emdash-fleet`: exit 0, 134 pass, 0 fail, 363 assertions across 9 files. Rerun for the concrete runner/registration/API-identity concerns above.
- `bun run skills:typecheck`: exit 0.
- `bun run hooks:parity`: exit 0, 17 pass.
- `bun run contracts:verify`: exit 0, existing warnings in the unrelated backlink skill.
- Logs: `/var/tmp/akrogon-1000/emdash-fleet-backup-5da071ff4517/review-B-kclb63qz/unit.log`, `/var/tmp/akrogon-1000/emdash-fleet-backup-5da071ff4517/review-B-kclb63qz/typecheck.log`, `/var/tmp/akrogon-1000/emdash-fleet-backup-5da071ff4517/review-B-kclb63qz/parity.log`, `/var/tmp/akrogon-1000/emdash-fleet-backup-5da071ff4517/review-B-kclb63qz/contracts.log`.
- Reviewed recorded live evidence V1–V5. Lock and expiry read-backs, export/media verification, successful drill with cleanup read-backs, and timer/service proof are present. V5's temporary environment drop-in is disclosed. No live mutation was rerun.
- The review made one read-only Cloudflare request to verify F2. Credential files were never opened, printed or changed, and no credential values were printed.
- No `AREA.md` is changed or deleted in the implementation diff, so no changed-area path listing applies. Opened the skill area, reference index, affected extension docs and skill-shape contract. The changed docs describe the new routes. The inaccurate active-version claim is covered by F2. Doc/index edits remain with slot A.
- Temporary reproduction scripts/configs were removed. Persistent reproduction results are in `review-B-evidence.json`.
- One reusable API-identity lesson was recorded under the registered checkout's `learnings/`, left uncommitted for the operator.

All configured review checks are green. The five concrete defects above require repair.

## Lifecycle blocker

The review verdict is `fix`, but `akrogon phase emdash-fleet-backup check.fix --slot B --verdict fix` exited 1 before recording it. Akrogon's `requireClean` rejects the pre-existing uncommitted `.claude/settings.json` operator edit. The implementation plan explicitly excludes this edit from worker staging. It was left unchanged.

Exact operator action: preserve the settings edit by committing it or moving it out of this worktree, so `git status --short` is clean. Then recover with `akrogon phase emdash-fleet-backup check.review` without `--slot` and reissue the review prompt. The existing findings and unchanged reviewed head are sufficient to resume rather than redo the review.

Per check-issue's blocker rule, this pass requests phase `failed` for the clean-worktree blocker, not a repair handoff.

## Resumed review

2026-10-02: the operator restored `check.review` and the worktree is now clean. HEAD remains `8095ca722a3cd824f016f0318b2152727d56c90d`, exactly the reviewed head. Findings F1–F5, Nit N1 and verdict `fix` stand. The previous verification evidence remains applicable, so no review or checks were repeated. The clean-worktree lifecycle blocker is resolved.

## Repair re-check: 2026-10-02

Verdict: **fix**.

Prior reviewed head: `8095ca722a3cd824f016f0318b2152727d56c90d`.
Repair head: `f19bbd933c6fa36273a811d38898c65cfc882851`.

Reviewed only the repair diff and its amended contracts and evidence. The operator's `.claude/settings.json` permission change is identified separately in the report. The operator-authorized manual-Build inference was checked against amended design step 7 and plan IN7. Its recorded committer-date ceiling is an accepted decision, not an additional review criterion. The V2b read-back provides the requested manual-newest Build proof. No peer review was read.

### Earlier findings

| Finding | Result | Verification |
|---|---|---|
| F1 | Resolved | Shared fleet read/add/write is serialized by exclusive lock acquisition. Concurrent-registration, lock release and bounded contention tests pass. |
| F2 | Resolved | The parser retains serving version IDs. The repaired helper was called live: deployment `408a1b4c-7279-4b5a-b6cf-eacd018449bd` serves Worker version `fcdc7d6f-8729-4d68-b81c-9a01814b5e4c`, which matches V2b's manifest. |
| F3 | Resolved | `childEnv` excludes parent credentials for both backup and heartbeat children. A real Bun child given the repaired environment and a conflicting synthetic file value used the client value. |
| F4 | Resolved | A real `bunSpawn` on a missing checkout produces the caught specific error. The runner exits non-zero, continues to the next site and writes that site's heartbeat. |
| F5 | Still open | Only static configs retaining `worker.emdash.alert_inbox` are repaired. The original valid static-profile case without the EmDash block remains dropped. |

### F5 retained: a static rollback still drops the registered site

Current location: `scripts/backup-site.ts:246–251`, with the unchanged empty-identity filtering in `scripts/run-backup.ts`.

Realistic source: a previously registered project's static rollback restores a valid static deployment profile without the EmDash-only block. The project-deploy schema requires that block only for runtime `emdash`. The existing shared fleet still lists the site. This is the same source and consequence recorded in the initial F5, not a new finding or an expanded acceptance criterion.

The repair has the worker name, account and backup bucket through `resolveSite`, but `refuseSite` throws whenever the current config has no inbox. It does not retain the prior backup identity. The CLI exits before returning `SiteResult`, no failure record/alert is written, and the parent omits the site from the account heartbeat.

Evidence: the actual backup-site CLI on a schema-valid static profile with valid synthetic account/token/bucket values exited 1 with `RUNTIME_NOT_EMDASH` and no result line. Actual `runBackup` then wrote a heartbeat containing only `good-site`. See `review-B-recheck-evidence.json` → `runner.static_without_emdash`. No external authorization was mocked or exercised in that refusal, which occurs before any external call. The report explicitly discloses this residue, and its new integration test keeps the EmDash block rather than covering the originally failing profile.

Contract/gap remains the per-site failure reporting rule and U6's complete heartbeat accounting. The prior registered site's run record already records its inbox. The missing block does not make the known worker/account identity disappear, and documenting the omission does not satisfy the earlier finding. Repair and test this original case without inventing an inbox.

### F6 new: the required manifest field makes retained backups unreadable

Introduced by the manual-Build repair, location: `data/backup-manifest.schema.json:5–11`, consumed unchanged at `scripts/run-restore-drill.ts:178–181`.

Realistic source: the existing, real, locked V2 backup `sites/emdash-fleet-v0/20261002T102946Z/manifest.json`. An operator selects it through the documented `restore-drill --run-id 20261002T102946Z` route. Its manifest is schema version `1.0.0` and has no `deployed_commit_source`, because the original writer predates that field.

Consequence today: the repaired schema requires the new field while still declaring version `1.0.0`. The drill rejects this otherwise valid retained backup before downloading SQL or creating resources. The immutable manifest cannot be rewritten to add the field during the lock period. A backup that passed the original end-to-end restore proof is now rejected by the recovery reader.

Evidence: downloaded the actual V2 manifest read-only through the existing backup-store library. The previous reviewed schema accepts it. The current schema rejects it with `data must have required property 'deployed_commit_source'`. See `review-B-recheck-evidence.json` → `old_manifest`, alongside the original successful V4 drill evidence for that run. The reproduction used the real stored object, not a handcrafted missing-field manifest.

Contract/gap: D5's explicit run selection and the design's retained 30-day independent-recovery backups. IN7 authorizes recording inference provenance on new backups, but does not retire retained backups. Every modified manifest test inserts the new field, so none exercises a previously written manifest. Preserve read support for the manifests already in the locked store and test with the recorded older shape. The new writer can continue recording provenance.

### Verification

- Targeted suite: 127 pass, 0 fail, 372 assertions across 8 files. Scope: `backup-site`, `backup-store`, `export-tool`, `fleet`, `fleet-lock`, `register`, `restore-drill`, `schedule-install`.
- `bun run skills:typecheck`: exit 0.
- `bun run hooks:parity`: exit 0, 17 pass.
- `bun run contracts:verify`: exit 0, existing unrelated backlink warnings.
- Logs are listed in `review-B-recheck-evidence.json`.
- Real subprocess checks separately verified F3, F4 and the remaining F5 case. The repair report's complete suite has 161 passing tests. This seat did not rerun `run-backup.test.ts`, whose newly added tests write temporary `.env` files, because the check-issue credential boundary forbids this seat from writing those files. No `.env` file was opened, printed or written by this review.
- Read-only live calls verified the repaired deployment parser and read the old backup manifest. No live mutations or systemd changes were made.
- V3 and V5 evidence predates env isolation, as disclosed by the repair report. This review used a real subprocess to verify credential precedence rather than repeating the live mutations. F5 and F6 already establish the remaining correctness failures.
- No `AREA.md` changed in this repair. The changed backup/register/schedule docs were opened. The documented conditional static-refusal limitation does not resolve F5. The unchanged restore-drill docs still advertise selecting retained runs, which reaches F6.
- N1 remains deferred unchanged. No other earlier implementation area was reopened.
- Temporary reproduction helpers were removed. Reproduction results are saved in `review-B-recheck-evidence.json`.

F1–F4 are resolved. F5 remains open, and F6 is introduced by the repair. The aggregate verdict remains `fix`.

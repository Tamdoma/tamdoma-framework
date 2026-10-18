# Intake: emdash-fleet-snapshot

## Scope
admin-emdash-fleet backups and restore drills succeed on real consumer layouts: search-enabled sites and apps in a repo subfolder.

Grouping approved by operator 2026-10-10 ("1a"), split from `emdash-fleet-hosts` by systems round 5a 2026-10-10.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#196
- GitHub: Tamdoma/tamdoma-framework#197
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."

## Source: Tamdoma/tamdoma-framework#196
# admin-emdash-fleet backup fails for EmDash sites with search enabled (D1 export refuses FTS5 virtual tables)

Source: Tamdoma/tamdoma-framework#196
URL: https://github.com/Tamdoma/tamdoma-framework/issues/196

Unverified intake.

## Observation
The admin-emdash-fleet backup fails for an EmDash site that has search enabled, so register (first backup), restore-drill and the daily backup timers cannot succeed.

- EmDash created an FTS5 virtual table for the searchable collection: `_emdash_fts_blog`, from `"supports": ["drafts", "revisions", "search", "seo"]` on the blog collection in `seed/seed.json`.
- `backup-site.ts` reported only `EMDASH_RESOURCE_CREATE_FAILED`; the wrangler output is not shown.
- Rerunning the same `wrangler d1 export --remote` by hand (wrangler 4.143.1) returned: `D1 Export error: cannot export databases with virtual tables (like FTS5)`.
- The skill's test fixture `test/fixtures/export-raw.sql` contains no FTS table.

## Location
`.claude/skills/admin-emdash-fleet`, route `register` (first backup), workspace `website`, run id `20261007T131704Z`, D1 database `seebeyond-medicine-emdash`. The restore-drill re-export and the scheduled daily backup use the same export.

## Reproduction
1. Deploy an EmDash site with a collection whose `supports` includes `search`.
2. Run `run-setup.ts`, then `run-register.ts --workspace website`.
3. The first backup exits 1 with `EMDASH_RESOURCE_CREATE_FAILED`.

Reproduced every run.

## Expected behavior
Daily backup, register and restore drill succeed for EmDash sites with search enabled, with search working again after a restore.

## Urgency
High for any EmDash site that uses search, a standard EmDash feature. With no backups and no restore drill, go-live readiness is blocked. Workaround: a local patch to the backup export in the consumer repo.

## Source: Tamdoma/tamdoma-framework#197
# admin-emdash-fleet backup and restore drill ignore worker.repo_subdirectory (read root package.json/bun.lock, build at repo root)

Source: Tamdoma/tamdoma-framework#197
URL: https://github.com/Tamdoma/tamdoma-framework/issues/197

Unverified intake.

## Observation
For an EmDash app that lives in a repo subfolder (`deploy.yaml` `worker.repo_subdirectory: website`), the admin-emdash-fleet backup fails at the manifest step with `DEPLOYED_COMMIT_UNVERIFIED: package.json at the deployed commit does not list the dependency`.

- `backup-site.ts` reads `package.json` and `bun.lock` with `git show <deployed_commit>:package.json` / `:bun.lock`, i.e. from the repo root, not from `worker.repo_subdirectory`.
- At the deployed commit, the root `package.json` lists `emdash` but not `@emdash-cms/cloudflare`; `website/package.json` lists both. Had the root listed both, the manifest would have recorded the root `bun.lock` hash and versions instead of the app's.
- `run-restore-drill.ts` likewise runs `bun install --frozen-lockfile`, writes the drill wrangler config, builds and deploys at the worktree root rather than the app folder.

The D1 export and media copy completed (run id `20261007T133205Z`); only the manifest step failed.

## Location
`.claude/skills/admin-emdash-fleet/scripts/backup-site.ts` (manifest: emdash versions and `lockfile_sha256`) and `scripts/run-restore-drill.ts` (install/config/build/deploy cwd); route `register` (first backup) for workspace `website`, Worker `seebeyond-medicine-emdash`.

## Reproduction
1. A client repo whose EmDash app is in a subfolder, with `worker.repo_subdirectory` set to that folder in `deploy.yaml`.
2. Run `run-register.ts --workspace <ws>` (or `run-backup.ts`).
3. The backup fails with `DEPLOYED_COMMIT_UNVERIFIED`, or records the root lockfile/versions if the root `package.json` happens to list both packages.

## Expected behavior
Backup manifests record the app folder's `emdash` / `@emdash-cms/cloudflare` versions and `bun.lock` hash, and the restore drill installs, builds and deploys from the app folder.

## Urgency
High for subfolder layouts: no complete backup and no restore drill, blocking go-live readiness. Workaround: local patch to read files and run the drill under `worker.repo_subdirectory`.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

## Split and proof
2026-10-17, operator: "1a | 2a |" (after one "elid" rewrite). 1a: one issue with one leaf covering #196 and #197, one plan, review and merge, and one drill proving both. A subfolder without its own `bun.lock` halts named, never falls back to the root file. 2a: the leaf proves the backup part with its real code on throwaway D1 databases on tamdoma-primary and re-records, and the search part on the framework's local EmDash test site (`startLocalEmDash`) with search on, loaded from that backup, finding a known entry and an SQL-edited entry's new words. Leaf grant: same key, at most 4 throwaway D1 databases per run named `probe-<date>-fleet-*`, at most 3 runs, each deleted and read back absent, until merge. The first full real-host drill is the operator's seebeyond-medicine run after update, outside the leaf. Foreclosed: 1b two parallel leaves, 2b throwaway full site with GitHub and Workers Builds.

## Handoff review
2026-10-17, operator: "1a | 2a" (after one "elid" rewrite). 1a: the leaf reuses the door's three recorded 4.143.1 answers instead of recording its own, because the capture tool saves no exported file and reads back only R2 absence. Its live run checks the real answers, and a different answer stops the leaf naming the case for the operator to re-capture. The contract and the leaf's D1 grant are approved as written. 2a: no implementation debate. Foreclosed: 1b a prerequisite leaf upgrading the capture tool, 2b debate.

# Implementation report: purchase-account-deploy (slot A, implement)

Base: `5f400c0e5fd073fc3c6d6df19f184eb585939779` (origin/main at pass start; refresh fetched, rebase a no-op).
Head: `155e9a11379874e23fd349ef66f6aa9d77cb751b`.

## Changed files and reasons

- `ef5978c451` (test-first, committed during plan.synthesis): `test/deploy-core.test.ts`, `test/network-deploy.test.ts`, `test/_helpers/network-fixture.ts` — criterion tests shown red on base; `Test-Change` trailers recorded.
- `46275cdce6` (U1, worker sa-1 commit `572ff173e9` cherry-picked):
  - `scripts/deploy-core.ts` — `prepareRun` binds `cf_assigned_hosting_account_id`: `findLedgerSite` (`INVALID_HANDOFF`) → `readDomainPurchaseLog` → pool match by `account_id` else `POOL_ACCOUNT_DRIFT` (absent id) → `resolveAccount` (`MISSING_ENV`) → env-vs-purchase `POOL_ACCOUNT_DRIFT` (both ids) → ledger-vs-purchase `POOL_ACCOUNT_DRIFT` (both ids). `pickHostingAccount` call/import and the `DOMAIN_NOT_READY` purchase-vs-resolved comparison deleted.
  - `subroutines/validation/preflight/index.ts` — `readDomainPurchaseLog` boundary validation: non-object body, bad `domain`, missing `propagation_check`/`all_resolved !== true`, missing/empty `cf_assigned_hosting_account_id` → `DOMAIN_NOT_READY`.
  - `dev-cf-domain-purchase/libraries/purchase-approval.ts` — one comment clause corrected (deploy binds the recorded purchase account, not labels assigned while walking).
- `155e9a1137` (U3, worker sa-2 commit `a27885d91e` cherry-picked): `SKILL.md` (description, Purpose, pick row, checklist), `kit/quickref.md`, `subroutines/prep/pick-hosting-account.md`, `subroutines/prep/pick-pitch-hosting-account.md`, `subroutines/validation/preflight.md`, `subroutines/phases/per-site.md` — docs describe purchase-log binding + `POOL_ACCOUNT_DRIFT`; picker described as pre-purchase allocation.

## Commands run (kept through akrogon run-check)

- `check dc1-network-binding: 1` — base red reproduction (site-2/site-4 `DOMAIN_NOT_READY`, acc-2 vs acc-1).
- `check dc2345-deploy-core-r2: 1` — base red: 9 fails (sticky, drift ids, acc-2 receipt, absent-from-pool, env-mismatch, invalid-log variants).
- `check v1-ledger-membership-order: 1`, `check v4-log-guards: 1`, `check v4b-propagation-guard: 1`, `check v6-label-selection: 1` — violation edits, red shown and discarded.
- Worker checks: `check u1-deploy-core: 0`, `check u1-network-deploy: 0`, `check u1-picker: 0`, `check u3-skills-scan: 0`.
- `check u1-landed-deploy: 0` — 80 pass across deploy-core/network-deploy/picker after the U1 pick.
- `check u3-landed-docs: 0` — skills:scan after the U3 pick.
- `check deploy-suite: 0` — `bun run test:cf-pages-deploy`, 174 pass / 0 fail on `155e9a1137`.
- `akrogon verify` — `verify leaf 155e9a11379874e23fd349ef66f6aa9d77cb751b: green`.

## Done-criteria → proof

- **DC1** (each later site deploys on purchase account; network, per-site, reconcile): `deploy binds each site's purchase-log account across all three lanes` green — site-2 acc-2, site-3 acc-1, site-4 acc-2 pending reconcile all `live` with matched labels; `GET /accounts/acc-2/workers/scripts` observed. Proven in `check u1-landed-deploy` and `check deploy-suite`.
- **DC2** (three drift paths → `POOL_ACCOUNT_DRIFT`, ids named, before Cloudflare calls): `absent from the pool`, `env-resolved differing`, `sticky resume naming both ids` green; zero wrangler invocations / zero api.cloudflare.com calls asserted.
- **DC3** (boundary + ordering): `domain readiness variants` plus per-case `invalid purchase log` tests green (missing/unparseable/null/no-propagation/missing-id/empty-id all `DOMAIN_NOT_READY`, including with credentials unset); `site absent from the ledger` → `INVALID_HANDOFF`; existing `missing env` case stays green.
- **DC4** (no rotation/labels): `sticky strategy still deploys on the purchase-log account` and `renamed pool label` green; fixture logs carry no `cf_assigned_hosting_account_label`.
- **DC5** (picker unchanged; live records matched entry): picker suite green untouched; acc-2 deploy case asserts ledger/log `pool-b` + `acc-2`.
- **DC6** (docs): `check u3-landed-docs: 0`; criterion-8 grep shows only the retained picker token/pre-purchase claims; `skill contract` test green (tokens preserved).

## check.fix round 1 (red merge attempt `4e66a56a-4371-40a6-bdd2-d815445e4c1c`)

Rejected run: `bun run framework:verify` exit 1 on base `5f400c0e5f` / head `155e9a11379874e23fd349ef66f6aa9d77cb751b` (`implementation/check-verify-1793868792122-1185965.log`); retry run also red with three unrelated failures — F1 `satellite-live-replay-cases.test.ts` (`bun install` ffmpeg-static download failed), F2 `capture-failure-mode.test.ts` (same ffmpeg failure), F3 `redeploy-reconcile.test.ts` post-step test timing out at 5015ms.

Refresh: fetch clean, branch already on `origin/main` `5f400c0e5f` — no rebase.

Reproducing commands on the rejected head (narrowest, per file) — all green, no repair needed:

- `check repro-f3-redeploy: 0` — `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts` (24 pass).
- `check repro-f1-replay: 0` — `bun test --isolate ./.claude/hooks/tests/satellite-live-replay-cases.test.ts` (8 pass).
- `check repro-f2-capture: 0` — `bun test --isolate ./.claude/hooks/tests/capture-failure-mode.test.ts` (3 pass).

No repair commits. `akrogon verify` on `155e9a1137` reuses green receipt `79b92834-8865-4b16-926b-7e4b95f9fa4a` (tree `e6e31d68a01367ec8b8c13d941f5f9f4eda6c166`). The original Workers capture test's inconsistent evidence between the two merge logs is noted (passed on retry).

## check.fix round 2 (red merge attempt `c082e737-8923-4554-94b2-1b211580b233`)

Rejected run: `bun run framework:verify` blocked by configured setup `bun install --frozen-lockfile --backend=copyfile` exit 1 on base `5f400c0e5f` / head `155e9a11379874e23fd349ef66f6aa9d77cb751b` (`implementation/check-setup-1793869463560-1616553.log`, `implementation/check-setup-1793869538783-1623226.log`). Cause: `ffmpeg-static` postinstall downloads from `github.com/eugeneware/ffmpeg-static/releases/download/b6.1.1/` returned HTTP 504 (LICENSE, .gz, README on successive runs). External flake, no diff cause.

Repair (environmental, no commits, head unchanged):

1. `check repro-fresh-install: 1` — reproduced: `bun install` in a fresh detached worktree fails 504 on `linux-x64.README`.
2. `curl` shows assets intermittently 504/200 per request; `install.js` exits on error for any non-200 including README (`exitOnError` wrapper calls `process.exit(1)`).
3. `install.js` uses `@derhuerst/http-basic` FileCache at `~/.cache/ffmpeg-static-nodejs`, key `sha512(url)`, served when `cache-control: max-age` has not elapsed — no revalidation. None of the three b6.1.1 URLs were cached.
4. Seeded the three cache entries (`.gz`, README, LICENSE) from the working `node_modules/ffmpeg-static` copies with `max-age=315360000`.
5. `check repro-fresh-install-r2: 0` — fresh-worktree `bun install` green in 785ms, no network; `ffmpeg -version` works.

`akrogon verify` unchanged-head receipt `79b92834-8865-4b16-926b-7e4b95f9fa4a` stays green for tree `e6e31d68a01367ec8b8c13d941f5f9f4eda6c166`. The merge turn's own `bun install` now reads the seeded cache.

## Wall time

deploy-suite ~16s; u1-landed-deploy ~6s; skills:scan ~1s; `akrogon verify` stage run ~minutes (receipt above). No slow/live runs; no grants, no paid launches.

## Known limitations / unverified criteria

None known. `siblingHeldAccounts` undercounting remains an off-route pre-purchase defect per design 3a. Worker sa-2 noted `pick-hosting-account.md` frontmatter keeps `deploy_mode` variants (pinned shape, untouched per do-not rules).

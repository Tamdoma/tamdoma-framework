# Implementation report: pitch-workers-dev

Base: `807730e90727a6c2323243255d8ee2e5d9ad4891`. Head: `87f1237fdf94d59063b0d3baa38c174dc0081b71`. Three commits, one per unit, all worker worktrees removed before final verification.

## Changed files and reasons

- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (+18/-3): plan D1-D4. Added `isWorkersDevHost` (lowercased `.workers.dev` suffix check); `writeWorkersWranglerConfig` takes `isWorkersDev` and forces `workersDev: true` with `customDomains: []` when true; satellite call passes `false`; pitch call passes the classification; `preparePitchRun` halts `INVALID_HANDOFF` in `validation/pitch-preflight` when a workers.dev first label differs from `target_project_name`, before artifact verify, config write, and any wrangler call.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (+104): plan D5. Three offline pitch tests reading the written `wrangler.jsonc`: workers.dev match asserts `workers_dev: true` plus `routes: []`; custom-domain asserts today's config; mismatch asserts `INVALID_HANDOFF` rejection plus no config file written.
- `package.json` (+1): plan D6. `"test:cf-pages-deploy": "bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts"` after `test:cf-workers-deploy`.
- `.claude/skills/dev-cf-pages-deploy/subroutines/connectors/cf-custom-domain.md` (+1 content line): pitch `.workers.dev` targets use `workers_dev:true` with no custom-domain routes.
- `.claude/skills/dev-cf-pages-deploy/subroutines/connectors/wrangler-deploy.md` (+1 content line): satellite and pitch custom-domain targets set `workers_dev:false` with a route; pitch workers.dev sets `workers_dev:true` with no routes.
- `.claude/skills/dev-cf-pages-deploy/subroutines/phases/per-pitch.md` (+1 line): step 4 custom-domain route applies only when the target is not workers.dev.

Docs beyond these three need no change: `SKILL.md` and `pitch-preflight.md` `target_host` wording still covers workers.dev hosts, and no halt-code list changed per D4. No `AREA.md` affected. No reusable lesson found.

## Waves and red/green

- Wave 1 (U1, commit `666509364`): tests landed first. Filtered run showed AC1 red (`Expected: true, Received: false` on `workers_dev`) and AC3 red (promise resolved instead of rejecting `INVALID_HANDOFF`); AC2 passed as the behavior lock; full file 43 pass, 2 fail with all pre-existing tests green.
- Wave 2 (U2 code commit `a4787dca3`, U3 script/docs commit `87f1237fd`, parallel on disjoint files): code turned the file green; script/docs added one line per file.
- Lane changed tests (`hooks:parity`, `contracts:verify`) run green after every cherry-pick.

## Commands run with results

All from the leaf worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/pitch-workers-dev`:

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` → exit 0; 45 pass, 0 fail, 150 expects. Covers criteria 3 and 4.
- `bun run test:cf-pages-deploy` → exit 0; 45 pass, 0 fail. Covers criterion 4.
- `bun run test:migrate-deploy-workers:typecheck` → exit 2; 3 errors, all in untouched `scripts/shutdown-core.ts` (:74, :75, :115), none in `deploy-core.ts`. Reproduced on a clean detached worktree of base `807730e90`: identical 3 errors, exit 2. Pre-existing failure, leaf adds zero new errors. See Known limitations.
- `bun run hooks:parity` → exit 0; 17 pass, 0 fail. Covers criterion 5.
- `bun run contracts:verify` → exit 0; `contracts: ok` (pre-existing `outputs_written` warnings in unrelated `test-audit-backlink-portfolio` docs, identical before and after). Covers criterion 5.
- `bun run hooks:selftest` → exit 0; 1880 pass, 0 fail across 122 files.

Worker evidence logs stayed in removed worker worktrees (reported inline above); no end-to-end artifact beyond the test file applies to this offline leaf.

## Known limitations

- `test:migrate-deploy-workers:typecheck` fails at base and head with the identical 3 `shutdown-core.ts` errors. Fixing that file is outside the plan's owned surfaces, so the leaf leaves it untouched and meets criterion 4's typecheck half as no-new-errors in touched files.
- Plan limitation preserved: the first-label check does not verify the account subdomain segment, so a host on another account's subdomain with a matching first label passes preflight and fails at Cloudflare with `WRANGLER_DEPLOY_FAILED`.

## Unverified criteria

- None. Criteria 1-3 verified by the 45-test file (12 pre-existing pitch/satellite tests plus 3 new ones, all green); criterion 4 verified except the pre-existing typecheck failure documented above; criterion 5 verified by parity, contracts, and selftest.

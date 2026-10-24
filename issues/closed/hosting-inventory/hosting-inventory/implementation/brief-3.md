# Brief 3 — worker teardown release (U6)

## 1. Goal

Wire `hosting_network_key` through the Worker-delete teardown path: `buildCfWorkerDeleteHandoff` copies it plus the resolved `cf_account_id` into the delete handoff, and `run-delete-worker.ts` releases the ledger row after a confirmed delete. Plan decisions D10, D13.

## 2. Acceptance criteria

- `Ledger` interface in `teardown-core.ts` gains `hosting_network_key?: string`.
- `CfWorkerDeleteHandoff.inputs` gains `hosting_network_key?: string` and `cf_account_id: string` (the account id literal, needed for the release ref).
- `workerDeployCredentialsForSite` returns `cf_account_id` too — it already reads `deploy_log.cf_account_id_env`/`cf_api_token_env`; `deploy_log.json` also stores `cf_account_id` (see dev-cf-pages-deploy deploy-core.ts ~:305). Read it; missing → same `CONNECTOR_FAILED` halt style.
- `run-delete-worker.ts` after a successful delete outcome (`deleted` or `already_absent`):
  1. writes the delete log JSON first (existing code, unchanged content),
  2. iff `handoff.inputs.hosting_network_key` is present, calls `release(hosting_network_key, site_id, `worker-delete:${cf_account_id}/${worker_name}`)` through the real `hosting-ledger` client (`createHostingLedger` lazily — import from `../../_shared/libraries/hosting-ledger/index`). Absent key → no release, exit as before.
- A rerun after a lost response replays delete (already_absent → success), rewrites the log, and the same-ref release returns `'noop'` — this is the existing `release` contract, not new code here.
- `fixtures/peer-skill-mocks/cf-workers-delete-mock.ts` handoff type gains the two optional/pass-through fields so the fixture contract matches (`cf_account_id` required in the handoff type).

## 3. Read-first list

- `.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts` (whole file — small)
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` (`CfWorkerDeleteHandoff` :221-236, `workerDeployCredentialsForSite` :652-660, `buildCfWorkerDeleteHandoff` :662-675, `deleteCfWorker` :795-802)
- `.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts` + `test/delete-worker-preload.ts` (committed tests — the contract; do not edit)
- `.claude/skills/_shared/libraries/hosting-ledger/index.ts` (the landed U4 library — `createHostingLedger`, `release`)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` ~:300-310 (what deploy_log stores: `cf_account_id`)
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- EDIT `teardown-core.ts`: `Ledger` + `CfWorkerDeleteHandoff` types; `workerDeployCredentialsForSite` returns `{ cfAccountId, cfAccountIdEnv, cfApiTokenEnv }`; `buildCfWorkerDeleteHandoff` adds `hosting_network_key` (from `context.ledger`, optional) and `cf_account_id` to `inputs`.
- EDIT `run-delete-worker.ts`: extend the handoff type; after the log write, when `hosting_network_key` is present call the ledger `release` with `retries: 0` semantics per its contract. `cf_account_id` comes from `handoff.inputs.cf_account_id`.
- EDIT `fixtures/peer-skill-mocks/cf-workers-delete-mock.ts`: handoff interface gains `hosting_network_key?: string` and `cf_account_id: string`; the mock does not need to call release (fixture mode only exercises the contract shape — the real release is tested by the spawned-worker tests).
- You own exactly these paths.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or the preload — a wrong/red planned test is a mismatch, return it.
- Do NOT release on Pages archival (`archiveCfPagesProject` untouched) or on a failed delete.
- Do NOT delete ledger rows — release only marks `released_at`/`release_ref`.
- Do NOT write `.env` or read/print env values (the client consumes `TAMDOMA_LEDGER_*` internally).
- Do NOT change `workerDeployCredentialsForSite`'s halt style or `runEntryPoint`.
- Return a mismatch with evidence rather than change scope/interface; the exception is a revised brief from A.

## 6. Ordered steps

~3 files, under 12 turns.

1. Extend `Ledger` + `CfWorkerDeleteHandoff` + `workerDeployCredentialsForSite` + `buildCfWorkerDeleteHandoff`.
2. Extend `run-delete-worker.ts` handoff type and add the post-log release call.
3. Update the peer mock handoff type.
4. Run `bun test ./.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts` — green required. The `buildCfWorkerDeleteHandoff` unit case may need its fake-context fields aligned; if the committed test's context is wrong that is a mismatch, not something you fix.
5. Run `bun run test:migrate-deploy-workers:typecheck` partially is not needed; run `akrogon run-check --name u6-tsc -- bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts` so the file typechecks (it imports hosting-ledger + cf-workers-deploy).

## 7. Commands

Targeted: `akrogon run-check --name u6-worker -- bun test ./.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts` and `akrogon run-check --name u6-tsc -- bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --resolveJsonModule --types bun .claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts`. No other suites.

## 8. Done-when, evidence and report

`delete-worker-hosting.test.ts` green (spawned-worker cases prove delete→log→release, already_absent rerun, committed-release-5xx, crash-before-log, failed delete, missing field). Commit on HEAD with `git add -A && git commit -m "feat(decommission): release hosting ledger row after confirmed worker delete"`. Report the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

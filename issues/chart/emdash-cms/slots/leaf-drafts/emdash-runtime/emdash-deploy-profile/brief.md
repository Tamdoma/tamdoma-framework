# Brief: emdash-deploy-profile

## What
`dev-cf-workers-deploy` gains `worker.runtime: static|emdash` in the project deploy config. `static` (or the field absent) behaves exactly as today. `emdash` changes three existing actions and adds no new public action:
- `prep` checks the EmDash Worker entry file, records the EmDash block in `deploy.yaml`, and writes an EmDash `wrangler.jsonc` in place of the static assets config.
- `bring_up` (the extension's rerun on the existing workers.dev Worker) runs the EmDash preflight. It creates D1, the R2 media bucket and the SESSION KV namespace, pins their IDs, and sets Worker secrets from env. It then builds and deploys from the project, sets the Builds variable `BUN_VERSION`, turns branch previews off, and proves the first Build and a slow first response.
- `go_live` switches `EMDASH_SITE_URL` to the canonical domain and records the deployed value in evidence.

The deploy account registry gains an optional `emdash` block that names the per-account EmDash env variables. A new `data/emdash-env.template` holds the commented template of those names for the operator to append to the root env example file, which agents may not edit in this repo.

This leaf accepts these promises to other leaves:
- It exports these for L11 `emdash-fleet-backup`, L12 `emdash-health-run` and L13 `emdash-upgrade-route`: `renderEmdashWranglerConfig`, `assertEmdashDeployedConfig`, `resolveEmdashAccount`, `createProjectWranglerRunner` (with `secretPut` and `exportToFile`), and `CfRestClient.setTriggerBuildVariables`.
- It adds `worker.emdash.alert_inbox` to the deploy config for L11 and L12.
- It enables Workers observability on the EmDash Worker for L12.
- For L8 `emdash-launch`: `runBringUp` in `deploy-core.ts` takes an optional in-memory dependency `accessHeaders: Record<string, string>`. L8's launch script calls it in the process that opened L5's gate. Every liveness request sends those headers, and neither the handoff file nor evidence nor logs ever hold them. `go_live` performs the `EMDASH_SITE_URL` switch after L8 has added the domain callback to the OAuth app.
- For L8 and L10: the rendered config always declares `send_email: [{name: "EMAIL"}]`, so invites can send through the auto-selected `cloudflareEmail` provider.

## Why
EmDash runs as a Worker with D1, R2, KV, Images and Email bindings, a cron and targeted placement. The static assets profile deploys none of these. The probes found six traps: the Astro adapter's SESSION KV has no ID, setup refuses with no site URL, the Builds image defaults to a Bun that cannot read the lockfile, `wrangler d1 export` prints a presigned URL, wrangler prompts fall back silently in non-interactive runs, and a missing `send_email` binding makes every invite fail with 500. This leaf fixes all six in one place, so later leaves never meet them again.

## Done-criteria
1. `bun run test:cf-workers-deploy` passes. It includes new cases that show:
   - a config with no `runtime` and one with `runtime: static` render byte-identical `wrangler.jsonc` and `deploy.yaml` compared with the current code
   - the schema rejects `runtime: emdash` without the `worker.emdash` block
   - `renderEmdashWranglerConfig` emits `DB`, `MEDIA`, `SESSION` with the pinned ID, `IMAGES`, `send_email` `EMAIL`, the `* * * * *` cron, targeted placement, `nodejs_compat`, `observability.enabled`, and `vars.EMDASH_SITE_URL`
   - `renderEmdashWranglerConfig` with crons `[]` still emits `send_email` `EMAIL`
   - render halts with `INVALID_CONFIG` when a resource ID is missing
2. The entry-file proof has negative tests. Prep with `runtime: emdash` halts on each of these: a missing `src/worker.ts`, a generated `.wrangler/deploy/config.json` whose `configPath` does not resolve to `dist/server/wrangler.json`, and a generated config whose `main` does not come from `src/worker.ts`. The same fixture with the file present passes and writes `emdash_entry_proof` into prep evidence.
3. A preflight unit test covers each halt with its own code:
   - a Workers Paid check failure and an Images Paid check failure, each against the captured `GET /accounts/{id}/subscriptions` response with that plan removed
   - a 403 on `GET /accounts/{id}/subscriptions`, halting `EMDASH_TOKEN_PERMISSION_MISSING` and naming Billing Read
   - an empty `<LABEL>_EMAIL_SENDER_DOMAIN`
   - a sender domain missing or disabled in `GET /zones/{zone}/email/sending/subdomains`
   - an empty registry-named secret env
   - a missing token permission, one case each for KV, D1, R2, Access apps, Access service tokens and Email Sending
   - a project-local wrangler whose version is not the pinned `4.143.1`
4. A runner unit test proves three things:
   - `secretPut` sends the value on stdin and records neither the value nor the env name's value in `invocations`
   - `exportToFile` records a fixed placeholder in place of wrangler's stdout and stderr, so no presigned URL is kept
   - the project runner spawns `<project_root>/node_modules/.bin/wrangler` with `cwd` set to the project root
5. Live run: `bun .claude/skills/dev-cf-workers-deploy/scripts/run-bring-up.ts <handoff>` on a throwaway EmDash kit project on the `TAMDOMA` account. Its evidence shows each of these:
   - preflight passed, including the paid-plan check and the sender check on `sendemail.tamdoma.ai`, and `wrangler --version` 4.143.1
   - the D1, R2 and KV IDs, read back with `GET /d1/database`, `GET /r2/buckets` and `GET /storage/kv/namespaces`
   - the Worker secret names from `wrangler secret list`
   - `send_email` binding `EMAIL` present in `GET /workers/scripts/{name}/settings`
   - the `BUN_VERSION` value set on the production trigger
   - no preview trigger left on the Worker
   - a successful first Build
   - `GET /` returns 200 within the slow-first-response budget
   - `GET /_emdash/admin/setup` on workers.dev reaches the setup wizard with no "Set siteUrl" refusal
6. Live run: `run-go-live.ts` on the same project with a test domain on the `tamdoma.ai` zone. Its evidence records the deployed `EMDASH_SITE_URL` as the domain, read back from the Worker settings. The workers.dev address returns 404, or 200 when `workers_dev_post_go_live: keep_enabled`, as configured.
7. Cleanup of the live runs deletes the throwaway Worker, D1, KV, R2 bucket and GitHub repo, and proves each deletion by a list read-back.
8. `bun run hooks:typecheck` passes.

## Credentials
- `<LABEL>_CF_ACCOUNT_ID`: the Cloudflare account ID. The operator copies it from the Cloudflare dashboard account home.
- `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: a user API token. The operator creates it under My Profile > API Tokens. It needs these permissions:
  - Workers Scripts Edit, D1 Edit, R2 Edit, Workers KV Storage Edit
  - Access: Apps and Policies Edit, Access: Service Tokens Edit
  - Email Sending Edit, and Zone Read on the sender domain's zone (for `GET /zones?name=` and the sending subdomains list)
  - Billing Read, for the paid-plan check. The Tamdoma token does not have it yet (deploy-runtime S5 got 403), so the operator adds it before this leaf opens.
  - The existing Builds permissions stay.
- `<LABEL>_EMAIL_SENDER_DOMAIN`: the agency's onboarded sender domain, for example `sendemail.mdconsultingny.com`. The operator onboards it once per agency in Cloudflare Email Sending.
- `EMDASH_OAUTH_GITHUB_CLIENT_ID` and `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`: the per-site GitHub OAuth app, in the client repo `.env`. The operator creates the app at the launch checkpoint that L8 `emdash-launch` owns, before L8 reruns bring_up. This leaf reads the env names from the registry and halts when either value is empty.
- The existing `<LABEL>_GITHUB_REPO_TOKEN` (registry `github_token_env`) keeps its current use for the config push. Criterion 7's repo delete needs Administration write on that repo (fine-grained) or `delete_repo` (classic).
- The live runs in criteria 5 to 7 use the `TAMDOMA` label. Workers Paid, Images Paid, the sender domain and Billing Read on the token are human-only prerequisites. The operator records them as done before this leaf opens.

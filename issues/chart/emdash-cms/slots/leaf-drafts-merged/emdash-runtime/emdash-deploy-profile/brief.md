# Brief: emdash-deploy-profile

## What
`dev-cf-workers-deploy` gains `worker.runtime: static|emdash` in the project deploy config. `static` (or the field absent) behaves exactly as today. `emdash` changes three existing actions and adds no new public action:
- `prep` checks that `src/worker.ts` exists and records the EmDash block in `deploy.yaml`. It skips `assertSitemapFinalizerPair` and the `_headers` write, because the kit drops `@astrojs/sitemap` and its middleware sets the headers. It renders no `wrangler.jsonc` and runs no build, because the resource IDs do not exist yet. (A,B,C)
- `bring_up` (the extension's rerun on the existing workers.dev Worker) runs the EmDash preflight checks that need no build. It then allocates D1, the R2 media bucket and the SESSION KV namespace, and pins their IDs and the Worker tag. Only after that does it render `wrangler.jsonc`, build, prove the entry file, check the compressed size and deploy. It sets Worker secrets from env, sets the Builds variable `BUN_VERSION`, turns branch previews off, and proves the first Build and a slow first response. (A,B)
- `go_live` switches `EMDASH_SITE_URL` to the canonical domain and records the deployed value in evidence.

The deploy account registry gains an optional `emdash` block that names the per-account EmDash env variables. A new `data/emdash-env.template` holds the commented template of those names for the operator to append to the root env example file, which agents may not edit in this repo.

This leaf accepts these promises to other leaves:
- It exports these for L11 `emdash-fleet-backup`, L12 `emdash-health-run` and L13 `emdash-upgrade-route`: `renderEmdashWranglerConfig`, `renderEmdashDrillConfig`, `EMDASH_REQUIRED_BINDINGS`, `EMDASH_DRILL_BINDINGS`, `assertEmdashDeployedConfig(projectRoot, requiredBindings)`, `resolveEmdashAccount`, `createWranglerRunner(account, dryRun, projectRoot)` (with `secretPut` and `exportToFile(args, outputPath)`), and `CfRestClient.setTriggerBuildVariables`. (A,B,C)
- `resolveEmdashAccount` returns only what this leaf uses: the sender domain and `worker_secret_envs`. The registry `emdash` block still names `admin_email_env`, `footer_label_env` and `backup_bucket_env`. Each consumer reads its own value with `readSecret` and halts on an empty value. (A,B,C)
- It adds `worker.emdash.alert_inbox` to the deploy config for L11 and L12.
- It records `worker.emdash.resources.worker_tag` at bring-up, for L12's Builds check. (A,C)
- It enables Workers observability on the EmDash Worker for L12.
- For L8 `emdash-launch`: the literal signature is `runBringUp(handoffPath, {accessHeaders})`, with `accessHeaders: Record<string, string>` optional and in memory only. L8's launch script calls it in the process that opened L5's gate. Every liveness request sends those headers, and neither the handoff file nor evidence nor logs ever hold them. `go_live` performs the `EMDASH_SITE_URL` switch after L8 has added the domain callback to the OAuth app. (A,C)
- For L8: `runEmdashPreflight(client, account, projectRoot)` is exported by that name from `emdash-profile.ts`. (A)
- For L8 and L10: the production config from `renderEmdashWranglerConfig` always declares `send_email: [{name: "EMAIL"}]`, so invites can send through the auto-selected `cloudflareEmail` provider. The separate pure `renderEmdashDrillConfig` is for L11's restore drill. It shares the binding constants, has no `send_email`, crons `[]` and `workers_dev: true`. (A,B,C)
- For L6 and L7: prep skips the finalizer pair and `_headers`, as stated above. `data/wrangler-emdash-version.txt` is the only wrangler pin source, and L6's `EMDASH_BASELINE.wrangler` must equal it. L7 owns the `loadAnalyticsHeaders` export in `deploy-core.ts` as file overlap. This leaf does not claim it. (A,C)

## Why
EmDash runs as a Worker with D1, R2, KV, Images and Email bindings, a cron and targeted placement. The static assets profile deploys none of these. The probes found six traps: the Astro adapter's SESSION KV has no ID, setup refuses with no site URL, the Builds image defaults to a Bun that cannot read the lockfile, `wrangler d1 export` prints a presigned URL, wrangler prompts fall back silently in non-interactive runs, and a missing `send_email` binding makes every invite fail with 500. This leaf fixes all six in one place, so later leaves never meet them again.

## Done-criteria
1. `bun run test:cf-workers-deploy` passes. The script now runs every file in `dev-cf-workers-deploy/test/`, not only `deploy-core.test.ts`. (A,C) It includes new cases that show:
   - a config with no `runtime` and one with `runtime: static` render byte-identical `wrangler.jsonc` and `deploy.yaml` compared with the current code
   - the schema rejects `runtime: emdash` without the `worker.emdash` block
   - `renderEmdashWranglerConfig` emits `DB`, `MEDIA`, `SESSION` with the pinned ID, `IMAGES`, `send_email` `EMAIL`, the `* * * * *` cron, targeted placement, `nodejs_compat`, `observability.enabled`, and `vars.EMDASH_SITE_URL`
   - `renderEmdashDrillConfig` emits every `EMDASH_DRILL_BINDINGS` entry, no `send_email`, crons `[]` and `workers_dev: true`. `assertEmdashDeployedConfig` passes its build output with `EMDASH_DRILL_BINDINGS` and halts on it with `EMDASH_REQUIRED_BINDINGS`. (A,B,C)
   - both renderers halt with `INVALID_CONFIG` when a resource ID is missing
2. The entry-file proof has negative tests. Prep with `runtime: emdash` halts on a missing `src/worker.ts`. `assertEmdashDeployedConfig` halts on a generated `.wrangler/deploy/config.json` whose `configPath` does not resolve to `dist/server/wrangler.json`, and on a generated config whose `main` does not come from `src/worker.ts`. The same fixture with the file present passes and writes `emdash_entry_proof` into bring-up evidence. Prep with `runtime: emdash` on a fixture with no sitemap finalizer and no `_headers` passes and writes no `_headers`. (A,B,C)
3. A preflight unit test covers each halt with its own code:
   - a Workers Paid check failure and an Images Paid check failure, each against the captured `GET /accounts/{id}/subscriptions` response with that plan removed
   - a 403 on `GET /accounts/{id}/subscriptions`, halting `EMDASH_TOKEN_PERMISSION_MISSING` and naming Billing Read
   - an empty `<LABEL>_EMAIL_SENDER_DOMAIN`
   - a sender domain missing or disabled in `GET /zones/{zone}/email/sending/subdomains`
   - an empty registry-named secret env
   - a missing token permission, one case each for KV, D1, R2, Access apps, Access service tokens and Email Sending
   - a project-local wrangler whose version is not the pinned `4.143.1`
4. A runner unit test proves four things: (A,B)
   - `secretPut` sends the value on stdin and records neither the value nor the env name's value in `invocations`
   - `exportToFile` records a fixed placeholder in place of wrangler's stdout and stderr, so no presigned URL is kept
   - `createWranglerRunner(account, dryRun, projectRoot)` spawns `<project_root>/node_modules/.bin/wrangler` with `cwd` set to the project root, for static and EmDash projects alike, and both `deploy-core.ts` call sites pass the project root (A,B)
   - a project with no `node_modules/.bin/wrangler` halts `WRANGLER_NOT_INSTALLED` before any spawn (A,B)
   - the static kit's `pattern-package.json` `devDependencies.wrangler` equals `data/wrangler-emdash-version.txt` (A,B)
5. Live run: `bun .claude/skills/dev-cf-workers-deploy/scripts/run-bring-up.ts <handoff>` on a throwaway EmDash kit project on the `TAMDOMA` account. Its evidence shows each of these:
   - preflight passed, including the paid-plan check and the sender check on `sendemail.tamdoma.ai`, and `wrangler --version` 4.143.1
   - the D1, R2 and KV IDs, read back with `GET /d1/database`, `GET /r2/buckets` and `GET /storage/kv/namespaces`, and the Worker tag from `GET /workers/scripts`, all persisted in `worker.emdash.resources` before the first render (A,B,C)
   - the Worker secret names from `wrangler secret list`
   - `send_email` binding `EMAIL` present in `GET /workers/scripts/{name}/settings`
   - the `SITE` and `BUN_VERSION` values on the production trigger, read back with `GET /builds/triggers/{uuid}/environment_variables` after one combined PATCH (A,B)
   - no preview trigger left on the Worker
   - a successful first Build
   - `GET /` returns 200 within the slow-first-response budget
   - `GET /_emdash/admin/setup` on workers.dev reaches the setup wizard with no "Set siteUrl" refusal
6. Live run: `run-go-live.ts` on the same project with a test domain on the `tamdoma.ai` zone. Its evidence records the deployed `EMDASH_SITE_URL` as the domain, read back from the Worker settings. The workers.dev address returns 404, or 200 when `workers_dev_post_go_live: keep_enabled`, as configured.
7. Cleanup of the live runs deletes the throwaway Worker, D1, KV, R2 bucket and GitHub repo, and proves each deletion by a list read-back.
8. `bun run skills:typecheck` passes with `dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` and `dev-cf-workers-deploy/test/emdash-profile.test.ts` added to its file list. `hooks:typecheck` does not cover skills. (A,C)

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
- This leaf reads no admin email, footer label or backup bucket value. `data/emdash-env.template` still templates `<LABEL>_EMDASH_ADMIN_EMAIL`, `<LABEL>_EMDASH_FOOTER_LABEL` and `<LABEL>_EMDASH_BACKUP_BUCKET` for their consumers: L8 and L13 for the admin email, L6 and L8 for the footer label, L11 to L13 for the backup bucket. (A,B,C)
- The live runs in criteria 5 to 7 use the `TAMDOMA` label. Workers Paid, Images Paid, the sender domain and Billing Read on the token are human-only prerequisites. The operator records them as done before this leaf opens.

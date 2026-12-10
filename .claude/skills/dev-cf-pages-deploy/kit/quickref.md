skill: dev-cf-pages-deploy

# Cloudflare Workers Deploy Quickref

Use this skill after build, anonymization, audit, approval, and domain purchase have completed for satellite mode, or after pitch assembly for pitch mode. Every handoff passes `deploy_mode`; there is no default.

Satellite handoffs pass `deploy_mode: satellite`, `site_id`, `site_root`, `network_config_path`, `ledger_path`, and `outputs.log_path`.

Satellite-network (v2) handoffs pass `deploy_mode: satellite-network`, `network_config_path`, `ledger_path`, `network_root`, and `outputs.log_path` on the `per-network` route; `scripts/run-network.ts` reconciles pending attempts, deploys affected ready sites in config order, and renders the final STATUS.

Pitch handoffs pass `deploy_mode: pitch`, `pitch_id`, `pitch_root`, `pitch_deploy_mode`, `target_project_name`, `hosting_account_label`, `cf_account_id_env`, `cf_api_token_env`, `target_host`, `target_path` when `pitch_deploy_mode: subfolder`, optional `pitch_ledger_path`, optional `cf_workers_compatibility_date`, and `outputs.log_path`.

Required config lives under `infrastructure.*`: `cf_hosting_pool[]`, retry/backoff fields, worker name template, Workers compatibility date, liveness timeout, `liveness_check_attempts`, `liveness_settle_timeout_sec`, `url_smoke_concurrency`, per-account concurrency, and project quota hard limit. Satellite deploy prep binds the hosting-pool entry whose `account_id` equals the purchase log's `cf_assigned_hosting_account_id`. Rotation and sticky-label rules belong to pre-purchase allocation.

Cloudflare auth is token-based. Each hosting pool entry names an account id env var and an API token env var. Do not rely on `wrangler login`; production code passes an explicit env object containing only `PATH`, `CLOUDFLARE_API_TOKEN`, and `CLOUDFLARE_ACCOUNT_ID`.

Satellite success path:

```text
domain_ready -> deploying -> live
```

Satellite configs emit `assets.html_handling: "drop-trailing-slash"` (pitch keeps the default). Every satellite success path — deploy, redeploy, reconcile finish, liveness follow-up, and shutdown — verifies liveness then runs the URL smoke: every emitted page URL (canonical, og:url, sitemap locs, internal links, form actions) must answer 200 with redirects off and each indexable page must be self-canonical, else `URL_SMOKE_FAILED`/`URL_SMOKE_EMPTY`. The receipt's `url_smoke` field is the evidence; a saved receipt without it is never reused as passing. Every satellite success path also records `edge_check` (shutdown drops it, never running the check), and reply lines name failing edges.

`handed_off` is downstream operator intent. `--skip-liveness-check` halts with `LIVENESS_SKIPPED`, preserves `09-deploy/`, and leaves the site in `deploying` so the next non-skip invocation can finish liveness and post-deploy.

Dry run writes a fully shaped deploy log with `dry_run: true`, skips Wrangler/API mutations, and does not advance the ledger.

Pitch mode runs `scripts/run-per-pitch.ts`, deploys `pitch_root` to a Worker named by `target_project_name`, routes `target_host` through the generated Workers config, verifies liveness at `/` for subdomain mode or `target_path` for subfolder mode, and writes `pitch_root/deploy/pitch-deploy-log.json` plus the terminal `outputs.log_path`. It does not mutate satellite ledgers.

Shutdown handoffs pass `mode` (`link-removal-only` or `restore-link`), `site_id`, `site_root`, `deploy_log_path`, optional `dry_run`, `routes` (normalized slug, `route_path`, `dist_file`, `live_url`, `client_links`), and `restore_source_dist` for restore only, plus `outputs.log_path`. `scripts/run-per-site.ts` dispatches any handoff with `inputs.mode` to `scripts/shutdown-core.ts`; there is no agent route. The site report at `outputs.log_path` carries `site_id`, `link_removed`, `link_removed_at`, and `deploy_log_path`. The receipt gains optional `link_removed` and `link_removed_at` and keeps its hosting and account fields. A handoff carrying both `mode` and `deploy_mode` halts `INVALID_HANDOFF`.

Evidence:

- `09-deploy/deploy_log.json`
- `09-deploy/deploy_error.json`
- `09-network/deploy-index.json`
- `indexable-urls.csv` (network root, beside `STATUS.html`, on a `DONE` per-network run)
- shutdown: rewritten `09-deploy/deploy_log.json` (same file, `link_removed` fields) plus the site report at `outputs.log_path`
- ledger site fields: `hosting_platform`, `cf_hosting_label`, `cf_account_id`, env var names, `cf_worker_name`, `_deployed_dist_tree_hash`, `live_url`, `deploy_log`

Halt codes:

- `INVALID_HANDOFF`
- `INVALID_CONFIG`
- `INVALID_DEPLOY_LOG`
- `EMPTY_HOSTING_POOL`
- `INVALID_HOSTING_LABEL`
- `STICKY_REQUIRES_LABEL`
- `MISSING_ENV`
- `WRANGLER_VERSION_MISMATCH`
- `WRANGLER_NOT_INSTALLED`
- `CF_ACCOUNT_FINGERPRINT_MISMATCH`
- `POOL_ACCOUNT_DRIFT`
- `STALE_BUILD_DETECTED`
- `MISSING_RECORDED_HASH`
- `DOMAIN_NOT_READY`
- `LEDGER_STATE_CONTRACT_VIOLATION`
- `LEDGER_ILLEGAL_TRANSITION`
- `WRANGLER_PROJECT_FAILED`
- `PROJECT_CREATE_FAILED`
- `WRANGLER_DEPLOY_FAILED`
- `CF_API_RATE_LIMIT_EXCEEDED`
- `CF_ACCOUNT_PROJECT_LIMIT_PROJECTED`
- `CF_ACCOUNT_QUOTA_EXHAUSTED`
- `CF_CUSTOM_DOMAIN_FAILED`
- `DEPLOYMENT_PROMOTION_FAILED`
- `LIVENESS_HTTP_ERROR`
- `LIVENESS_CHECK_FAILED`
- `LIVENESS_SETTLE_TIMEOUT`
- `LIVENESS_SKIPPED`
- `DEPLOY_INDEX_CORRUPTED`
- `DEPLOY_RECONCILE_UNRELATED_VERSION`
- `DEPLOY_RECONCILE_UNRESOLVED`
- `DEPLOY_PENDING_RECONCILIATION`
- `SNAPSHOT_SOURCE_CHANGED`
- `NETWORK_INCOMPLETE`
- `SHUTDOWN_UNKNOWN_MODE`
- `SHUTDOWN_BASELINE_MISMATCH`



---
name: preflight
parent_skill: dev-cf-pages-deploy
inputs:
  required:
  - key: deploy_mode
    type: enum
    values:
    - satellite
    - pitch
    description: Deployment lane to execute. Required; no default.
  optional:
  - key: target_path
    type: path
    description: Required when pitch_deploy_mode is subfolder; absolute URL path such as /audit/.
  - key: pitch_ledger_path
    type: path
    description: Optional pitch deployment ledger path.
  - key: cf_workers_compatibility_date
    type: string
    description: Optional Workers compatibility date override for pitch mode.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network root used for 09-network/deploy-index.json.
  - key: dry_run
    type: boolean
    description: Emit shaped deploy evidence without external mutations or ledger advancement.
  - key: skip_liveness_check
    type: boolean
    description: Stop after domain attachment with LIVENESS_SKIPPED for later follow-up.
  variants:
  - when:
      deploy_mode: satellite
    required:
    - key: site_id
      type: string
      description: Per-site ledger id, for example site-1.
    - key: site_root
      type: path
      path_class: workspace-artifact-root
      description: Root for seo/satellite-network/<network_id>/<site_id>.
    - key: network_config_path
      type: path
      description: Satellite network configuration JSON.
    - key: ledger_path
      type: path
      description: Network ledger JSON.
  - when:
      deploy_mode: pitch
    required:
    - key: pitch_id
      type: string
      description: Stable pitch id.
    - key: pitch_root
      type: path
      path_class: workspace-artifact-root
      description: Root folder containing the assembled pitch artifact.
    - key: pitch_deploy_mode
      type: enum
      values:
      - subfolder
      - subdomain
      description: Pitch hosting shape selected during setup.
    - key: target_project_name
      type: string
      description: Cloudflare Worker name for the pitch deploy.
    - key: hosting_account_label
      type: string
      description: Operator-facing hosting account label selected for the pitch deploy.
    - key: cf_account_id_env
      type: string
      description: Environment variable containing the Cloudflare account id.
    - key: cf_api_token_env
      type: string
      description: Environment variable containing the Cloudflare API token.
    - key: target_host
      type: string
      description: Domain or subdomain host that will serve the pitch.
---

# Preflight

Validate before mutation: required env vars, pinned Wrangler version, the account-scoped Workers scripts list access read (`GET /accounts/<account_id>/workers/scripts`; an empty list passes, a denied or malformed envelope halts), project-count forecast on the same read, current ledger state, build hash freshness against the ledger `phase_log` baseline, and Leaf 12 `08-domain/purchase_log.json` readiness, where the log's `cf_assigned_hosting_account_id` selects the pool entry and identity conflicts halt `POOL_ACCOUNT_DRIFT` (missing/invalid log or incomplete propagation stays `DOMAIN_NOT_READY`).

Build freshness branches on the ledger's build contract: a frozen (0.3.0) ledger compares the build report's dist hash to the completed build-phase output hash recorded in `phase_log`; renderer (0.4.0) requires `07-build/build-record.json` and compares dist to the completed `site-render` receipt plus every recorded input hash, refusing changed inputs (including a moved ledger domain) by name.

The shutdown branch resolves the account from the deploy receipt (`cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, `cf_api_token_env`) instead of network config, refuses a receipt `cf_account_id` differing from the resolved account, then checks the pinned Wrangler version and the same account-scoped scripts list access read. `dry_run` skips the Wrangler and API calls; the receipt comparison runs regardless. It runs no quota, ledger, or build-freshness checks because shutdown reuses an existing project; the scripts list response is consumed only for access.

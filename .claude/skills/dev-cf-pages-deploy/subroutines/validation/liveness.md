---
name: liveness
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

# Liveness

Settle the custom domain through public DNS over HTTPS (Cloudflare `cloudflare-dns.com/dns-query` and Google `dns.google/resolve`), never the system resolver, polling every 5 seconds until `infrastructure.liveness_settle_timeout_sec` (default 1800) elapses. The first positive answer per record type wins; a failed or hung resolver never stalls the round. Unresolved past the deadline halts with `LIVENESS_SETTLE_TIMEOUT` naming each resolver's last answer. Once DNS settles, fetch the live URL pinned to the settled addresses (TLS and Host keep the hostname) with `infrastructure.liveness_check_attempts` (default 60) bounded retries; one attempt fails over across the address list and redirects are followed manually, resolving each hop host the same way. A status 500-599 answer is transient: it retries through the same backoff/attempt budget without failing over mid-attempt, and only the last attempt halts `LIVENESS_HTTP_ERROR` carrying `status_code`. A 4xx, a 200 without `text/html`, and a missing title are permanent and halt on the attempt they occur; a budget spent on thrown requests halts `LIVENESS_CHECK_FAILED`. On `skip_liveness_check`, write deploy evidence and halt with `LIVENESS_SKIPPED` without renaming `09-deploy/` or advancing to `live`. The URL smoke reuses the settled addresses when it runs in the same call and settles once itself otherwise.

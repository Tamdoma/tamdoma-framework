---
name: url-smoke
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

# URL smoke

After liveness, walk the deployed dist and collect every emitted page URL:
sitemap `<loc>` entries, canonical and `og:url` from indexable pages, anchor
hrefs and form actions. Round 1 fetches every same-origin page URL with redirects
off at `infrastructure.url_smoke_concurrency` (default 8). Every URL must
answer a direct `200`. Every indexable page must carry a self-canonical link.
A 500-599 answer or a thrown request marks the URL for retry. A redirect,
any other non-200, or a foreign canonical is recorded as a permanent failure.

After each round, the smoke passes if every URL has passed. A permanent
failure or the `infrastructure.liveness_check_attempts` limit (default 60)
ends the smoke with `URL_SMOKE_FAILED` if any URLs still fail. Otherwise, the smoke waits
`infrastructure.liveness_check_backoff_seconds` (default 30) and requests
only the URLs marked for retry. The halt lists one entry per failed URL,
including the last status or error of each URL still marked for retry.
An early stop on a permanent failure includes 5xx replies that were not retried.

A dist with no emitted page URLs halts `URL_SMOKE_EMPTY`. On `dry_run` the
smoke is skipped and the deploy log records `url_smoke.skipped`. A saved receipt
without `url_smoke` evidence is never reused as a passing finish.

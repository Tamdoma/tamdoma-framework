---
name: pitch-preflight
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

# validation/pitch-preflight

Validate a pitch presentation before Cloudflare mutation.

## Procedure

1. Confirm `deploy_mode == "pitch"`.
2. Confirm `pitch_root` exists and contains the assembled pitch page.
3. Confirm `pitch_deploy_mode`, `target_project_name`, `hosting_account_label`, `cf_account_id_env`, `cf_api_token_env`, and `target_host` are present.
4. When `pitch_deploy_mode: subfolder`, confirm `target_path` is an absolute URL path without query, fragment, or dot segments, and the assembled pitch page exists under that path inside `pitch_root`.
5. Confirm the pitch artifact includes per-page noindex metadata and an `_headers` rule that emits `X-Robots-Tag: noindex, nofollow`.
6. Confirm the handoff provides `outputs.log_path`.
7. Halt with `INVALID_HANDOFF` before mutation when a required pitch field is missing.

This preflight is separate from satellite `validation/preflight` because pitch artifacts are not satellite site roots and have no domain-purchase leaf evidence.

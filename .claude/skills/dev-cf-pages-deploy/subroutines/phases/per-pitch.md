---
name: per-pitch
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
    description: Required when pitch_deploy_mode is subfolder; absolute URL path such
      as /audit/.
  - key: pitch_ledger_path
    type: path
    description: Optional pitch deployment ledger path.
  - key: cf_workers_compatibility_date
    type: string
    description: Optional Workers compatibility date override for pitch mode.
  variants:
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

# phases/per-pitch

Deploy an assembled pitch presentation through the pitch lane.

## Inputs

- `deploy_mode: pitch`
- `pitch_id`
- `pitch_root`
- `pitch_deploy_mode: subfolder | subdomain`
- `target_project_name`
- `hosting_account_label`
- `cf_account_id_env`
- `cf_api_token_env`
- `target_host`
- `target_path` when `pitch_deploy_mode: subfolder`
- optional `pitch_ledger_path`
- `outputs.log_path`

## Procedure

Run:

```bash
bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-pages-deploy/scripts/run-per-pitch.ts "$ARGUMENTS"
```

The runner:

1. Reads the handoff and confirms `deploy_mode == "pitch"`.
2. Runs the pitch preflight checks for `index.html`, `_headers`, and hosting inputs.
3. Resolves the pitch hosting account from `hosting_account_label`, `cf_account_id_env`, and `cf_api_token_env`.
4. Runs the existing Wrangler project, Wrangler deploy, Cloudflare custom-domain, and liveness connector flow with `target_project_name`, `pitch_root`, `target_host`, and `target_path` when publishing under a subfolder.
   The custom-domain route applies only when the target is not workers.dev.
5. Writes pitch deploy evidence to `pitch_root/deploy/pitch-deploy-log.json` and writes the terminal status to `outputs.log_path`.

Pitch mode does not mutate satellite-network ledgers and does not reinterpret `site_id`, `site_root`, `network_config_path`, or `ledger_path`.

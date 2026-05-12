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
bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-pitch.ts "$ARGUMENTS"
```

The runner:

1. Reads the handoff and confirms `deploy_mode == "pitch"`.
2. Runs the pitch preflight checks for `index.html`, `_headers`, and hosting inputs.
3. Resolves the pitch hosting account from `hosting_account_label`, `cf_account_id_env`, and `cf_api_token_env`.
4. Runs the existing Wrangler project, Wrangler deploy, Cloudflare custom-domain, and liveness connector flow with `target_project_name`, `pitch_root`, `target_host`, and `target_path` when publishing under a subfolder.
5. Writes pitch deploy evidence to `pitch_root/deploy/pitch-deploy-log.json` and writes the terminal status to `outputs.log_path`.

Pitch mode does not mutate satellite-network ledgers and does not reinterpret `site_id`, `site_root`, `network_config_path`, or `ledger_path`.

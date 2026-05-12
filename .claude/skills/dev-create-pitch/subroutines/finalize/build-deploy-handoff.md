# finalize/build-deploy-handoff

Build the handoff consumed by the blueprint's deploy phase.

The handoff must include:

```json
{
  "$schema": "handoff-v1",
  "inputs": {
    "deploy_mode": "pitch",
    "pitch_id": "<pitch-id>",
    "pitch_root": "<pitch-root>",
    "pitch_deploy_mode": "subdomain",
    "target_project_name": "<cloudflare-pages-project>",
    "hosting_account_label": "<hosting-account-label>",
    "cf_account_id_env": "<CF_ACCOUNT_ID_ENV>",
    "cf_api_token_env": "<CF_API_TOKEN_ENV>",
    "target_host": "<pitch-host>",
    "target_path": "<required-for-subfolder-mode>",
    "pitch_ledger_path": "<optional-pitch-ledger-path>"
  },
  "outputs": {
    "log_path": "<pitch-deploy-log-path>"
  }
}
```

`pitch_deploy_mode` is the `subfolder | subdomain` decision from `prep/select-mode`. Include `target_path` only for subfolder mode; it must be an absolute URL path such as `/audit/`. Omit `pitch_ledger_path` only when the handoff carries the target project, account, token env, host, and subfolder path fields directly.

This subroutine writes the handoff only. The blueprint dispatches `dev-cf-pages-deploy`.

# prep/pick-pitch-hosting-account

Select the Cloudflare hosting account for a pitch presentation.

## Procedure

1. Read `pitch_id`, `pitch_root`, `pitch_deploy_mode`, `target_project_name`, `hosting_account_label`, `cf_account_id_env`, `cf_api_token_env`, `target_host`, `target_path` when `pitch_deploy_mode: subfolder`, and optional `pitch_ledger_path` from the handoff.
2. Resolve the pitch hosting account from the explicit handoff fields or its ledger.
3. Halt with `INVALID_HANDOFF` if the handoff does not identify one account, project, token env, account id env, and target host unambiguously.
4. Return the account label, account id env var, API token env var, project name, and target host for the shared Wrangler connector procedures.

This subroutine is pitch-only. Satellite deployments continue to use `prep/pick-hosting-account`.

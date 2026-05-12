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

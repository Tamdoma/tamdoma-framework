---
name: shutdown
parent_skill: dev-cf-pages-deploy
inputs:
  required:
  - key: mode
    type: enum
    values:
    - link-removal-only
    - restore-link
    description: Shutdown mode to execute. Required; no default.
  optional:
  - key: dry_run
    type: boolean
    description: Emit shaped deploy evidence without external mutations.
---

# Shutdown Deploy

Script-entry only. No agent route dispatches here: the producer is the `admin-satellite-network-decommission` teardown and the runtime entry is `scripts/run-per-site.ts`, which sends any handoff carrying `inputs.mode` to `scripts/shutdown-core.ts`.

```bash
bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts "$ARGUMENTS"
```

## Procedure

1. Parse and validate the `handoff-v1` handoff. Require `mode`, `site_id`, `site_root`, `deploy_log_path`, a non-empty `routes` list, and `outputs.log_path`; `restore-link` also requires an existing `restore_source_dist` directory. A handoff carrying both `mode` and `deploy_mode`, a malformed route, or a missing field halts `INVALID_HANDOFF`; any other `mode` value halts `SHUTDOWN_UNKNOWN_MODE`.
2. Baseline. Read the deploy receipt at `deploy_log_path` and resolve the Cloudflare account from `cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, and `cf_api_token_env`; a missing or incomplete receipt halts `INVALID_DEPLOY_LOG`. For `link-removal-only`, hash `<site_root>/07-build/dist` and compare to the receipt `_deployed_dist_tree_hash`; a mismatch halts `SHUTDOWN_BASELINE_MISMATCH` with both hashes. The receipt is the source of truth: no ledger `phase_log` read and no build freshness check.
3. Work copy and edit. For `link-removal-only`, copy the dist to a fresh directory under the OS temp directory and, per listed route, remove every anchor whose raw `href` exactly equals a listed client URL, replacing `<a ...>inner</a>` with the inner text stripped of tags. Every other byte stays identical. A route file missing from the work copy or a route with no matching anchor halts `INVALID_HANDOFF`. The source tree is never written.
4. Preflight and upload. The shutdown preflight first refuses a receipt `cf_account_id` that differs from the resolved account (also on `dry_run`), then checks the pinned Wrangler version and runs the account-scoped Workers scripts list access read (`GET /accounts/<account_id>/workers/scripts`) against the resolved account; `dry_run` skips the Wrangler and API calls. No quota, ledger, or build checks run. Upload goes through the Workers pipeline: a generated config points `assetsDirectory` at the work copy with `customDomains` set to the receipt `domain`, deployed by the existing Wrangler runner.
5. Receipt write. Rewrite `09-deploy/deploy_log.json` in place preserving hosting and account fields, setting `_deployed_dist_tree_hash` to the work copy hash, `deploy_at_actual` and `iso_timestamp` to now, `wrangler_invocations` and `liveness_check` from the run, and `link_removed` with `link_removed_at`. Write the site report (`site_id`, `link_removed`, `link_removed_at`, `deploy_log_path`) to `outputs.log_path`.
6. Restore variant. `mode: restore-link` seeds the work copy from `restore_source_dist`, asserts the copy hash equals the snapshot hash (`SHUTDOWN_BASELINE_MISMATCH` otherwise), uploads through the same path, and writes the receipt with `link_removed` false and `link_removed_at` null.

## Guards

- No ledger read or write.
- No build run and no build record, anonymizer, or audit write.
- No `09-network/deploy-index.json` or phase-log write.
- Halts write `09-deploy/deploy_error.json` under `site_root`; the work copy is deleted on exit except dry run keeps it under the OS temp directory for inspection.

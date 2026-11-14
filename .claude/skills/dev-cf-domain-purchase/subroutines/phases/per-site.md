---
parent_skill: dev-cf-domain-purchase
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite-network config with infra.cf_hosting_pool and domain settings.
  - key: ledger_path
    type: path
    description: Network ledger path.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id> containing
      the site folders.
  - key: site_id
    type: string
    description: Single site id to purchase or reconcile.
  optional:
  - key: mode
    type: enum
    values:
    - per-network
    - per-site
    - rollback
    - dry-run-availability
    - account-status-report
    description: Top-level mode when local planning is delegated.
---

# Per Site

The site-scoped route: one site's purchase, repair, or resume. Hand off `inputs: {network_config_path, ledger_path, network_root, site_id}` and `outputs: {log_path}`.

1. Run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts <handoff.json>` scoped by `site_id` (the env files supply the per-account `CF_<acct8>_API_TOKEN` Registrar tokens; later file wins, missing file skipped). The same preconditions and rules apply as `phases/per-network`: approval check, per-POST availability and caps recheck, the `registering` write before the POST, and reconcile from the log on rerun. A `site_id` not on the ledger's purchase surface halts `SATELLITE_SITE_NOT_FOUND`.
2. Follow the `phases/per-network` resume branches for this site. A new-mode log at `registered` or `zone_ready` with an unready `current_state` runs `connectors/cf-zone-resolve`, `validation/verify-activation`, `writeTerminalPurchaseState` (status `domain_ready`, approval and attempts preserved, purchase index updated), `write-site-state domain_ready`, then `validation/post-purchase`. A log already at `domain_ready` with an unready `current_state` runs only the ledger state write and post-purchase. Existing-mode sites use adoption. Skip only a ready `current_state`, and finish only when the scoped site's `current_state` is ready.
3. A `failed` log for this site halts that site `CF_REGISTRATION_REJECTED` naming its `_purchase_run_id` and the recorded cause; the run continues to the next site. The log stays until the operator moves it to `08-domain/superseded-<domain>-<utc>.json`; the command performs no automatic supersede.

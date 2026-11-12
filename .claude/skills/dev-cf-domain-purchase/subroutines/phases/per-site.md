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

1. Run `bun .claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts <handoff.json>` scoped by `site_id`. The same preconditions and rules apply as `phases/per-network`: approval check, per-POST availability and caps recheck, the `registering` write before the POST, and reconcile from the log on rerun. A `site_id` not on the ledger's purchase surface halts `SATELLITE_SITE_NOT_FOUND`.
2. When the command returns `registered` for the site, run the per-site tail of `phases/per-network`: `connectors/cf-zone-resolve`, `validation/verify-activation`, `writeTerminalPurchaseState` (status `domain_ready`), `write-site-state domain_ready`, then `validation/post-purchase`.
3. A `failed` log for this site supersedes to `08-domain/superseded-<filename>.json` only when a newer log for the same site exists; otherwise it halts `CF_REGISTRATION_REJECTED` naming its `_purchase_run_id`.

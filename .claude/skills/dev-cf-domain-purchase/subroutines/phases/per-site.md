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

1. For a new-mode site that needs registration or reconciliation to `domain.status: purchased`, run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts <handoff.json>` scoped by `site_id`. Use a separate handoff with `outputs.log_path` set to `<route log stem>.purchase.md`. Follow the approval, Registrar and recovery rules in `phases/per-network`. For an existing-mode site, go directly to step 2.
2. Run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts <handoff.json>` scoped by `site_id`, with the route's `outputs.log_path`. The command follows the per-site rules of `phases/per-network`. A `site_id` outside the ledger's purchase surface halts `SATELLITE_SITE_NOT_FOUND`. Finish only when its log reads `DONE`. A pending zone halts the site with its code, so rerun later.
3. A `failed` log for this site halts that site `CF_REGISTRATION_REJECTED` naming its `_purchase_run_id` and the recorded cause; the run continues to the next site. The log stays until the operator moves it to `08-domain/superseded-<domain>-<utc>.json`; the command performs no automatic supersede.

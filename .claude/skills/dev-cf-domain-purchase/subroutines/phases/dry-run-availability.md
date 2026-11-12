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

# Dry-Run Availability

An early, non-billing check. For every site on the ledger's purchase surface (`sitesNeedingPurchase`), POST `result.domains[]` domain-checks against the site's assigned account and evaluate `assertPlannedDomainRegistrable` with the network's expected currency — the same registrable step the purchase command runs, so a name that would halt at buy time surfaces here first.

- Write one dry-run purchase log per site to `<site>/08-domain/purchase_log.dry-run-availability.json` (never `purchase_log.json`; the live file belongs to the billing path). Record each entry's `name`, `registrable`, `tier`, `reason`, and `pricing` exactly as the reply carries them.
- No approval, no caps, no registration POST, no ledger or index write, no lock.
- An unreadable reply records `CF_REPLY_UNREADABLE` for that site and the run continues; a non-registrable, non-standard-tier, unpriced, or wrong-currency name records the same `PLANNED_DOMAIN_UNAVAILABLE` / `CF_BILLING_CURRENCY_MISMATCH` outcome the command would throw.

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
  - key: site_id
    type: string
    description: Single site id for per-site repair or resume.
  - key: operator_candidates_path
    type: path
    description: Optional operator-supplied candidate file.
---

# Adopt Existing Zone

Verify-only adoption for sites whose `domain.mode` is `"existing"`. The operator already owns the domain and its zone lives on the site's assigned hosting account. This subroutine never creates a zone, never registers a domain, and never spends money.

Resolve the site's effective `domain` block: the site-level `domain` merged with `per_site_overrides[].overrides.domain`. Read the assigned account from the ledger site row (`cf_account_id`, `cf_api_token_env`).

Call `adoptExistingZone(fetcher, token, account_id, domain, resolveNs?)` with `preferred_name` as `domain`. It lists zones on the assigned account, requires a name match with `status === "active"`, and requires public `NS` resolution to equal the zone's `name_servers`. Failures return `DomainPurchaseHalt` with `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, or `CF_ZONE_DELEGATION_MISMATCH`.

On success:

1. Build the terminal purchase log with `buildAdoptionPurchaseLog(input)` (`slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, populated `propagation_check`) and persist it with `writeTerminalPurchaseState`, which validates against the purchase-log schema, writes `08-domain/purchase_log.json` atomically, and updates `purchase-index.json`.
2. Write the ledger domain record `{ mode: "existing", name: <preferred_name>, status: "configured" }` via `writeSiteDomain(networkId, siteId, domain)`.
3. Advance the site with `writeSiteState(networkId, siteId, "domain_ready")`.

On failure, call the shared halt utility so `08-domain/` is preserved as `08-domain.failed.<ISO-timestamp>/` and locks are released.

Do not run an availability check, approval matrix, spend gate, or registration call on this path.

Re-running an existing-mode site re-verifies the zone and atomically overwrites a non-final purchase log; `08-domain.failed.*/` handling is unchanged.

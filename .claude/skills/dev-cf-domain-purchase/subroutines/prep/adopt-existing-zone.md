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
---

# Adopt Existing Zone

Verify-only adoption for sites whose `domain.mode` is `"existing"`. The operator already owns the domain and its zone lives on the site's assigned hosting account. `scripts/domain-ready.ts` runs it. It only reads: it makes no zone, registers no domain and spends no money.

Resolve the site's effective `domain` block through `effectiveSiteDomain(config, site_id)` in `libraries/domain-purchase-core.ts`. Read the assigned account from the ledger site row (`cf_account_id`, `cf_api_token_env`).

Call `adoptExistingZone(fetcher, token, account_id, domain, queryDns?)` with `preferred_name` as `domain`. It lists zones on the assigned account, requires a name match with `status === "active"`, and requires public `NS` resolution at the two public resolvers over DNS-over-HTTPS to equal the zone's `name_servers` at either resolver. Failures return `DomainPurchaseHalt` with `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, `CF_ZONE_DELEGATION_MISMATCH`, or `CF_ZONE_DELEGATION_UNVERIFIED`.

On success the command:

1. Writes the terminal purchase log from `buildAdoptionPurchaseLog(input)` (`slug_type: "operator-supplied"`, `status: "domain_ready"`, `zone.branch: "adopted"`, populated `propagation_check`) after checking it against the purchase-log schema.
2. Writes the ledger `domain` as `{mode: "existing", name: <preferred_name>, status: "configured"}`.
3. Writes the ledger `current_state: domain_ready`.
4. Rebuilds `09-network/purchase-index.json` from every live log after all sites.

On failure the halt names its code; `08-domain/` stays in place.

Do not run an availability check, approval read, spend gate, or registration call on this path.

Re-running an existing-mode site re-verifies the zone and atomically overwrites a non-final purchase log.

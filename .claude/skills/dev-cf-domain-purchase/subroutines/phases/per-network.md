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

# Per Network

Load and schema-validate the handoff, network config, ledger, purchase-log schema, purchase-index schema, and empirical decision artifact, then read the ledger contract through `ledgerBuildContract(ledger)` (`_shared/libraries/build-record.ts`). The route branches on it and the two contracts never share approval behavior.

## Renderer contract (ledger `_schema_version: 0.4.0`)

The human gate is the sole approval. There is no candidate generation, no approval matrix, and no selection prompt on this contract.

1. Generate the operator readiness report and run `validation/preflight` for every assigned hosting account; acquire per-account locks before any mutation.
2. Determine the purchase surface with `sitesNeedingPurchase(ledger, config)` in `libraries/purchase-approval.ts`: affected sites carrying a non-deferred planned domain. When every such site already has a ready domain (`siteDomainReady`), the run completes with no POST and reads no `purchase_approval` (G7).
3. Otherwise read the ledger's top-level `purchase_approval` and run `checkPurchaseApproval(approval, ledger, config)` before any registration POST. A missing record halts `PURCHASE_APPROVAL_MISSING`; a recorded name or account differing from the ledger plan or the config assignment halts `PURCHASE_APPROVAL_STALE` naming the site. The purchase set with its assigned pool entries comes from `plannedPurchaseSites(ledger, config)` in `libraries/purchase-approval.ts`; `purchaseApprovalFor`, `checkPurchaseApproval` and STATUS all share it, so the report's pre-gate account view equals what the approval records.
4. The candidate list for a `new` site is exactly `[site.domain.name]` through `plannedDomainCandidate`; `generateSlugCandidates` is never called. `existing` sites adopt only their planned name through `adoptExistingZone`.
5. Immediately before each registration POST, re-run availability for the planned name and evaluate `assertPlannedDomainPurchasable`, which composes `assertAvailabilityStillRegistrable`, the premium/manual rule, and `enforceSpendCaps` over the sites priced so far in this run against the recorded caps. An unavailable, premium, unpriced, or over-cap name halts that site `PLANNED_DOMAIN_UNAVAILABLE` and writes no purchase for it; other sites continue.
6. Register with `connectors/cf-registrar-register`, resolve the same-account zone, verify activation, and run post-purchase validation per site.
7. Terminal rule: `assertNetworkPurchaseComplete` exits `NETWORK_INCOMPLETE` naming each halted or unready site. Reruns skip sites whose domain is already ready.
8. On any halt, call the shared halt utility so `08-domain/` is preserved as `08-domain.failed.<ISO-timestamp>/` and locks are released.

## Legacy contract (ledger `_schema_version: 0.3.0`)

Run the full purchase pass in this order:

1. Generate the operator readiness report and Browser Core automation plan. Use `connectors/browser-automation` for dashboard-only setup; record exploratory dashboard work as browser dry-run manifests and promote repeated flows to project recipes.
2. Run `validation/preflight` for every assigned hosting account. Acquire per-account locks before any network mutation.
3. For each eligible site, resolve its effective `domain` block through `effectiveSiteDomain(config, siteId)` in `libraries/domain-purchase-core.ts` and branch on `domain.mode`: `existing` sites skip candidate generation, availability, approval, spend gate, and registration and run `prep/adopt-existing-zone` instead; `deferred` sites are skipped with no artifacts and no state write; `new` sites run candidate generation, availability check, premium/manual filtering, and approval-matrix shaping.
4. For `new`-mode sites, shape the network-level approval matrix through `prep/operator-approve.md` and HALT `PURCHASE_APPROVAL_MISSING` carrying it. The parent records the operator's answer as `legacy-purchase-approval.json` beside the `ledger_path` file, and the re-dispatched fork registers only against a record matching the recomputed plan: domain, account, price, currency, and caps.
5. Immediately before each billable POST, re-run availability for the recorded-approval domain and halt `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE` if it flips unavailable.
6. For `new`-mode sites, register through `connectors/cf-registrar-register`, which on this contract is an invocation of `scripts/register-legacy-domain.ts`; resolve the same-account zone, verify activation, and run post-purchase validation.
7. On any halt, call the shared halt utility so `08-domain/` is preserved as `08-domain.failed.<ISO-timestamp>/` and locks are released.

Do not partially commit passing accounts after a multi-account preflight failure.

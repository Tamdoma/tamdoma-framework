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
  - key: site_id
    type: string
    description: Single site id for per-site repair or resume.
---

# Per Network

The route serves only the renderer contract (ledger `_schema_version: 0.4.0`). Read the ledger contract through `ledgerBuildContract(ledger)` (`_shared/libraries/build-record.ts`); a legacy-contract ledger halts `PURCHASE_LEGACY_CONTRACT` naming its schema version. Site folders resolve as `<network_root>/<site_id>`; the purchase log lives at `<site>/08-domain/purchase_log.json`.

The human gate is the sole approval. There is no candidate generation, no approval matrix, and no selection prompt: a `new` site buys exactly its planned ledger name, an `existing` site adopts only its planned name through `adoptExistingZone`.

## The purchase command

Run this step when a new-mode site in scope needs registration or needs its confirmed registration reconciled to `domain.status: purchased`. For existing-only adoption, go straight to the domain-ready command.

Run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts <handoff.json>` with `inputs: {network_config_path, ledger_path, network_root}` (add `site_id` to scope one site) and `outputs: {log_path}`. Give this command its own handoff whose `outputs.log_path` is `<route log stem>.purchase.md` beside the route log, because the route log belongs to `scripts/domain-ready.ts`. Its `DONE` means purchased, not ready. The env files supply the per-account `CF_<acct8>_API_TOKEN` Registrar tokens; a later file wins over an earlier one and a missing file is skipped. The command is the only path that bills:

1. Reads the recorded `purchase_approval` through `checkPurchaseApproval` before any site spends money; a fully ready surface needs no approval and makes no call.
2. Runs the run-start preflight inside the lock before the site loop: when the work set holds a pending `new` site it halts `PURCHASE_CAPS_MISSING` on missing caps, runs `checkEarlyDomains` over the pending work set (a failure throws `EARLY_CHECK_FAILED` with every site `not_run`), then checks the registration total including prior spend plus the yearly renewal total through `assertPurchaseTotalsWithinCaps` (halts `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`).
3. Immediately before each POST, re-runs domain availability on the live `result.domains[]` reply shape and re-checks the planned name (`assertPlannedDomainRegistrable`: expected currency, recorded `tier: "standard"`, finite positive price) plus the recorded caps (`assertPurchaseWithinCaps` over spend summed from every live purchase log and `08-domain/superseded-*.json` whose status is not `failed`).
4. Writes `purchase_log.json` as `registering` before each registration POST, so a crash mid-request never bills invisibly, and polls the recorded `registration-status` reply. It writes `registered` only on `completed: true`, `state: "succeeded"`, and `context.domain_name` equal to the requested name; it never retries a registration POST, and reruns reconcile from the log — no rename-on-halt anywhere.
5. On success writes the network-ledger `domain.status: purchased` only; the site's `current_state` does not move inside the command.
6. Rebuilds `09-network/purchase-index.json` from the live logs at the end of the run and holds `purchase-domains.lock` beside the ledger for the duration.

## The domain-ready command

Run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/domain-ready.ts <handoff.json>` with the dispatched handoff: the same `inputs` and the route's `outputs.log_path`. Its only network requests are GETs to the Cloudflare API and the Cloudflare and Google public DNS resolvers. It never registers, never spends and makes no zone. It holds `purchase-domains.lock` for its run. For each planned site whose `current_state` is not in `DOMAIN_READY_STATES` (`domain_ready`, `deploying`, `live`, `handed_off`):

1. A `current_state` that cannot move to `domain_ready` halts the site `SATELLITE_ILLEGAL_SITE_TRANSITION` before any lookup.
2. New mode, log `registered` or `zone_ready`: one zone lookup on the log's account, the active check and one nameserver read per public resolver over DNS-over-HTTPS (`validation/verify-activation`). It then writes the `domain_ready` log with `zone.branch: "explicit"`, keeping `approval` and `registration_response.attempts`, and sets the ledger `current_state: domain_ready`.
3. New mode, log already `domain_ready`: only the ledger `current_state` write, with no outside call.
4. New mode with no log or a log before registration: the site is unready (`PURCHASE_LOG_MISSING`, `CF_REGISTRATION_PENDING` or `CF_REGISTRATION_REJECTED`). Run the purchase command first.
5. Existing mode: `prep/adopt-existing-zone`.

A zone that is missing, not active or not delegated yet halts that site with its code and leaves its log and state unchanged. The other sites finish and the run exits `NETWORK_INCOMPLETE`. There is no poll and no wait: one check per site per run. Rerun the command later until its log reads `DONE`. A rerun makes no outside call for sites that are already ready.

After the sites, the command rebuilds `09-network/purchase-index.json` from every live log and runs `validation/post-purchase`.

The route is complete only when the domain-ready command's log reads `DONE`.

## Halts

Every halt is machine-readable and recorded in `outputs.log_path` through log facts. Site-scoped halts (availability, caps, log conflicts, workflow outcomes that are not a fresh `failed`) name the site and are recorded per site; the run continues for the remaining sites and exits `NETWORK_INCOMPLETE` naming them. A `failed` log from an earlier run is site-scoped. Run-scoped halts (`PURCHASE_LEGACY_CONTRACT`, `PURCHASE_APPROVAL_MISSING`, `PURCHASE_APPROVAL_STALE`, `PURCHASE_LOCK_HELD`, `PURCHASE_LOG_INVALID`, `PURCHASE_LOG_MISSING`, `PURCHASE_LOG_OCCUPIED`, `PURCHASE_COST_UNKNOWN`, `CF_BILLING_CURRENCY_MISMATCH`, `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, `SATELLITE_ILLEGAL_SITE_TRANSITION`, `PURCHASE_CAPS_MISSING`, `CF_REGISTRATION_REJECTED` when the run reads a workflow `failed`) stop the run; rerun after the named fix. The purchase command's run-start preflight throws `EARLY_CHECK_FAILED` before the site loop with `site_outcomes` filled; it is not in the run-scoped list. A declined charge reports `CF_REGISTRATION_REJECTED` with Cloudflare's error code. The domain-ready command halts a site with `SATELLITE_ILLEGAL_SITE_TRANSITION`, `PURCHASE_LOG_MISSING`, `PURCHASE_LOG_OCCUPIED`, `PURCHASE_ACCOUNT_UNASSIGNED`, `MISSING_ENV`, `CF_REGISTRATION_PENDING`, `CF_REGISTRATION_REJECTED`, `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`, `CF_ZONE_NOT_ACTIVE`, `CF_ZONE_DELEGATION_MISMATCH`, `CF_ZONE_DELEGATION_UNVERIFIED` or `POST_PURCHASE_VALIDATION_FAILED` and exits `NETWORK_INCOMPLETE`, and stops the run on `PURCHASE_LEGACY_CONTRACT`, `INVALID_HANDOFF`, `SATELLITE_SITE_NOT_FOUND`, `PURCHASE_LOCK_HELD` or `PURCHASE_LOG_INVALID`.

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

Run `bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts <handoff.json>` with `inputs: {network_config_path, ledger_path, network_root}` (add `site_id` to scope one site) and `outputs: {log_path}`. The env files supply the per-account `CF_<acct8>_API_TOKEN` Registrar tokens; a later file wins over an earlier one and a missing file is skipped. The command is the only path that bills:

1. Reads the recorded `purchase_approval` through `checkPurchaseApproval` before any site spends money; a fully ready surface needs no approval and makes no call.
2. Immediately before each POST, re-runs domain availability on the live `result.domains[]` reply shape and re-checks the planned name (`assertPlannedDomainRegistrable`: expected currency, recorded `tier: "standard"`, finite positive price) plus the recorded caps (`assertPurchaseWithinCaps` over spend summed from every live purchase log and `08-domain/superseded-*.json` whose status is not `failed`).
3. Writes `purchase_log.json` as `registering` before each registration POST, so a crash mid-request never bills invisibly, and polls the recorded `registration-status` reply. It writes `registered` only on `completed: true`, `state: "succeeded"`, and `context.domain_name` equal to the requested name; it never retries a registration POST, and reruns reconcile from the log — no rename-on-halt anywhere.
4. On success writes the network-ledger `domain.status: purchased` only; the site's `current_state` does not move inside the command.
5. Rebuilds `09-network/purchase-index.json` from the live logs at the end of the run and holds `purchase-domains.lock` beside the ledger for the duration.

## Route order per newly registered site

After the command, inspect each planned site's `current_state` and live log. Skip a site only when `current_state` is in `DOMAIN_READY_STATES` (`domain_ready`, `deploying`, `live`, `handed_off`). For a new-mode site whose log is `registered` or `zone_ready` and whose state is not ready:

1. `connectors/cf-zone-resolve` — the auto/explicit branch of `prep/adopt-existing-zone.md`'s zone rules for the newly registered domain.
2. `validation/verify-activation` — nameserver polling to zone `active`.
3. `writeTerminalPurchaseState` from `libraries/domain-purchase-core.ts` — status `domain_ready`, existing `approval` and `registration_response.attempts` preserved, `zone` filled, `propagation_check` written by validation; update `09-network/purchase-index.json` in the same terminal-write step.
4. `write-site-state domain_ready` — the route's ledger write; this is the step that moves `current_state` to `domain_ready`.
5. `validation/post-purchase` — the confirmation pass.

For a new-mode site whose log is already `domain_ready` but whose `current_state` is not ready, run only step 4 (`write-site-state domain_ready`) and step 5 (`validation/post-purchase`). Do not repeat zone resolution, NS checks or the terminal log write.

For `existing` sites whose `current_state` is not ready, run `prep/adopt-existing-zone` (adoption writes its own `domain_ready` log), then steps 4 and 5.

Count the run complete only when every planned site's `current_state` is in `DOMAIN_READY_STATES`; `domain.status: purchased` alone does not complete the route.

## Halts

Every halt is machine-readable and recorded in `outputs.log_path` through log facts. Site-scoped halts (availability, caps, log conflicts, workflow outcomes that are not a fresh `failed`) name the site and are recorded per site; the run continues for the remaining sites and exits `NETWORK_INCOMPLETE` naming them. A `failed` log from an earlier run is site-scoped. Run-scoped halts (`PURCHASE_LEGACY_CONTRACT`, `PURCHASE_APPROVAL_MISSING`, `PURCHASE_APPROVAL_STALE`, `PURCHASE_LOCK_HELD`, `PURCHASE_LOG_INVALID`, `PURCHASE_LOG_MISSING`, `PURCHASE_LOG_OCCUPIED`, `PURCHASE_COST_UNKNOWN`, `CF_BILLING_CURRENCY_MISMATCH`, `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`, `SATELLITE_ILLEGAL_SITE_TRANSITION`, `PURCHASE_CAPS_MISSING`, `CF_REGISTRATION_REJECTED` when the run reads a workflow `failed`) stop the run; rerun after the named fix. A declined charge reports `CF_REGISTRATION_REJECTED` with Cloudflare's error code.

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

# Preflight

For every assigned hosting account, verify token presence, token identity, token scope, Registrar enrollment, billing currency, and optional zone-capacity threshold before any live purchase call.

The confirmations no API read proves stay manual and are recorded as operator confirmations, not checklist items a file generates: the account's default payment method, the default registrant contact, acceptance of the Registrar agreement, the token's write permission for registration, and privacy/redaction defaults for the intended TLDs.

For uncertain Cloudflare endpoints, switch on `data/empirical-verification-decisions.json`:

- `method: documented`: perform the documented API check.
- `method: operator_confirmation_required`: first try guided dashboard automation through `connectors/browser-automation` when Browser Core is available and the operator has a browser session open. Record the run under `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/`. If the flow repeats cleanly across projects, promote it to a project recipe under `.spec/workspaces/<workspace>/browser-automation/recipes/<recipe-id>/`. For an approval or confirmation that cannot safely be inferred from page state, read the parent-recorded confirmation text and timestamp into preflight notes. If no matching record exists, record the needed approval or confirmation in the operator readiness report and HALT naming it so the parent can collect it before the run continues. Never put secret values in the report or preflight notes.

If any account fails, halt `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` with a complete per-account breakdown. The network purchase lock (`purchase-domains.lock` beside the ledger, acquired by `scripts/purchase-domains.ts`) serializes the billing pass itself; this preflight is read-only.

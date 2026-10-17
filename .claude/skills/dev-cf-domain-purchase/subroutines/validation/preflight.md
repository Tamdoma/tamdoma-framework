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

# Preflight

For every assigned hosting account, first generate the operator readiness report from `data/operator-readiness.schema.json`. Aggregate missing account ids, token env-var names, unset token env vars, and human-only confirmations into one beginner-readable checklist. Do not continue into live Cloudflare calls until every assigned account is `ready_for_non_billable`.

Then verify token identity, token scope, Registrar enrollment, ToS acceptance, default payment method, billing currency, privacy/redaction readiness, and optional zone-capacity threshold.

For uncertain Cloudflare endpoints, switch on `data/empirical-verification-decisions.json`:

- `method: documented`: perform the documented API check.
- `method: operator_confirmation_required`: first try guided dashboard automation through `connectors/browser-automation` when Browser Core is available and the operator has a browser session open. Record the run under `.spec/workspaces/<workspace>/browser-automation/runs/<run-id>/`. If the flow repeats cleanly across projects, promote it to a project recipe under `.spec/workspaces/<workspace>/browser-automation/recipes/<recipe-id>/`. For an approval or confirmation that cannot safely be inferred from page state, read the parent-recorded confirmation text and timestamp into preflight notes. If no matching record exists, record the needed approval or confirmation in the operator readiness report and HALT naming it so the parent can collect it before the run continues. Never put secret values in the report or preflight notes.

If any account fails, halt `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` with a complete per-account breakdown. Acquire lockfiles at `.spec/orchestrator/locks/cf-account-<account-id>.lock`; halt `HOSTING_ACCOUNT_LOCKED_BY_OTHER_NETWORK` on active contention.

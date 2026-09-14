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

# Dry Run Availability

Generate the operator readiness report first. The dry run may proceed only when every assigned account is `ready_for_non_billable`; if setup is missing, emit the beginner-readable readiness checklist and stop before Cloudflare calls.

Run candidate generation, operator-supplied candidate parsing, candidate-format validation, and Cloudflare Registrar `domain-check` availability checks. Emit `08-domain/purchase_log.dry-run-availability.json`.

This mode must not:

- Ask for purchase approval.
- Call the registration endpoint.
- Create or mutate zones.
- Advance the ledger.

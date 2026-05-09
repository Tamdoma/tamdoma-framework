---
parent_skill: dev-cf-domain-purchase
---

# Dry Run Availability

Generate the operator readiness report first. The dry run may proceed only when every assigned account is `ready_for_non_billable`; if setup is missing, emit the beginner-readable readiness checklist and stop before Cloudflare calls.

Run candidate generation, operator-supplied candidate parsing, candidate-format validation, and Cloudflare Registrar `domain-check` availability checks. Emit `08-domain/purchase_log.dry-run-availability.json`.

This mode must not:

- Ask for purchase approval.
- Call the registration endpoint.
- Create or mutate zones.
- Advance the ledger.

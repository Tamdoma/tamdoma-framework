---
parent_skill: dev-cf-domain-purchase
---

# Per Network

Run the full purchase pass in this order:

1. Load and schema-validate the handoff, network config, ledger, purchase-log schema, purchase-index schema, and empirical decision artifact.
2. Generate the operator readiness report and Browser Core automation plan. Use `connectors/browser-automation` for dashboard-only setup; record exploratory dashboard work as browser dry-run manifests and promote repeated flows to project recipes.
3. Run `validation/preflight` for every assigned hosting account. Acquire per-account locks before any network mutation.
4. For each eligible site, run candidate generation, availability check, premium/manual filtering, and approval-matrix shaping.
5. Present one network-level operator approval matrix and enforce network plus per-account spend caps.
6. Immediately before each billable POST, re-run availability for the approved domain and halt `DOMAIN_TAKEN_BETWEEN_APPROVAL_AND_PURCHASE` if it flips unavailable.
7. Register with `connectors/cf-registrar-register`, resolve the same-account zone, verify activation, and run post-purchase validation.
8. On any halt, call the shared halt utility so `08-domain/` is preserved as `08-domain.failed.<ISO-timestamp>/` and locks are released.

Do not partially commit passing accounts after a multi-account preflight failure.

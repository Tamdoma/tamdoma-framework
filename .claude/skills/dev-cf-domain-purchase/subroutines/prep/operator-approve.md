---
parent_skill: dev-cf-domain-purchase
---

# Operator Approve

Shape one network-level approval matrix artifact grouped by site and account. Include the per-site domain, account, price, currency, slug type, operator-supplied or expired tags, and the network plus account spend caps. Include a regenerate-site escape hatch.

The fork never presents the matrix. It writes the artifact and HALTs `PURCHASE_APPROVAL_MISSING` carrying it. The parent puts the matrix to the operator and records the answer as `legacy-purchase-approval.json` beside the `ledger_path` file, with fields `_schema_version: "1.0.0"`, `network_id`, `recorded_at`, `max_network_spend`, `max_account_spend`, and `sites[]` each `{site_id, domain, account_id, price, currency}`.

On re-dispatch the record is the gate. Enforce network-total and per-account spend caps before the first registration POST, halt `PURCHASE_CAPS_MISSING` when the record for a new-mode site carries no caps, and halt `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` when the priced plan exceeds the recorded caps.

For the billable smoke test, build the repeatable smoke-test gate from the selected domain, assigned account, expected cost, currency, duration, and the recorded operator max-cost approval. A paid registration is allowed only when the gate status is `approved`; `blocked_pending_operator_approval` and `blocked_over_cost_cap` stop before the registration POST.

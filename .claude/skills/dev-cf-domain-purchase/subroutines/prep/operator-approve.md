---
parent_skill: dev-cf-domain-purchase
---

# Operator Approve

The renderer contract has one approval surface: the `purchase_approval` record the human gate writes into the network ledger. `purchaseApprovalFor(ledger, config, gateHandoffId, caps)` derives the planned purchase set — site, planned domain name, mode, assigned pool account — and the gate records it with `gate_handoff_id`, `approved_at`, `currency`, `max_network_spend`, `max_account_spend`, and `sites[]` each `{site_id, name, mode, account_id}`.

This skill never asks the operator: it reads the record through `checkPurchaseApproval(approval, ledger, config)` and halts `PURCHASE_APPROVAL_MISSING` when none exists, or `PURCHASE_APPROVAL_STALE` naming the site when a recorded name, mode, or account differs from the ledger plan and the hosting-pool assignment.

The purchase command enforces the caps inside the record: `PURCHASE_CAPS_MISSING` when a new-mode site's record carries no caps, `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` when prior spend (summed from every live purchase log and non-failed superseded log) plus the fresh quote exceeds either cap, and `CF_BILLING_CURRENCY_MISMATCH` when a logged or quoted cost is not the approval currency.

An existing-only pending surface approves without caps (adoption is free); the fields stay absent rather than fabricated.

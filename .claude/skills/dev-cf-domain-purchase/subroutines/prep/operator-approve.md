---
parent_skill: dev-cf-domain-purchase
---

# Operator Approve

Shape one network-level approval matrix grouped by site and account. Include price, currency, slug type, operator-supplied or expired tags, and a regenerate-site escape hatch.

After approval, enforce network-total and per-account spend caps before the first registration POST. Halt `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` if the operator declines an overage.

For the billable smoke test, build the repeatable smoke-test gate from the selected domain, assigned account, expected cost, currency, duration, and operator max-cost approval. A paid registration is allowed only when the gate status is `approved`; `blocked_pending_operator_approval` and `blocked_over_cost_cap` stop before the registration POST.

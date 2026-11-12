---
parent_skill: dev-cf-domain-purchase
---

# Post Purchase

Validate `purchase_log.json` against `data/purchase-log.schema.json`, confirm the ledger site reads `domain.status` `purchased` (the command's `updateNetworkLedger` write) with `current_state` `domain_ready` (the route's `write-site-state` write), confirm `purchase-index.json` was atomically rebuilt, and record `_purchase_run_id`.

Halt `POST_PURCHASE_VALIDATION_FAILED` with the schema-validation error verbatim on a non-conforming purchase log.

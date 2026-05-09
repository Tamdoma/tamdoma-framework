---
parent_skill: dev-cf-domain-purchase
---

# Post Purchase

Validate `purchase_log.json` against `data/purchase-log.schema.json`, confirm ledger advancement to `domain_ready`, confirm `purchase-index.json` was atomically updated, and record `_purchase_run_id`.

Halt `POST_PURCHASE_VALIDATION_FAILED` with the schema-validation error verbatim on a non-conforming purchase log.

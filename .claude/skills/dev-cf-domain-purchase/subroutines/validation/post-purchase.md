---
parent_skill: dev-cf-domain-purchase
---

# Post Purchase

`scripts/domain-ready.ts` runs this check after rebuilding `purchase-index.json`, for every site it wrote in the run. It confirms the re-read `purchase_log.json` is valid against `data/purchase-log.schema.json` with status `domain_ready`, the ledger site reads `current_state` `domain_ready` with `domain.status` `purchased` (new mode) or `configured` (existing mode), and the index holds the site's row.

A failure halts the site `POST_PURCHASE_VALIDATION_FAILED` naming the site and the expected domain status.

Before advancing a new-mode site, the command also requires `domain.status: purchased`. If a confirmed registration is ahead of the ledger, rerun the purchase command to reconcile the ledger, then rerun the finishing command.

---
parent_skill: dev-cf-domain-purchase
---

# Account Status Report

Produce a read-only inventory of zones and registrar registrations per hosting account.

1. Require `domain.project_money_site`; halt `PROJECT_MONEY_SITE_REQUIRED` if missing.
2. List zones and registrar registrations for each account.
3. Join against `09-network/purchase-index.json` and ledger domain fields.
4. For unknown zones, fetch public homepages, extract outbound links, filter noise domains unless `--include-noise-domains` is set, and infer labels with confidence or ambiguity.
5. Emit `09-network/account-status-report.json` and contiguous per-account Markdown blocks.

Do not purchase, mutate zones, mutate registrations, or advance the ledger.

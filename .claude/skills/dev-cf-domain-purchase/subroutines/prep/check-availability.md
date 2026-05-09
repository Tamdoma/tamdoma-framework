---
parent_skill: dev-cf-domain-purchase
---

# Check Availability

Batch candidates through Cloudflare Registrar `POST /accounts/{account_id}/registrar/domain-check`, up to 20 names per request.

Return registrable status, reason, premium/manual flag, and pricing. Do not treat premium candidates as auto-purchasable; `--allow-premium` only annotates manual-purchase candidates.

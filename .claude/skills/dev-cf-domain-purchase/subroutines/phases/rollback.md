---
parent_skill: dev-cf-domain-purchase
---

# Rollback

Emit operator instructions for manual support-review cleanup. Do not promise a time-boxed refund and do not call a deletion endpoint.

Required message:

- Cloudflare Registrar registrations are non-refundable once complete.
- Cleanup is a manual support-review path such as transfer-out or Cloudflare support-assisted domain-letter-delete when available.
- Ledger state should remain failed until the operator records the final external outcome.

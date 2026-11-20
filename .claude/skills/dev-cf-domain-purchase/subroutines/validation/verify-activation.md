---
parent_skill: dev-cf-domain-purchase
---

# Verify Activation

`scripts/domain-ready.ts` reads `NS <domain>` once per run through the OS resolver and compares it with the zone's nameservers. It records `propagation_check` with that one `system` resolver attempt and `min_ttl_seconds` and `max_ttl_seconds` as `null`, because TTLs are not collected. A mismatch halts the site `CF_ZONE_DELEGATION_MISMATCH` with its log and state unchanged. There is no polling: rerun the command later.

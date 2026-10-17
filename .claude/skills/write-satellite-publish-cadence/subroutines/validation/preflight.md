---
name: preflight
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Preflight

Reject a missing approved-authority pool, approved-dilutor pool, ledger, persona, sitemap, weave manifest, or page file before mapping starts, and reject a config with no `drip_cadence.banned_outbound_domains` policy array. Enforce `NETWORK_ID_MISMATCH` across the config, the ledger, and both pools, and, on a 0.4.0 ledger, `CONFIG_HASH_MISMATCH` between the config and the ledger's `config_hash`. Reject `PUBLISHED_PAGE_MISSING` when a slug in a site's deployed snapshot weave manifest is absent from the live sitemap, live weave manifest, or page file. On a 0.4.0 ledger, an open update cycle refuses the run before any drafting, and apply and dry-run paths require deployed-snapshot baseline agreement for cycle members.


---
name: preflight
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Preflight

Reject missing approved-authority pool, approved-dilutor pool, banned-domain list, site-domain list, ledger, persona, sitemap, weave manifest, or page file before mapping starts. Enforce network-id agreement across ledger and pools plus authority-pool evidence-field completeness. On a 0.4.0 ledger, an open update cycle refuses the run before any drafting, and apply and dry-run paths require deployed-snapshot baseline agreement for cycle members.


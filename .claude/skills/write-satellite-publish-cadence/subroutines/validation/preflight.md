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

Reject missing approved-authority pool, approved-dilutor pool, banned-domain list, page inventory, ledger, or persona before mapping starts. Also enforce page-inventory freshness and authority-pool evidence-field completeness.


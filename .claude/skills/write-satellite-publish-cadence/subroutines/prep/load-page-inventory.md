---
name: load-page-inventory
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Load Page Inventory

Load each eligible site's page inventory with slug, title, URL, and topic tags. Hard-fail stale inventories beyond `page_inventory_freshness_threshold_days` unless the wrapper passed the explicit stale-inventory override.


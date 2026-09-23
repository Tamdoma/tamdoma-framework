---
rule_id: side-tab
category: slop-border
severity: advisory
upstream_band: P0
provenance: pbakaus/impeccable
binds_to_pass: 1
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Rule: side-tab

Thick colored left or right borders on rounded cards, callouts, or feature rows are a recognizable generated-interface tell. Rewrite with full borders, background tint, icon/number affordance, or no accent.


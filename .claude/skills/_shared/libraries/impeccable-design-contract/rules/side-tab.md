---
rule_id: side-tab
category: slop-border
severity: hard-fail
upstream_band: P0
provenance: pbakaus/impeccable
binds_to_pass: 1
pass_2_applicability: applicable
threshold:
  state: not_applicable
failure_output:
  blocks_phase: true
---

# Rule: side-tab

Thick colored left or right borders on rounded cards, callouts, or feature rows are a recognizable generated-interface tell. Rewrite with full borders, background tint, icon/number affordance, or no accent.


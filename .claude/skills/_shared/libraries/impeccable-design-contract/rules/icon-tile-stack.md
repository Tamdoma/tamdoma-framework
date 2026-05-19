---
rule_id: icon-tile-stack
category: slop-component
severity: density-capped
upstream_band: P2
provenance: pbakaus/impeccable
binds_to_pass: 1
pass_2_applicability: applicable
threshold:
  state: requires-calibration
failure_output:
  blocks_phase: false
  calibration_finding: true
---

# Rule: icon-tile-stack

Rounded-square icon tiles stacked above headings are a common generated feature-card template. This rule stays non-blocking until calibrated across framework design outputs.


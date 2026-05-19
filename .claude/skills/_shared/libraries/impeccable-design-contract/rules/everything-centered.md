---
rule_id: everything-centered
category: slop-layout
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

# Rule: everything-centered

Centering every text element creates template-like pages. This rule is non-blocking until calibrated because some landing pages legitimately use centered hero and CTA sections.


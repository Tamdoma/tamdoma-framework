---
rule_id: monotonous-spacing
category: slop-layout
severity: density-capped
upstream_band: P2
provenance: pbakaus/impeccable
binds_to_pass: 1
threshold:
  state: requires-calibration
failure_output:
  blocks_phase: false
  calibration_finding: true
---

# Rule: monotonous-spacing

Repeating one spacing value everywhere removes visual rhythm. This rule is a calibration signal until the framework has evidence for safe density caps.


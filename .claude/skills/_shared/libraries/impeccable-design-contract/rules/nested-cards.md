---
rule_id: nested-cards
category: slop-layout
severity: density-capped
upstream_band: P1
provenance: pbakaus/impeccable
binds_to_pass: 1
pass_2_applicability: applicable
threshold:
  state: requires-calibration
failure_output:
  blocks_phase: false
  calibration_finding: true
---

# Rule: nested-cards

Cards inside cards create visual noise and flatten information hierarchy. This rule remains a non-blocking calibration signal until density thresholds are proven against framework deliverables.


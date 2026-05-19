---
rule_id: overused-font
category: slop-typography
severity: hard-fail
upstream_band: P1
provenance: pbakaus/impeccable
binds_to_pass: 1
pass_2_applicability: applicable
threshold:
  state: not_applicable
failure_output:
  blocks_phase: true
---

# Rule: overused-font

Inter, Roboto, Fraunces, Geist, Plus Jakarta Sans, Space Grotesk, Arial, and similar defaults are overrepresented in generated interfaces. Use typography that gives the interface a specific voice.


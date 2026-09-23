---
rule_id: gray-on-color
category: quality-color
severity: advisory
upstream_band: P1
provenance: pbakaus/impeccable
binds_to_pass: 1
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Rule: gray-on-color

Gray text on colored backgrounds washes out quickly. Use a darker shade of the background color, white/near-white, or a token proven to meet contrast requirements.


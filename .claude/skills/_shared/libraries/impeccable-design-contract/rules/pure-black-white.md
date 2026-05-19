---
rule_id: pure-black-white
category: quality-color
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

# Rule: pure-black-white

Pure black backgrounds are harsh and usually unintentional in polished UI. Tint black toward the brand hue or surface system unless the design brief explicitly requires pure black.


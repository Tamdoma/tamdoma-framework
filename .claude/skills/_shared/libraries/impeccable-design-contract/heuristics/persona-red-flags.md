---
rule_id: persona-red-flags
category: persona-judgment
severity: advisory
upstream_band: P3
provenance: pbakaus/impeccable
binds_to_pass: 2
pass_2_applicability: applicable
threshold:
  state: not_applicable
failure_output:
  blocks_phase: false
---

# Heuristic: persona-red-flags

Pass 2 judges whether the interface choices fit the actual user, setting, and task. It flags category reflexes such as dark observability dashboards, teal healthcare defaults, and generic fintech navy when the project evidence does not support them.


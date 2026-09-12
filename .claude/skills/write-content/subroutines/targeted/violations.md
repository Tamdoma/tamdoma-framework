# Targeted Repair: Violations

A repair unit whose `repair.kind` is `violations`. `repair.items` lists the flagged violations (rule and location); `path` is the existing artifact; `spec_path` is the unit spec; `output_path` is where the corrected artifact goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the rules each flagged violation cites.
2. Fix only the violations named in `repair.items`, editing the flagged locations so they satisfy the contract.
3. Change nothing else: no rewrites of unflagged content, no reflow, no manifest updates.
4. Write the result to `output_path`.

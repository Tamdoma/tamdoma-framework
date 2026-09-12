# Targeted Repair: Failing Checks

A repair unit whose `repair.kind` is `failing_checks`. `repair.items` lists the checks the assembled page fails; `path` is the existing page file; `spec_path` is the unit spec; `output_path` is where the corrected page goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the rules each flagged check cites.
2. Fix only the checks named in `repair.items`, editing the flagged locations so they satisfy the contract.
3. Change nothing else: no rewrites of unflagged markup, no reflow, no manifest updates.
4. Write the result to `output_path`.

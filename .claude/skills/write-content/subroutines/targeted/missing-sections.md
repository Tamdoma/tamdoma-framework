# Targeted Repair: Missing Sections

A repair unit whose `repair.kind` is `missing_sections`. `repair.items` names the sections the artifact is missing; `path` is the existing artifact; `spec_path` is the unit spec; `output_path` is where the corrected artifact goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the required section set and canonical order.
2. Add only the sections named in `repair.items`, placed in the contract's canonical order and written to the same standard as the surrounding content.
3. Change nothing else: no rewrites of existing sections, no reflow, no manifest updates.
4. Write the result to `output_path`.

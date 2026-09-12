# Targeted Repair: Missing Fields

A repair unit whose `repair.kind` is `missing_fields`. `repair.items` names the fields the extracted data file is missing; `path` is the existing data file; `spec_path` is the unit spec; `output_path` is where the corrected data file goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the required field set.
2. Add only the fields named in `repair.items`, written to the same standard as the surrounding data.
3. Change nothing else: no rewrites of existing fields, no reflow, no manifest updates.
4. Write the result to `output_path`.

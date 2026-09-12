# Targeted Repair: Missing Slots

A repair unit whose `repair.kind` is `missing_slots`. `repair.items` names the slots the composition is missing; `path` is the existing composition JSON; `spec_path` is the unit spec; `output_path` is where the corrected composition goes.

1. Read the artifact at `path` and the unit spec at `spec_path`. The spec's contract defines the required slot set and canonical order.
2. Add only the slots named in `repair.items`, placed in the contract's canonical order and written to the same standard as the surrounding composition.
3. Change nothing else: no rewrites of existing sections, no reflow, no manifest updates.
4. Write the result to `output_path`.

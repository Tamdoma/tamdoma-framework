# Brief: wireframe-traceability-script

## What
Extract the section traceability gate into a real verify script with manifest as authority and multiple stems per template.

## Why
Report wireframe-traceability-gate-and-split-stems. The gate exists only in `arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`; `kit/contracts.md:127-128` allows one stem per template, which breaks SERVICE-AREA and COMBO pages.

## Done-criteria
1. `arch-create-wireframe/scripts/verify-section-traceability.ts` takes `--manifest --output --research --ia` and is the gate; the fixtures script only feeds it.
2. `manifest.yaml` is authoritative for section traceability; `kit/contracts.md` allows a list of stems per template and `finalize/section-traceability.md` invokes the script.
3. Fixtures cover a single-stem and a multi-stem template, failing on an untraceable section and passing otherwise.

# Final-shape check: geo-reads-leave-ia-plan (slot B)

All Correction 5 bullets, B G1 to G5, and C F1 to F3 are resolved, and no replay or byte-equal check (`page-identity.test.ts`, `ia-spine.test.ts` stages 5–9, `recording-driver-inputs.test.ts`) breaks outside the owned files. One stale-text defect remains from the Correction 4 rewrite:

## R1. `readiness.yaml` `proofs[].limits` still cites Correction 4's abandoned re-record route

- **Evidence:**
  - `geo-reads-leave-ia-plan/readiness.yaml:15`: `limits: baseline only; the geo refusal and the re-recorded chain are this leafs own criteria`
  - `geo-reads-leave-ia-plan/readiness.yaml:25`: `limits: holds for the recorded plans; a fresh Buffalo plan is checked again by criterion 4`
  - Both contradict Correction 5, `brief.md` Criterion 4 ("with no new model session"), and `design.md` `Exclusions` ("any new model session").
- **Smallest fix:** Update `readiness.yaml:15` to `baseline only; the stamp drop, geo refusal and restamped chain are this leaf's own criteria` and `readiness.yaml:25` to `holds for the recorded plans; the restamped Buffalo plan and re-cut scope are checked by criterion 4`.

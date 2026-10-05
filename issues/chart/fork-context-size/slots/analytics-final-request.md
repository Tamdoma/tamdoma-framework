# Final-shape check: analytics-early-install after Q38-Q40

Operator 2026-10-05, Q38: "38 - this is a manual step, the operator will always create the GA account manually, and give the measurement ID. That measurement ID is used to create the JSON object for the GTM import which is done today I believe?"
Operator 2026-10-05: "39a | 40a | challenge: look at the merge that happened on September 18th when we actually created the proper json export format."

- 39a: no phase move. The operator puts both IDs in the integrations file before page-assembly-prep. page-assembly-prep installs the site code from that file after layouts. The analytics phases stay where they are. The `execute` route gains what the declined branch needs to write `gtm-container-import.json`. Missing IDs halt page-assembly-prep naming the file and keys.
- 40a: the operator always creates the GA4 property and the GTM container by hand and supplies `G-...` and `GTM-...`.

## Evidence (A)
- D&R ran the declined branch: `analytics-apply-branch.json` (`decision: declined`, `GTM-NLHL3J49`, `G-PQEY3MD74C`), 0 API calls.
- Sept 18 merge `21a73e956` (gtm-import-boundary, #18) fixed the import format: export dialect, builtInVariable, container descriptor from `import_requirements.public_id`, Merge instruction in the guide. It changed no route or blueprint.
- `write-deliverables.md:79-84` Step 4 runs only when `mode == apply` and `decision == declined`. Blueprint `analytics-config` runs `route: plan` without `mode: apply` (`local-business-website.md:116-120`), so Step 4 is skipped. `analytics-apply-execute` has `mode: apply` but `route: execute` = `[apply/execute-api-sequence]` (`SKILL.md:171-172`), so write-deliverables and generate-desired-state are not delivered. D&R's 9-18 import file came from direct-mode `targeted` runs, not the blueprint.
- Plan-time desired state carries `__PENDING_MEASUREMENT_ID__` (D&R api-log 2026-09-09), so execute must regenerate it with the IDs (`SKILL.md:336-338`).

## Reshaped leaf (replaces 29c parts of the draft in slots/leaf-draft/analytics-early-install/)
1. No move of preflight or execute. No production-URL step. `api/resolve-target` not added. `local-business-website.md:1433` and `:1164` untouched. emdash attach points untouched.
2. The `execute` route lists what the declined branch needs to write `gtm-container-import.json` with the real IDs (at least `planning/generate-desired-state` and `output/write-deliverables`). Gate `analytics-apply-output` passes on a declined fixture.
3. Human prerequisite, owner operator: `gtm_container_public_id` and `ga4_measurement_id` in `/.spec/shared/business/integrations/google-analytics.yaml` before page-assembly-prep.
4. page-assembly-prep runs the four analytics entries (27a) right after layouts, reading the IDs from the integrations file only. A missing ID for the configured container type halts and names file and keys. Bound offer runs end as not applicable.
5. Kept: apply-config restructured for 27a, event markup rule in component-build, no preview-traffic handling (30a).
6. Leaf has no external call, so no operation proof. The held B/C proof disagreement ends.
7. The apply-elected API branch stays as is, out of this leaf.

## Ask
Check only: does this shape add a new problem, or miss something the declined execute run needs (inputs, Phase 4 steps such as goal-to-gtm or fetch-docs, `outputs.json`, the gate)? Disagreements only, with file:line evidence. "No change" is valid. Write only your output file.

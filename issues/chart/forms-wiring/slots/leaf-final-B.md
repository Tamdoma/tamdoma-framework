# Final-shape check B: forms-wiring

Draft paths are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/fw/`. Reviewed the revised contracts against F1–F8. No drafts changed and no provider calls made.

| Finding | Verdict |
|---|---|
| F1 | agree. The design uses `real-landing-noform`; the new repeat-empty case is explicitly unbound and uses the registered `real-` naming scheme. |
| F2 | Remaining disagreement below. The mutation boundary, synthetic refusal proof and downstream consumption otherwise resolve the finding. |
| F3 | agree. The prerequisite owns the non-submitting marker case and marker fixture. Both the marker design and state now depend on forms-capture-cases. |
| F4 | agree. Product criteria now describe observable behavior; named proof cases remain in the designs. |
| F5 | agree. Local validation precedes requests, remote mismatch detection follows authenticated reads, and synthetic comparisons no longer claim to prove authentication. |
| F6 | agree. Initial and reconciling runs now explicitly report unrelated drift without applying or adopting it. |
| F7 | agree. Acceptance requires the protected provider's acceptance followed by the bound redirect, and the design requires a retained Playwright trace. |
| F8 | agree for the held draft. G2 now includes a concrete protected target or new-target preparation and cleanup. The actual target and readiness records must be filled before release. |

## F2. Scope readiness read-back to the form-bearing cases

Draft: `forms-capture-cases/forms-capture-cases/brief.md:6` assigns `real-site-repeat-empty` the `zero` call budget, but `:16` requires **each** new case to record the retained form's real read-back readiness. The latter requirement was added by this correction.

Evidence: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:177-178` rejects every request under `zero`, including GET. The same function deliberately permits GET under `get-only` (`:180-182`). A real provider read-back inside repeat-empty therefore fails its required budget.

Exact change: require all three cases to record sessions, outputs and call logs, but require retained-form identity and real read-back readiness only for `real-site-first-form-status` and `real-site-form-marker`. Keep repeat-empty at zero provider requests. Do not weaken the budget or move its provider reads outside the recorded call log.

No other remaining disagreement. Settings update, EmDash forms and satellite removal remain held for the pending prerequisites in `issues/chart/forms-wiring/CHART.md:32-34`.

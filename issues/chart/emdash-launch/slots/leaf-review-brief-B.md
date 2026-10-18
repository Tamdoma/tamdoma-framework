# Slot B: leaf review, emdash-launch

Review as the implementer the two transferable drafts under `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/el/` (launch-inputs, admin-csp: ISSUE.md, brief.md, design.md, readiness.yaml, state.yaml). Binding decisions: `issues/chart/emdash-launch/forks/launch-order.md` and `forks/admin-csp.md` `## Taken`. The other three leaves (fresh-bringup, launch-recovery, d1-location) are held for grants and not drafted.

Check: can each criterion be proven with the named stages, is any criterion untestable or contradicted by code, is anything missing that an implementer would have to guess, does moving prep before `openGate` (`launch-core.ts:519` vs `:608`) break anything prep or the gate relies on, and does criterion 4 of admin-csp have a runnable local harness.

Return disagreements only as F1..Fn with path:line evidence and an exact fix. Write to `issues/chart/emdash-launch/slots/leaf-review-B.md`. Read-only. No `.env*`, skip `.spec/orchestrator`.

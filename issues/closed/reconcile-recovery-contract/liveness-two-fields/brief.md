# Brief: liveness-two-fields

## What
`classifyLiveness` in `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` becomes the single definition of a live workspace: live when `active_agent` is set or `workflow_state` is one of `phase_active`, `phase_review`, `blocked`. Root selection and the pending-handoff directory probe (`hasPendingHandoffs`) leave the decision. `awaiting_operator_resume` is not live, so a parked workspace is repaired. The hard-block diagnostic names the field and value that blocked. `admin-apply-framework-update/SKILL.md` and the hard-block instruction text cite this definition.

## Why
Today four proxies make a workspace live, including the root selection and the presence of any `.json` under the handoffs directory, which never empties. A workspace parked by the framework's own resume skill can never be reconciled, and the hard-block instruction to park and re-run is unreachable.

## Done-criteria
1. `LIVE_WORKFLOW_STATES` equals `{phase_active, phase_review, blocked}` and `classifyLiveness` reads only `active_agent` and `workflow_state`. `hasPendingHandoffs` and the root-selection input are removed from the liveness path and have no remaining callers there.
2. `bun run test:apply-framework-update-reconcile` passes and includes a fixture where a workspace in `awaiting_operator_resume` with pending handoff files and root selection set is reconciled and repaired.
3. The same runner includes fixtures where `active_agent` set, and separately `workflow_state: blocked`, halt with a diagnostic that names the blocking field and its value.
4. `admin-apply-framework-update/SKILL.md` (currently :173) and `HARD_BLOCK_INSTRUCTION` describe liveness as the two-field rule and point to `classifyLiveness`. No other liveness wording remains in the skill.

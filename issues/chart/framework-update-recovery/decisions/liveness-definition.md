# What makes a workspace live for reconciliation, and where is that defined?

## Question
`classifyLiveness` in `run-reconcile.ts:124-140` becomes the one definition, cited by `admin-apply-framework-update/SKILL.md:173` and the hard-block instruction. Root selection and the pending-handoff directory probe leave the disjunction. `awaiting_operator_resume` leaves the live set. Does `blocked` stay live? The hard-block diagnostic names the field that blocks (`active_agent` or `workflow_state` value).

### Carries
- workspace-state-parks (handed off 2026-09-12) owns `admin-create-resume-state` and `resume-state.schema.yaml`; this chart touches neither.
- skill-lane-rebuild teardown deletes the `authorized_handoffs` spawn ledger, so no handoff-disposition source exists after it lands.
- Report constraints: keep the live-workspace guard; no caller-asserted override; do not treat every non-executing state as dormant.

## Findings
See ../slots/map-merged.md F3 to F6 and ../slots/map-rebuttal-B.md.
- (both) Root selection is attention, not execution. Parked is a resting posture the framework's own skill produces.
- (both, B conceded) The handoff probe is monotonic over a never-pruned directory; `active_agent` and `workflow_state` already record dispatch.
- (A) live = `active_agent` set or `workflow_state` in `{phase_active, phase_review}`.
- (B, holds) `blocked` stays live: it names unresolved in-flight work; narrowing further trades one over-broad predicate for another.
- (B, P1) All three proxies must change together or the instruction stays unreachable.

## Resolution
Operator 2026-09-12: "3a". Liveness is defined once in `classifyLiveness`: live when `active_agent` is set or `workflow_state` is one of `phase_active`, `phase_review`, `blocked`. Root selection and the pending-handoff directory probe are removed from the disjunction. `awaiting_operator_resume` is not live and reconciliation repairs a parked workspace. SKILL.md and the hard-block instruction cite the definition, and the diagnostic names the blocking field and value. Reason: parked is a resting posture; `blocked` names unresolved in-flight work. Foreclosed: `blocked` repairable; handoff disposition via the spawn ledger (deleted by skill-lane-rebuild).

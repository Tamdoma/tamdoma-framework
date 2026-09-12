# Chart: framework-update-recovery

## Destination
A gated framework update never halts on lockfile regeneration or leaves reconciliation unreachable after a skill-family rename.

## Decisions So Far
- [lockfile policy](decisions/lockfile-policy.md): package-lock.json removed, bun.lock only; recovery is `git reset --hard <pre_merge_sha>` in the doc
- [liveness definition](decisions/liveness-definition.md): live = active_agent or workflow_state in {phase_active, phase_review, blocked}; root selection and handoff probe removed; parked is repairable
- [log guard](decisions/log-guard.md): no-mutation logs carry a distinct identity, mutation logs stay write-once
- [grouping](decisions/grouping.md): two standalone issues

## Open Decisions
None.

## Not Yet Specified
- None beyond the open decisions.

## Out Of Scope
- The third-party npm regression itself (report exclusion).
- `admin-create-resume-state` and `resume-state.schema.yaml`: owned by workspace-state-parks.
- `predicateParkedHandoffRole` reading the `authorized_handoffs` ledger that skill-lane-rebuild deletes: side finding, new intake for workspace-state-parks, not this chart.

## Territory map
See slots/map-merged.md and slots/map-rebuttal-B.md.

Handed off 2026-09-12

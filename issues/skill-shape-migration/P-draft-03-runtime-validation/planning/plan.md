# 03 Runtime Validation Planning

## User Intent Snapshot

**Requested change:** Make skill/subroutine targeting enforceable in runtime-adjacent validation.
**Outcome sought:** Handoffs, blueprints, and hooks agree on exact subroutine targets when they are used.
**Why this matters now:** Documentation and generators need validation to prevent drift.
**Constraints and exclusions:** Do not migrate skills or build the scanner in this issue.
**Decision trigger:** Approve validation work after the contract and generation changes exist.

## Scope

- Plan hook/schema validation for selected subroutine targets.
- Plan handoff and blueprint alignment checks.
- Preserve optional subroutine targeting.

## Deliverables

- Runtime validation scope.
- Regression checks for Direct Mode.
- Contract verification targets.

## Decision

Proceed with validation that enforces selected targets without requiring every invocation to select one.

## Detailed Checklist

- [ ] Validate exact selected subroutine when present.
- [ ] Preserve skill-only invocation.
- [ ] Keep validation aligned with blueprint and handoff schemas.
- [ ] Leave size scanning to issue 04.

## Acceptance Criteria

- Invalid selected targets fail validation.
- Missing subroutine remains valid for broad work.
- Validation does not introduce hidden sequencing.

## Done Means

Planning is complete when implementation can add validation while preserving Direct Mode.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.

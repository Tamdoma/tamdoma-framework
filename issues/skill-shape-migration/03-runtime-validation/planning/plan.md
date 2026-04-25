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

## Addendum Log

- Planning file restored during canonical issue-structure migration.

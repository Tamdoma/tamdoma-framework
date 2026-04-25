# 08 Remaining Skill Cleanup Planning

## User Intent Snapshot

**Requested change:** Finish remaining skill-shape cleanup after major migrations.
**Outcome sought:** No unreviewed oversized `SKILL.md` files or stale old-shape guidance remain.
**Why this matters now:** The migration needs an explicit closure pass.
**Constraints and exclusions:** Do not chase aesthetic symmetry or migrate already-compliant skills.
**Decision trigger:** Approve final cleanup after scanner and named migrations are complete.

## Scope

- Plan scanner-driven cleanup.
- Plan exception review.
- Plan stale documentation cleanup.

## Deliverables

- Remaining exception decisions.
- Final scanner baseline cleanup.
- Closure verification.

## Decision

Proceed with scanner-driven final cleanup after earlier migration issues complete.

## Detailed Checklist

- [ ] Run scanner output review.
- [ ] Resolve or justify remaining exceptions.
- [ ] Remove stale old-shape guidance.
- [ ] Run full verification.

## Acceptance Criteria

- Remaining exceptions are resolved or justified.
- Scanner baseline has no stale entries.
- The umbrella migration can close.

## Done Means

Planning is complete when implementation can perform final cleanup from scanner evidence.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.

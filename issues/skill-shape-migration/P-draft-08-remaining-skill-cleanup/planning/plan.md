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
- Plan final verification that remaining partitioned `SKILL.md` files expose Direct Mode local planning guidance.

## Deliverables

- Remaining exception decisions.
- Final scanner baseline cleanup.
- Final Direct Mode local planning cleanup for remaining partitioned skills.
- Closure verification.

## Decision

Proceed with scanner-driven final cleanup after earlier migration issues complete.

## Detailed Checklist

- [ ] Run scanner output review.
- [ ] Resolve or justify remaining exceptions.
- [ ] Remove stale old-shape guidance.
- [ ] Remove stale guidance that forces orchestrator-side Direct Mode subroutine selection.
- [ ] Verify remaining partitioned skills encourage best-fit local subroutine planning in `SKILL.md`.
- [ ] Run full verification.

## Acceptance Criteria

- Remaining exceptions are resolved or justified.
- Scanner baseline has no stale entries.
- The umbrella migration can close.
- No remaining migrated partitioned skill hides its Direct Mode subroutine discovery from `SKILL.md`.

## Done Means

Planning is complete when implementation can perform final cleanup from scanner evidence.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Final cleanup must verify remaining partitioned skills and stale docs preserve best-fit Direct Mode local planning from advertised `SKILL.md` subroutine catalogs.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Final cleanup verifies any remaining partitioned SKILL.md files reference the plural field name in their local-planning instructions; remove stale singular-field references from blueprints and docs. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.

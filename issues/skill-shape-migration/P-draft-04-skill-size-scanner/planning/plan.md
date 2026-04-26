# 04 Skill Size Scanner Planning

## User Intent Snapshot

**Requested change:** Add scanner enforcement for oversized or old-shape skill files.
**Outcome sought:** The migration has measurable exceptions and regression protection.
**Why this matters now:** Individual skill migrations need a baseline and a closure gate.
**Constraints and exclusions:** Do not migrate the large skills in this issue.
**Decision trigger:** Approve scanner work after contract and runtime expectations are clear.

## Scope

- Plan line-count and shape checks.
- Plan temporary migration exceptions.
- Plan verification output that later issues can use.
- Plan scanner checks for partitioned `SKILL.md` subroutine catalogs and Direct Mode local planning guidance.

## Deliverables

- Scanner scope.
- Exception/baseline policy.
- Verification command expectations.

## Decision

Proceed with a scanner that measures compliance and allows explicit temporary migration exceptions.

## Detailed Checklist

- [ ] Detect oversized `SKILL.md` files.
- [ ] Detect old-shape migration patterns where practical.
- [ ] Detect missing advertised subroutine catalog or Direct Mode local planning guidance when a skill has subroutines.
- [ ] Record temporary exceptions.
- [ ] Leave actual skill migrations to issues 05-08.

## Acceptance Criteria

- Scanner output identifies migration targets.
- Exceptions are explicit.
- Later issues can remove exceptions as they migrate skills.
- Scanner output helps verify migrated partitioned skills kept Direct Mode subroutine discovery visible in `SKILL.md`.

## Done Means

Planning is complete when implementation can add measurable skill-shape verification without rewriting skills.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Scanner planning should include objective shape checks for advertised subroutine catalogs and Direct Mode local planning guidance in partitioned `SKILL.md` files.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Scanner shape checks should look for SKILL.md local-planning instructions that reference the plural field name. No change to line-count behavior. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.

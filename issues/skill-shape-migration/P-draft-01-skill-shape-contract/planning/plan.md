# 01 Skill Shape Contract Planning

## User Intent Snapshot

**Requested change:** Define the durable skill-shape contract before migration work depends on it.
**Outcome sought:** A shared boundary for `SKILL.md`, subroutines, blueprints, and handoffs.
**Why this matters now:** Later enforcement and migrations need one vocabulary.
**Constraints and exclusions:** Do not migrate skills, add scanners, or change hook behavior in this issue.
**Decision trigger:** Approve the contract-definition scope before implementation.

## Scope

- Decide where the skill-shape contract belongs.
- Decide how Direct Mode and Blueprint Mode should describe optional subroutine targeting.
- Decide what later issues must enforce.

## Deliverables

- Contract scope for workflow docs.
- Direct Mode preservation requirements.
- Blueprint/subroutine ownership boundaries.

## Decision

Proceed with a contract-only issue that defines the source-of-truth boundaries used by later subissues.

## Detailed Checklist

- [ ] Define `SKILL.md` ownership.
- [ ] Define subroutine ownership.
- [ ] Define external controller ownership.
- [ ] Preserve whole-skill Direct Mode invocation.
- [ ] Leave enforcement and migrations to later issues.

## Acceptance Criteria

- Later issues can cite one contract.
- The contract does not force users to choose subroutines.
- The issue scope stays documentation/contract focused.

## Done Means

Planning is complete when the implementation phase can encode the contract without migrating skills.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- External Claude Code documentation reference recorded for implementation: `SKILL.md` is the required overview and navigation entrypoint, and Claude's public guidance recommends keeping it under 500 lines. This motivates the framework's stricter contract: universal rules remain in `SKILL.md`, while task-specific execution procedures move to exact subroutine targets.

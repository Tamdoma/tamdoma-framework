# 06 Design Skill Migrations Planning

## User Intent Snapshot

**Requested change:** Migrate the design skills after the proof-case migration.
**Outcome sought:** Bring `design-create-components` and `design-create-mockup` into the agreed skill shape.
**Why this matters now:** These are large user-facing skills that should follow the same contract once proven.
**Constraints and exclusions:** Do not migrate unrelated skills. Preserve existing design workflows.
**Decision trigger:** Approve design-skill migration after the proof case is validated.

## Scope

- Plan migration for `design-create-components`.
- Plan migration for `design-create-mockup`.
- Preserve existing design outputs and verification expectations.

## Deliverables

- Slim design skill `SKILL.md` files.
- Targeted design subroutines.
- Updated references and verification.

## Decision

Proceed with the two named design skill migrations after `dev-build-astro` proves the shape.

## Detailed Checklist

- [ ] Inventory both design skills.
- [ ] Move specific procedures into subroutines.
- [ ] Preserve output quality rules.
- [ ] Keep migration limited to named skills.

## Acceptance Criteria

- Both named design skills follow the contract.
- Existing design workflows remain intact.
- Scanner exceptions are reduced accordingly.

## Done Means

Planning is complete when implementation can migrate the named design skills only.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.

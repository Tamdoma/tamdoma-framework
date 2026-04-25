# 07 Test Meta Skill Migrations Planning

## User Intent Snapshot

**Requested change:** Migrate the test/meta skills after the design migrations.
**Outcome sought:** Bring `test-audit-technical-seo` and `meta-create-skill` into the agreed shape.
**Why this matters now:** These skills influence verification and future skill creation.
**Constraints and exclusions:** Do not migrate unrelated skills. Preserve meta-skill generation behavior.
**Decision trigger:** Approve these migrations after earlier skill migrations validate the pattern.

## Scope

- Plan migration for `test-audit-technical-seo`.
- Plan migration for `meta-create-skill`.
- Preserve testing and generation behavior.

## Deliverables

- Migrated named skill files.
- Targeted subroutines.
- Verification updates where required.

## Decision

Proceed with the named test/meta skill migrations after earlier migration issues.

## Detailed Checklist

- [ ] Inventory current obligations in both skills.
- [ ] Move specific procedures into subroutines.
- [ ] Preserve SEO audit behavior.
- [ ] Preserve skill creation behavior.
- [ ] Update scanner exceptions.

## Acceptance Criteria

- Both named skills follow the skill-shape contract.
- Existing test/meta workflows remain intact.
- Verification proves no regression in generated artifacts.

## Done Means

Planning is complete when implementation can migrate the two named skills only.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.

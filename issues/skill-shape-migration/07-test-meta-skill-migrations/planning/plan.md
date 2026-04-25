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

## Addendum Log

- Planning file restored during canonical issue-structure migration.

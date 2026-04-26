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
- Preserve Direct Mode by adding `SKILL.md` guidance for best-fit local planning across advertised audit/meta subroutines.

## Deliverables

- Migrated named skill files.
- Targeted subroutines.
- Advertised subroutine catalogs with purpose/use-when detail for Direct Mode local planning.
- Verification updates where required.

## Decision

Proceed with the named test/meta skill migrations after earlier migration issues.

## Detailed Checklist

- [ ] Inventory current obligations in both skills.
- [ ] Move specific procedures into subroutines.
- [ ] Preserve SEO audit behavior.
- [ ] Preserve skill creation behavior.
- [ ] Ensure SKILL.md local planning chooses helpful advertised audit/meta subroutine(s) (one or an ordered set) when `handoff.subroutines` is omitted or empty.
- [ ] Update scanner exceptions.

## Acceptance Criteria

- Both named skills follow the skill-shape contract.
- Existing test/meta workflows remain intact.
- Verification proves no regression in generated artifacts.
- Direct Mode workers can discover best-fit advertised audit/meta subroutine plans from `SKILL.md` without orchestrator skill-body reads.

## Done Means

Planning is complete when implementation can migrate the two named skills only.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Test/meta skill migrations must preserve Direct Mode by exposing advertised subroutine catalogs and encouraging best-fit local planning across one or multiple audit/meta subroutines.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Migrated test/meta SKILL.md local-planning instructions reference the plural field name. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.

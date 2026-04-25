# 00 Skill Shape Tracker Planning

## User Intent Snapshot

**Requested change:** Keep an umbrella control issue for the skill-shape migration.
**Outcome sought:** A reliable tracker records sequencing, dependencies, and closure criteria for the numbered subissues.
**Why this matters now:** The migration spans docs, templates, hooks, scanners, and individual skills.
**Constraints and exclusions:** Do not implement runtime behavior in the tracker. Preserve Direct Mode and the approved migration sequence.
**Decision trigger:** Approve the tracker as the coordination artifact before executing migration subissues.

## Scope

- Track migration subissues and dependency order.
- Track global guardrails for skill shape and Direct Mode.
- Track final cleanup conditions.

## Deliverables

- Umbrella README/status content.
- Numbered issue list.
- Final acceptance bar.

## Decision

Use this issue as the migration tracker and keep executable work in the numbered implementation plans.

## Detailed Checklist

- [ ] Record all numbered subissues.
- [ ] Record dependency order.
- [ ] Preserve Direct Mode guardrails.
- [ ] Keep implementation details out of the tracker.

## Acceptance Criteria

- Every subissue is represented.
- The tracker can answer which issue is next.
- The tracker does not claim implementation completion prematurely.

## Done Means

Planning is complete when the tracker role is clear and implementation can proceed from `implementation/plan.md`.

## Addendum Log

- Planning file restored during canonical issue-structure migration.

# 02 Meta Skill Enforcement Planning

## User Intent Snapshot

**Requested change:** Update meta-skills and templates so future generated artifacts follow the new skill shape.
**Outcome sought:** New skills, subroutines, and blueprints stop recreating oversized `SKILL.md` files.
**Why this matters now:** Migration work will regress if generators keep producing the old shape.
**Constraints and exclusions:** Do not migrate existing skills or add runtime hook enforcement in this issue.
**Decision trigger:** Approve generator/template enforcement after the contract issue defines the shape.

## Scope

- Plan changes to meta-skills and templates.
- Plan generation-time validation language.
- Plan blueprint guidance for optional exact subroutine targets.

## Deliverables

- Meta-skill update scope.
- Template update scope.
- Validation/checklist expectations for generated artifacts.

## Decision

Proceed with generation-time enforcement after the skill-shape contract exists.

## Detailed Checklist

- [ ] Update skill generation guidance.
- [ ] Update subroutine generation guidance.
- [ ] Update blueprint generation guidance.
- [ ] Preserve whole-skill generation for simple skills.
- [ ] Leave runtime validation to issue 03.

## Acceptance Criteria

- Future generated artifacts follow the contract.
- Templates do not force subroutines for simple skills.
- No existing skill migration is included.

## Done Means

Planning is complete when implementation can update meta-skills and templates without touching current skill migrations.

## Addendum Log

- Planning file restored during canonical issue-structure migration.

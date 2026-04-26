# 02 Meta Skill Enforcement Planning

## User Intent Snapshot

**Requested change:** Update meta-skills and templates so future generated artifacts follow the new skill shape.
**Outcome sought:** New skills, subroutines, and blueprints stop recreating oversized `SKILL.md` files, and partitioned `SKILL.md` files encourage Direct Mode best-fit subroutine planning.
**Why this matters now:** Migration work will regress if generators keep producing the old shape.
**Constraints and exclusions:** Do not migrate existing skills or add runtime hook enforcement in this issue.
**Decision trigger:** Approve generator/template enforcement after the contract issue defines the shape.

## Scope

- Plan changes to meta-skills and templates.
- Plan generation-time validation language.
- Plan blueprint guidance for optional ordered `subroutines` arrays (0..N exact targets per phase).
- Plan the generated `SKILL.md` structure for advertised subroutine catalogs and Direct Mode local planning.

## Deliverables

- Meta-skill update scope.
- Template update scope.
- Validation/checklist expectations for generated artifacts.
- `SKILL.md` template structure for Direct Mode best-fit subroutine selection from advertised subroutines: catalog rows with ID, purpose, use-when, key inputs/outputs when helpful, multi-subroutine suitability, and a Direct Mode Local Planning instruction block.

## Decision

Proceed with generation-time enforcement after the skill-shape contract exists.

## Detailed Checklist

- [ ] Update skill generation guidance.
- [ ] Update subroutine generation guidance.
- [ ] Update blueprint generation guidance.
- [ ] Update generated `SKILL.md` structure to include advertised subroutine purpose/use-when details.
- [ ] Add guidance that encourages the LLM to choose helpful advertised subroutine(s) (one or an ordered set) when `handoff.subroutines` is omitted or empty (Direct Mode or a Blueprint phase that intentionally delegates).
- [ ] Preserve whole-skill generation for simple skills.
- [ ] Leave runtime validation to issue 03.

## Acceptance Criteria

- Future generated artifacts follow the contract.
- Templates do not force subroutines for simple skills.
- Partitioned skill templates make Direct Mode local planning discoverable without requiring users to know subroutine IDs.
- No existing skill migration is included.

## Done Means

Planning is complete when implementation can update meta-skills and templates without touching current skill migrations.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Generated `SKILL.md` files must include an advertised subroutine catalog with purpose/use-when detail and guidance that encourages best-fit local subroutine planning when Direct Mode handoffs omit `subroutine`.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Non-empty = mandatory exact ordered execution; omitted/empty = delegated to SKILL.md (which may pick one or more advertised subroutines). Generator deliverables must encode the plural field name in `_template/SKILL.md`, `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint`. Blueprint generation should emit `subroutines:` (plural ordered array) per phase, not singular. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.

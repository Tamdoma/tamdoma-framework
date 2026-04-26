# 02 Meta Skill Enforcement

## Inherited Intent Snapshot

**Requested change:** Update the framework's meta-skills and templates so newly created skills, subroutines, blueprints, and phases follow the skill-shape contract by default.

**Execution outcome sought:** Future framework generation should produce slim universal `SKILL.md` files, specific subroutine files, and blueprint phases that select exact subroutines only when appropriate.

**Why this implementation matters now:** Migrating current skills is wasted effort if `meta-create-skill` and `meta-update-skill-subroutines` keep generating the old shape.

**Constraints and exclusions:** Do not rewrite existing large skills in this issue. Do not add runtime enforcement here beyond generation-time checks and templates. Do not force subroutines for simple skills.

**Complexity posture:** Prefer improving existing meta-skill contracts and templates over adding another generator.

**Execution trigger:** Execute after `01-skill-shape-contract` defines the contract.

## Scope

- Update `meta-create-skill`.
- Update `meta-update-skill-subroutines`.
- Update `meta-create-blueprint`.
- Update skill/subroutine/blueprint templates and guides these meta-skills use.
- Add generation-time validation language and checklists.

## Non-Goals

- Do not implement hook validation.
- Do not migrate existing skills.
- Do not implement line-count scanner.
- Do not change user-facing commands.

## Target Surfaces

- `.claude/skills/meta-create-skill/SKILL.md`
- `.claude/skills/meta-create-skill/kit/*`
- `.claude/skills/meta-update-skill-subroutines/SKILL.md`
- `.claude/skills/meta-update-skill-subroutines/kit/*`
- `.claude/skills/meta-update-skill-subroutines/subroutines/*`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`
- `.claude/skills/meta-create-blueprint/subroutines/detection/subroutine-scanning.md`
- `.claude/guides/creating-skills.md`
- `.claude/docs/creating-components.md`

## Required Behavior

- New skills default to a universal-rule `SKILL.md`.
- New detailed procedures go into `subroutines/[partition]/[name].md`.
- New subroutine specs declare purpose, inputs, outputs, context needs, HALT conditions, and verification.
- New blueprints can select an exact ordered `subroutines` array (1..N) for specific phases. When a phase lists subroutines, they are mandatory in the first spawn handoff and must be carried verbatim by the orchestrator.
- New blueprints can leave `subroutines` absent or empty for broad/delegated phases. SKILL.md will then local-plan or run whole-skill, same as Direct Mode.
- Meta-skills must not generate hidden internal phase orchestration inside `SKILL.md`.

## Ordered Execution Plan

1. Update `meta-create-skill` purpose/process text to generate slim `SKILL.md` plus subroutines.
2. Update `meta-create-skill` templates:
   - `skill-template.md`
   - `partitioned-skill-template.md`
   - `quickref-template.md`
   - `contracts-template.md`
   - `unit-subroutine-template.md`
3. Remove or fix duplicated `default_load` examples while touching templates.
4. Add template sections for universal rules, dispatcher table, and subroutine index.
5. Update `meta-update-skill-subroutines` spec requirements with context/load binding fields.
6. Update subroutine writer template so generated subroutines include exact execution procedure and verification.
7. Update SKILL table updater guidance so new subroutines are cataloged but not silently sequenced.
8. Update `meta-create-blueprint` to use an ordered `subroutines` array when a phase is narrower than a whole skill, and to leave the field absent for broad phases.
9. Update blueprint quickref to describe `subroutines` as a single field that is both the catalog and the execution-target list per phase: when non-empty, the orchestrator carries the array verbatim into the first spawn handoff; when omitted/empty, the spawned skill local-plans or runs whole-skill.
10. Update subroutine scanning guidance so it does not produce hidden execution order.
11. Add validation checklist items to meta-skill outputs.

## Regression Checklist

- [ ] Generated single-purpose skill can still be whole-skill only.
- [ ] Generated partitioned skill has slim universal `SKILL.md`.
- [ ] Generated subroutine has explicit inputs/outputs/HALT/verification.
- [ ] Generated blueprint can reference whole skill.
- [ ] Generated blueprint can reference an exact ordered `subroutines` array per phase.
- [ ] Templates do not imply the user must choose subroutines.

## Verification

- [ ] Run `rg -n "default_load|subroutine|Subroutines|SKILL.md" .claude/skills/meta-create-skill .claude/skills/meta-update-skill-subroutines .claude/skills/meta-create-blueprint`.
- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts selftest`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.

## Done Means

Future meta-generated framework artifacts follow the new skill shape and do not recreate the old oversized `SKILL.md` pattern.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the future-generation enforcement issue for skill-shape migration.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Generator deliverables must encode the plural field name across `_template/SKILL.md`, `meta-create-skill`, `meta-update-skill-subroutines`, and `meta-create-blueprint`. Blueprint quickref now shows a single `subroutines:` field per phase (ordered array). Subroutines listed in a phase are mandatory in the first spawn handoff (orchestrator carries verbatim, SKILL.md executes in array order); omitted/empty field triggers SKILL.md local planning or whole-skill execution — same rule for Direct Mode and Blueprint follow-up dispatches. The Codex implementation draft (`implementation/codex.md`) predates this reversal and uses singular-`subroutine` framing; the next consult-issue pass should re-evaluate. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.

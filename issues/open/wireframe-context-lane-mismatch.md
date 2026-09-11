# Seeded Issue

## Observed Behavior

`arch-create-wireframe` `unit_execution` patterns place `ia-sections.yaml`, `manifest.yaml`, and `_batch-assignments.yaml` at `context/architecture/[project]/`. The path validator's workspace context lane only accepts `context/[category]/[project]/unit-specs/[unit-id].yaml` and `_batch-assignments.yaml`. A worker following the skill literally gets its context writes blocked. The first run in the consumer project worked around it by writing through a bun script that bypassed the hooks.

## Expected Behavior

Skill output patterns and validator lanes agree. A worker that follows the skill never hits a path block.

## Where It Happened

Consumer project, phase wireframing, rounds 1 and 4. Round 5 succeeded only because the orchestrator told the worker in the handoff objective to write under `unit-specs/`.

## Reproduction Context

Run `arch-create-wireframe` with any handoff and let it write `manifest.yaml` at the skill's declared location. Recurs every run.

## Urgency

Medium. Every wireframing run needs a handoff override or a hook bypass.

## Recommended Direction

Change the skill's `unit_execution` patterns to the `unit-specs/` lane the validator already accepts, and add a fixture test that checks every skill's declared context patterns against `validate-spec-path.ts`.

## Grounding Anchors

- `.claude/hooks/validation/validate-spec-path.ts` — workspace context lane, around lines 191 to 200
- `.claude/skills/arch-create-wireframe/SKILL.md` — `unit_execution` manifest and batch patterns

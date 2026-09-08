# Seeded Issue

## Observed Behavior

`test-audit-technical-seo` `SKILL.md` lists `subroutines` as an optional entry under `inputs`. The handoff validator requires the same list at top-level `handoff.subroutines` and blocks a spawn with `phase-subroutines-not-carried` when it is placed under `inputs`. An orchestrator building the handoff from the skill's input contract gets blocked on the first attempt.

## Expected Behavior

One documented location for `subroutines`. The skill contract and the validator agree.

## Where It Happened

Consumer project, phase seo-planning, first spawn attempt.

## Reproduction Context

Build a seo-planning handoff with `inputs.subroutines` populated and `handoff.subroutines` omitted, then spawn. Blocked every time.

## Urgency

Low. One retry fixes it once the orchestrator knows, but each skill that documents `subroutines` as an input repeats the trap.

## Recommended Direction

Remove `subroutines` from skill `inputs` contracts and document it once in the handoff schema, or make the validator reject `inputs.subroutines` with a message that names the top-level key.

## Grounding Anchors

- `.claude/skills/test-audit-technical-seo/SKILL.md` — `inputs.optional` entry `subroutines`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `phase-subroutines-not-carried` check around line 245

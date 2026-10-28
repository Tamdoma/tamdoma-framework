# Design: directions-revalidation

## Binding decisions, verbatim

### Design lane (issues/chart/satellite-design-lane/forks/design-lane.md, `## Taken` and `## Taken (correction, 2026-10-27, leaf review)`; A's autopilot picks, not operator words)

**Q3 (A's pick).** check-homepage-directions' validation becomes one importable function used by the CLI gate and by design-prep. An existing directions file that fails it is handled like a missing one: design-prep emits only the network-plan unit, passing the violations and the old file as inputs so valid steering is kept, and no site units. `?? {}` is deleted. I/O errors stay errors. Reason: one validator, no silent empty steering. Rejected: existence-only acceptance, schema-only check, generic default ideas, halting without a repair unit. Dissent: none.

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: decisions Q1, Q2, Q4-Q6; locks B-frozen, B-built, B-contact.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: proof runs design-prep.ts and the gate CLI on a temporary fixture network with an old-shape and a valid directions file. No machinery.

## Leaf architecture

Owned: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` (validation extracted into an exported pure function returning validated directions or named violations; the CLI calls it), `design-prep.ts` (directions read at ~:353-387, spec `kinds` at ~:524), `subroutines/units/network-plan.md` (the planner reads the violations and old file, keeping valid steering), tests.

- Consumers: `verification-gates.json` homepage-directions-valid keeps running the CLI unchanged.
- The planner unit's id and generation come from design-attempt-identity; this leaf does not change ids. Open for the plan: if design-attempt-identity has not merged, the emitted plan handoff uses today's id; the done-criteria hold either way.
- I/O and JSON parse errors are thrown, not classified as violations.

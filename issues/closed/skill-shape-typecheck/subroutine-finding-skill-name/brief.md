# Brief: subroutine-finding-skill-name

## What
In `.claude/hooks/scripts/scan-skill-shape.ts`, `checkSubroutineInputShape` passes the `Skill` object to `makeFinding` at its two `subroutine_input_shape` call sites. Pass `skill.skill` instead, matching the other call sites. Add a test in `.claude/hooks/tests/scan-skill-shape.test.ts` asserting a `subroutine_input_shape` finding carries the skill name string.

## Why
`bun run hooks:typecheck` fails with TS2345 at lines 641 and 648. Consumer repos running the framework update see the same failure. At runtime the finding's `skill` field would hold an object instead of the skill name.

## Done-criteria
1. `bun run hooks:typecheck` exits 0.
2. `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` passes, including a case where a malformed subroutine input entry yields a finding whose `skill` equals the skill name string.
3. `bun run skills:scan` exits with the same status as before the change on the current skill tree.

## Credentials
none

# Plan: subroutine-finding-skill-name

## Decisions

- D1: In `checkSubroutineInputShape`, change both `makeFinding(skill, ...)` calls to `makeFinding(skill.skill, ...)` (lines 641 and 648). Locked by design Q1; `makeFinding` keeps its `skillName: string` signature.
- D2: Add one test, T51, after T50 in `scan-skill-shape.test.ts`. Fixture: `partitionedTree()` plus a `subroutineWithInputs()` subroutine whose `required` list contains one scalar entry (hits the malformed-entry branch, line 641) and one entry missing `type` (hits the missing-field branch, line 648). Assert every `subroutine_input_shape` finding in `report.violations` has `skill === 'dev-fixture-skill'` and `toExitCode(report) === 1`.
- D3: No other edits. `makeFinding`, `Finding`, other checks, package scripts and akrogon config stay untouched.

## Read-first

- `.claude/hooks/scripts/scan-skill-shape.ts` — `checkSubroutineInputShape` (616–655), `makeFinding` (407), `Skill` (47) and `Finding` (91) interfaces.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — helpers `run`, `partitionedTree`, `subroutineWithInputs`, `firstViolationKind`; T48–T50 as the local pattern.

## Interfaces

- `makeFinding(skillName: string, root: string, kind: FindingKind, message: string, filePath: string, line: number | null): Finding` — unchanged.
- `Finding.skill: string` — the field under assertion.

## Checklist

1. `.claude/hooks/scripts/scan-skill-shape.ts`: `makeFinding(skill,` → `makeFinding(skill.skill,` at lines 641 and 648.
2. `.claude/hooks/tests/scan-skill-shape.test.ts`: add T51 per D2.

## Acceptance criteria

1. `bun run hooks:typecheck` exits 0.
2. `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` passes, with T51 asserting the finding's `skill` equals the skill name string.
3. `bun run skills:scan` exits 0 (baseline before change: 0).

## Verification

- Run the three commands above in the worktree. `bun test` needs the `./` prefix or it runs zero tests green.
- T51 fails before the fix (finding.skill would be the Skill object) and passes after; that is the regression evidence.

## Notes

- No dependencies, no open limitations.

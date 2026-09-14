# Implementation brief: subroutine-finding-skill-name

## 1. Goal

Fix the TS2345 typecheck failure in `checkSubroutineInputShape` and cover it with a test. Plan decisions D1, D2, D3.

## 2. Acceptance criteria

1. `bun run hooks:typecheck` exits 0.
2. `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` passes, including new test T51 asserting every `subroutine_input_shape` finding's `skill` field equals the skill name string `'dev-fixture-skill'`.
3. T51 is demonstrated red before the fix and green after (fail-first evidence for the bug).
4. `bun run skills:scan` exits 0, same as baseline.

## 3. Read-first list

- `.claude/hooks/scripts/scan-skill-shape.ts` — `checkSubroutineInputShape` (lines 616–655), `makeFinding` (line 407), `Skill` interface (line 47), `Finding` interface (line 91).
- `.claude/hooks/tests/scan-skill-shape.test.ts` — helpers `run`, `partitionedTree`, `subroutineWithInputs`, `firstViolationKind`; T48–T50 (lines 654–704) are the pattern to copy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/scripts/scan-skill-shape.ts`: at lines 641 and 648, `makeFinding(skill, ...)` becomes `makeFinding(skill.skill, ...)`. Nothing else in the file changes.
- `.claude/hooks/tests/scan-skill-shape.test.ts`: add T51 immediately after T50. Fixture: `partitionedTree()` plus `.claude/skills/dev-fixture-skill/subroutines/prep/start.md` from `subroutineWithInputs()` with a `required:` list containing one scalar entry (e.g. `- just_a_string`, hits the malformed-entry branch at line 641) and one entry missing `type` (hits the missing-field branch at line 648). Assert `toExitCode(report) === 1` and every `subroutine_input_shape` finding in `report.violations` has `skill === 'dev-fixture-skill'`.

Interfaces (unchanged): `makeFinding(skillName: string, root: string, kind: FindingKind, message: string, filePath: string, line: number | null): Finding`; `Finding.skill: string`.

## 5. Do-not, reasons and exceptions

- Do not change `makeFinding`'s signature or the `Finding` type — design foreclosed widening `makeFinding` to accept `Skill`.
- Do not touch other checks, other tests, package.json scripts or akrogon config — out of leaf scope.
- Do not weaken or skip existing tests — they are the regression surface.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Reasons restated: the design locks the smallest consistent fix; anything beyond it is scope creep. Exception: a revised brief from B.

## 6. Ordered steps

1. Write T51 in `.claude/hooks/tests/scan-skill-shape.test.ts` (criterion 2). Run `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — T51 must fail (red evidence: findings currently carry the Skill object, and the file does not typecheck-run cleanly). Note: Bun runs tests without typechecking, so red shows as `finding.skill` not equal to the string.
2. Apply the two-line fix in `.claude/hooks/scripts/scan-skill-shape.ts` (criterion 1).
3. Rerun `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — all green (criterion 2).
4. Run `bun run hooks:typecheck` — exit 0 (criterion 1).
5. Run `bun run skills:scan` — exit 0 (criterion 4).

Advisory size: 2 files, under 12 turns.

## 7. Commands

Changed-test command: `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` (the `./` prefix is required; without it Bun treats the path as a name filter and runs zero tests green).

Also run: `bun run hooks:typecheck` and `bun run skills:scan`.

Resolved leaf check: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e52b2876bf3c6f714b440253c10861fed2b7ae15`.

## 8. Done-when, evidence and report

All four criteria verified with pasted command output. Red/green evidence for T51 included.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

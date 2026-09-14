# Review B: subroutine-finding-skill-name

Base: e52b2876bf3c6f714b440253c10861fed2b7ae15
Reviewed head: 8a2e68ce9

## Scope reviewed

- `.claude/hooks/scripts/scan-skill-shape.ts`: `makeFinding(skill,` → `makeFinding(skill.skill,` at lines 641 and 648 inside `checkSubroutineInputShape`.
- `.claude/hooks/tests/scan-skill-shape.test.ts`: new T51 asserting exit 1, exactly 2 `subroutine_input_shape` findings, and `finding.skill === 'dev-fixture-skill'` for each.

## Findings

None.

## Verification evidence

- Diff matches plan D1–D3 exactly; no out-of-scope edits, `makeFinding` signature and `Finding` type untouched.
- `subroutine_input_shape` is classified `blocking` (line 152), so findings land in `report.violations` — T51's filter is correct, and the fixture exercises both changed call sites (scalar entry → line 641 branch; missing `type` → line 648 branch).
- Fail-first evidence in implementation/report.md: T51 red before fix via `TypeError: a.skill.localeCompare is not a function` in `sortFindings` — confirms the runtime defect, not just the type error.
- B-rerun after implementation: `bun run hooks:typecheck` exit 0; `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` 60 pass 0 fail; `bun run skills:scan` exit 0 (baseline 0); `hooks:parity` 13 pass; `contracts:verify` ok; `hooks:selftest` 1429 pass 0 fail.
- No AREA.md files in the diff; no doc/index pointers affected.

## Verdict

ready

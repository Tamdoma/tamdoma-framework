# Implementation report: subroutine-finding-skill-name

## Changed files and reasons

- `.claude/hooks/scripts/scan-skill-shape.ts` — `checkSubroutineInputShape`: `makeFinding(skill, ...)` → `makeFinding(skill.skill, ...)` at lines 641 and 648. Fixes TS2345 (`Skill` is not `string`) and the runtime defect where `Finding.skill` held the Skill object, which crashed `sortFindings` on `a.skill.localeCompare`.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — added T51 after T50: fixture with one scalar `required` entry (malformed-entry branch) and one entry missing `type` (missing-field branch); asserts exit 1, exactly 2 `subroutine_input_shape` findings, and every `finding.skill === 'dev-fixture-skill'`.

## Tests run

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` before fix: 59 pass, 1 fail — T51 red with `TypeError: a.skill.localeCompare is not a function` at `sortFindings` (scan-skill-shape.ts:684). Fail-first evidence.
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` after fix: 60 pass, 0 fail.
- `bun run hooks:typecheck`: exit 0 (was TS2345 at lines 641, 648 before fix).
- `bun run skills:scan`: exit 0, `Summary: compliant=79 exempt=0 failures=0` — same as baseline.
- `AKROGON_BASE=e52b2876bf3c6f714b440253c10861fed2b7ae15 bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warn lines for test-audit-backlink-portfolio `outputs_written` only).
- `bun run hooks:selftest` (B full suite): 1429 pass, 0 fail across 98 files.

## Known limitations

None known.

## Unverified criteria

None.

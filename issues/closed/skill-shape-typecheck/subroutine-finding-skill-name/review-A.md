# Review A: subroutine-finding-skill-name

Base: e52b2876bf3c6f714b440253c10861fed2b7ae15
Reviewed head: 8a2e68ce9e670c984e7745cd4ec23545725b7590
Diff: 2 files changed, 18 insertions(+), 2 deletions(-)

## Findings

None.

## Verification evidence

- Diff matches plan D1–D3 exactly: `makeFinding(skill, ...)` → `makeFinding(skill.skill, ...)` at both call sites in `checkSubroutineInputShape` (lines 641, 648); T51 added after T50; no other edits.
- `makeFinding(skillName: string, ...)` signature unchanged; `Skill.skill: string` is the name field; `Finding.skill: string` now receives a string. Root cause confirmed: previously the `Skill` object was passed, so `finding.skill` held an object (TS2345, and `sortFindings` would crash on `a.skill.localeCompare`).
- T51 fixture hits both branches: scalar `required` entry (malformed-entry branch) and entry missing `type` (missing-field branch); asserts exit 1, exactly 2 `subroutine_input_shape` findings, and every `finding.skill === 'dev-fixture-skill'`. Assertions match acceptance criteria; no mock of the unit under test.
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts`: 60 pass, 0 fail.
- `bun run hooks:typecheck`: exit 0.
- `bun run skills:scan`: exit 0, `Summary: compliant=79 exempt=0 failures=0`.
- Resolved leaf check `bun run hooks:parity && bun run contracts:verify` with AKROGON_BASE: parity pass, `contracts: ok` (pre-existing warn lines on test-audit-backlink-portfolio `outputs_written` only, unrelated to diff).
- Report red/green evidence consistent with the defect: T51 red before fix (`finding.skill` was the Skill object), green after.
- No AREA.md files in the diff; no area path check required. Debate off (`debate: "no"`); no positions/rebuttal artifacts expected.

## Verdict

ready

## Merge evidence

- Rebase onto origin/main: already up to date (origin/main is ancestor of HEAD 8a2e68ce9).
- `bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (pre-existing warns on test-audit-backlink-portfolio `outputs_written` only).
- `test_changed` with AKROGON_BASE=e52b2876bf3c6f714b440253c10861fed2b7ae15: parity + contracts green.
- `bun run hooks:selftest`: 1429 pass, 0 fail across 98 files.

# Implementation report: keyword-duplicates

Base `a6f4f7379a`. Committed head `9f9fcb0f10`. Mode: delegated, one wave of two units (brief-1, brief-2). Refresh at start and before final proof: branch already on `origin/main`, no move.

## Commits

- `176d7ed131` test (planning)
- `178609b5c2` feat(arch-create-ia): refuse duplicate primary keywords across IA routes (U1, picked from worker `d7359242e5`)
- `9f9fcb0f10` docs(arch-create-ia): run the keyword duplicate check on every route before done (U2, picked from worker `eccff37eab`)

## Changed files and reasons

- `.claude/skills/write-content/scripts/map-unit-types.ts`: `IaRow.keyword` from the fifth field, `''` when absent (D2).
- `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts`: new CLI with `keywordParts` and `findKeywordDuplicates` (D1, D3-D5).
- `.claude/skills/arch-create-ia/SKILL.md`: BLOCKING "Keyword Duplicate Check" section before Return Format naming all four routes, plus a contract sentence that it is never skipped (D6).
- `.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md`: one Domain Notes bullet with the same instruction (D6).

Docs: the two markdown files above are the only affected docs. No AREA.md or human doc changed.

## Criterion proofs (all on head 9f9fcb0f10)

| Criterion | Command | Result |
|---|---|---|
| C1, C2, C4 | `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/keyword-duplicates.test.ts` | 8 pass, 0 fail. `check final-p1: 0 .../implementation/check-final-p1-1794529514680-2081169.log` |
| C3 | `grep -n check-keyword-duplicates` on SKILL.md and apply-change.md | both files match. `check final-c3-grep: 0 .../check-final-c3-grep-1794529514815-2081465.log` |
| C5 | P1 above (hooks selftest runner and flags, file under `./.claude/hooks/tests`, not path-ignored) plus `git diff --exit-code a6f4f7379a -- package.json` | unchanged. `check final-c5-package: 0 .../check-final-c5-package-1794529514948-2081527.log` |

Other runs:
- Lane after U1 pick: keyword-duplicates + map-unit-types tests, 19 pass. `check lane-after-u1: 0 .../check-lane-after-u1-1794529505038-2079938.log`
- `bun run hooks:typecheck`: `check final-hooks-typecheck: 0 .../check-final-hooks-typecheck-1794529518464-2081612.log`
- `akrogon verify` on `9f9fcb0f10`: `verify leaf 9f9fcb0f100aa23cb6b68912ffd24867287dac0b: green` (23 s).

Worker returns folded in:
- U1: `u1-criteria` 0, `u1-map-unit-types` 0, `u1-skills-typecheck` 0, plus a direct `tsc --strict` of the new file, exit 0.
- U2: `u2-skills-scan` 0 (96 compliant, 0 failures), `u2-sections-scan` 0.

## Known limitations

- `skills:typecheck` uses a fixed file list that includes neither changed `.ts` file. U1 checked the new file with a direct `tsc --strict` run instead.
- The limits from plan N2 and N3 still hold. The spine fixture yields zero rows. Leading-pipe tables and operator hand edits are not checked. A single-language keyword containing " / " is split.
- The design notes that the blocking change waits on the operator's answer to row N4 (plan N4). Recorded for review.

## Unverified criteria

None.

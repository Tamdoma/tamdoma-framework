# Brief 1: keyword duplicate check (code)

## 1. Goal

Add a CLI that refuses an IA file in which two distinct routes hold the same normalized primary keyword, naming the phrase and both routes. Plan decisions D1, D2, D3, D4, D5.

## 2. Numbered acceptance criteria

1. `IaRow` in `.claude/skills/write-content/scripts/map-unit-types.ts` gains `keyword: string`, set by `parseIaRows` to the fifth pipe field (`fields[4] ?? ''`). Nothing else in that file changes. `mapRows` keeps building `MappedPage` field by field, so the printed YAML is unchanged (D2).
2. New file `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` (D1):
   - imports `parseIaRows` and `type IaRow` from `../../write-content/scripts/map-unit-types`, `decodeHtml` from `../../../../shared/html-entities`, `resolveRepoPathField` from `../../_shared/libraries/repo-paths`.
   - exports `keywordParts(cell: string): string[]` (D3), in this order: `decodeHtml`, `.normalize('NFC')`, `.toLowerCase()`, `.replace(/\s+/g, ' ').trim()`, `.split(' / ')`, per part strip surrounding quote characters `/^["'“”„‘’]+|["'“”„‘’]+$/g` then trim, drop parts equal to `''` or `-`.
   - exports `findKeywordDuplicates(rows: readonly IaRow[]): KeywordDuplicate[]` with `type KeywordDuplicate = { phrase: string; routes: string[] }` (D4): group each phrase to a `Set` of `row.route`; a phrase with two or more distinct routes is a duplicate. The same route listed twice is one claim.
   - `if (import.meta.main)` CLI (D5): `bun check-keyword-duplicates.ts <ia_path>`. Missing argument: usage on stderr, exit 2. Read the file with `readFileSync(resolveRepoPathField(iaArg), 'utf8')` (a missing file throws, no extra guard). Clean: no output, exit 0. Duplicates: one stderr line per phrase `KEYWORD_DUPLICATE "<phrase>" | <route> | <route>...`, exit 1.
   - Every variable, return and collection strictly typed. No `any`/`unknown`.
3. The planned test `.claude/hooks/tests/keyword-duplicates.test.ts` (already committed, 8 cases) passes. You do not write or edit tests.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/write-content/scripts/map-unit-types.ts` (pattern to copy: its `import.meta.main` block, usage line, `resolveRepoPathField` use)
- `shared/html-entities.ts` (`decodeHtml`)
- `.claude/hooks/tests/keyword-duplicates.test.ts` (the contract)

## 4. Change list and needed interfaces

- Edit `.claude/skills/write-content/scripts/map-unit-types.ts`: two lines (type and the `rows.push`).
- Create `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` (about 35 lines). Leave the existing `.gitkeep` in that folder alone.

Owned paths: those two files only. Shared test resource: none (tests write their own temp IA files). Prerequisites: none. Wave 1 with brief 2 (route text, disjoint paths).

## 5. Do-not, reasons and exceptions

- Do not write a second IA parser or change `parseIaRows` row selection. Reason: the design locks reuse of its row set. Exception: none.
- Do not add diacritic folding, stemming, plural folding or a page-type word list. Reason: rejected in the locked design (intent overlap stays with the producer rule). Exception: none.
- Do not add a package script, dependency, or edit `package.json`. Reason: criterion 5 forbids a new script. Exception: none.
- Do not touch SKILL.md or subroutine markdown. Reason: brief 2 owns them. Exception: none.
- Do not write or edit any test. Reason: tests are locked after planning. Exception: return a mismatch with evidence if a planned test looks wrong.
- Do not add try/catch, fallbacks or comments on unchanged code. Reason: repo rules. Exception: none.

Restated: one parser, no folding, no package changes, markdown is brief 2's, tests are locked (mismatch instead), no fallbacks. Any scope or interface change returns a mismatch to A; a revised brief from A is the only exception.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (needs `flock "$(git rev-parse --git-path akrogon-install.lock)"` prefix).
2. Edit `map-unit-types.ts` (criterion 1).
3. Create `check-keyword-duplicates.ts` (criterion 2).
4. Run the commands in section 7; all green.
5. Commit both files in one commit. Message: `feat(arch-create-ia): refuse duplicate primary keywords across IA routes`. Do NOT add any Co-Authored-By line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u1-criteria -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/keyword-duplicates.test.ts`
- `akrogon run-check --name u1-map-unit-types -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/map-unit-types.test.ts`
- `akrogon run-check --name u1-skills-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

All three commands exit 0; cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

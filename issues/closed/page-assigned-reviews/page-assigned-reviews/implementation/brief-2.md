# Brief 2: leave carried reviews out of the proper-noun scan (U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-assigned-reviews-u2`, created detached at `ba73ef263`. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-assigned-reviews/page-assigned-reviews/plan.md` (D7-D9).

## 1. Goal

`check-writing-pages.ts` leaves each carried review quote and reviewer text of the page's own spec (`inputs.reviews`) out of the proper-noun scan, so a page whose only names sit in carried text needs no evidence records, while the same surface elsewhere still fails. Decisions D7-D9.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts` passes, including the "carried page reviews" block (3 cases) and every existing landing and manifest case. Planned and committed; you never edit it. If it is wrong, return a mismatch.
2. `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` still passes unchanged (it calls `validateProperNounSources` with an empty `specIndex` map, line ~1451).

## 3. Read-first list

- `.claude/skills/test-verify/scripts/proper-noun-core.ts` (`ProperNounSpec`, `extractCandidatesFromMarkdown`, `validateProperNounSources`, `requiresProperNounEvidence`, `isAuthoredInScope`, `normalizeRelpath`).
- `.claude/skills/test-verify/scripts/check-writing-pages.ts` (`readSpec`, `manifestFindings`, `LANDING_SPEC_INDEX`, `WritingPagesInputError`).
- `.claude/hooks/tests/check-writing-pages.test.ts` last describe block "carried page reviews".
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/test-verify/scripts/proper-noun-core.ts`, `.claude/skills/test-verify/scripts/check-writing-pages.ts`. Nothing must land first. No shared test resource.

- D7: `ProperNounSpec` becomes `{ content_origin: 'authored' | 'preserved' | 'unknown'; carried: readonly string[] }`. `requiresProperNounEvidence` and `validateProperNounSources` keep their signatures; they look up the page's carried strings from `specIndex` by the same relpath key `isAuthoredInScope` uses (no entry: `[]`). `extractCandidatesFromMarkdown(filePath, carried: readonly string[])` takes them as a required argument. `LANDING_SPEC_INDEX` entries get `carried: []` (landing lane unchanged).
- D8: before `extractMarkdownBody`, replace every occurrence of each non-empty carried string, exact bytes, longest first, with the same number of spaces (`' '.repeat(s.length)`), so line numbers and paragraph breaks stay. Carried strings hold no newline.
- D9: `readSpec` parses `inputs.reviews` once. Absent key: `carried: []` (page scanned whole). Present: must be an array of `{reviewer, stars, quote, source}` with string `reviewer`, `quote`, `source` (and numeric `stars`), else `throw new WritingPagesInputError('inputs.reviews', specPath, '<detail>')` (exit 2). `WritingSpec` gains `carried: string[]` = each row's quote and reviewer. `manifestFindings` puts it into the `specIndex` entry.

A probe of exactly this shape ran 43/43 green at planning; three deliberate breaks (no removal, surface-keyed allow, stripping all quoted text when the key is absent) each turned the block red.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture: planned tests are A's. Exception: none; return a mismatch.
- Do not change the landing branch's behaviour or the `client-voice-spine` caller: design says the landing lane is unchanged and consumers keep passing.
- Do not build a surface-keyed allowlist from the quotes: it would pass the same name elsewhere on the page (design point 5).
- Do not touch `write-content/*`, `writer-brief.md` or `write-review-copy/*`: other units own them.
- Never run any `git stash` subcommand: all worktrees share one stash. Set work aside with a WIP commit, then before returning `git reset --soft ba73ef263` and make one commit.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A.

Reasons and exceptions restated: tests belong to A (mismatch only); landing and consumers stay unchanged by design; a surface allowlist breaks the locked outside-surface rule; other paths belong to other units; the stash is shared; scope changes need A's revised brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `proper-noun-core.ts` (D7, D8) and `check-writing-pages.ts` (D7, D9) (criterion 1).
3. Run the section 7 commands until green (criteria 1, 2).
4. One commit, message `feat(test-verify): leave carried page reviews out of the proper-noun scan`. No co-author line.

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u2-checker -- bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts`
- `akrogon run-check --name u2-spine -- bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts`
- `akrogon run-check --name u2-typecheck -- sh -c 'bun run skills:typecheck && bun run hooks:typecheck'`
- `akrogon run-check --name u2-lint -- bunx biome lint .claude/skills/test-verify/scripts/proper-noun-core.ts .claude/skills/test-verify/scripts/check-writing-pages.ts`

## 8. Done-when, evidence and report

Done when all four commands exit 0 and one commit is made. Cite each `check <label>: <exit> <path>` line. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

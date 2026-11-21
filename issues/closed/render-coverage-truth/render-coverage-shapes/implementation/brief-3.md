# Sub-brief 3: word-stream matching in render coverage (plan U3, D11)

## 1. Goal

`coverage-core.ts` gains a render-only word-stream fallback: after `matchSentence` returns `MISSING`, an eligible paragraph still matches when its letter/digit stream (with digit-flanked `.`/`,` kept) appears contiguously in the page's stream. Plan decision D11; lock #771 D3 + correction Q2. The mockup gate's `matcher.ts` stays untouched.

## 2. Acceptance criteria

- `runCoverage` computes `corpusWords = wordStream(corpus.normalized_text)` once per page and calls a local `matchParagraph(paragraph, corpus, corpusWords)` instead of `matchSentence`.
- `matchParagraph`: shared `matchSentence` first; on `MISSING` only, apply the stream fallback.
- `wordStream(text)`: first remove every `.` or `,` NOT flanked by a digit on both sides, then drop every character that is not a Unicode letter or digit (`\p{L}\p{N}`). Applied to data and page alike.
- Eligibility: ≥2 whitespace-separated tokens of the normalized text holding a letter or digit, AND ≥`MIN_PROSE_CHARS` (12) letters and digits — punctuation kept in the stream does not count toward the floor.
- Match is a contiguous substring of the paired page's stream (`corpusWords.includes(words)`).
- `Harrison plumbers` (2 words, 16 letters) removed from a page stays MISSING — the fallback must not resurrect dropped text; swapped/reordered words stay MISSING.
- `25,5 cm` vs `255 cm` stays MISSING (digit-flanked `,` kept); `Price 1234,56` vs glued `Price1234,56` stays MISSING (11 stream chars < 12 floor).

## 3. Read-first list

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` — the file you edit
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{matcher,normalizer,types}.ts` — shared `matchSentence`, `normalizeText`, `MIN_PROSE_CHARS`, `MatchVerdict`, `MockupCorpus` (imports only; do not edit)
- Reference: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` — same change but WITHOUT the digit-flanked keep (correction Q2); copy its shape then apply the correction below
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` only.

- New imports: `MIN_PROSE_CHARS` from normalizer; `MatchVerdict`, `MockupCorpus` types; `WriterParagraph` from `./types`.
- Correction Q2 (differs from Buffalo): `wordStream` = strip `.`/`,` not digit-flanked first, then `[^\p{L}\p{N}]+` removal on the rest — i.e. the stream keeps Unicode letters, digits, and `.`/`,` whose immediate neighbors are digits. The eligibility count = `words.replace(/[^\p{L}\p{N}]/gu, '').length >= MIN_PROSE_CHARS`.
- Keep Buffalo's explanatory comment spirit, extended to mention digit-flanked punctuation.

Chunk prerequisites: none (same wave as U1/U2; disjoint paths). Shared test resources: none. Worker worktree commit: `223d5281b84c2a381e05bf6c74c9c77dad23431d`.

## 5. Do-not, reasons and exceptions

- Do not edit `matcher.ts`, `normalizer.ts`, `data-extractor.ts`, `route-pairing.ts`, `INDEX.md`, fixtures, or test files — other units own them or they must stay byte-identical to base; a planned test red after your change is a mismatch returned to A.
- Do not apply the stream to the mockup gate or to skipped/typed-below-floor paths `matchSentence` already resolves (only `MISSING` verdicts reach the fallback — a `SKIPPED:` verdict never re-matches).
- Never run any `git stash` subcommand — all worktrees share one stash and a pop can lift a sibling's edit. To check base behavior use a second worktree of the base. To set work aside, commit it, then `git reset --soft 223d5281b84c2a381e05bf6c74c9c77dad23431d` before making your final single commit.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

Reasons restated: markup splits one data line across elements and redraws punctuation; the stream decides presence by letters/digits in reading order, while dropped/reordered words and decimal shifts still miss.

## 6. Ordered steps

1. Read `coverage-core.ts` and the Buffalo reference.
2. Apply the change with correction Q2 (criteria 1-5).
3. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
4. Run section-7 commands; record results.
5. Commit only `coverage-core.ts` as one commit; return the commit id.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-word-stream-drop` — expect PASS (all five routes fail with missing 1 each).
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures` — report the full list honestly; `pass-word-stream-match` may still fail until U2 lands (list-marker strip / Label-body pair / crumb shapes are extractor-side), `pass-verbatim-status-mirror` and unclassified fixtures need U1/U2.

## 8. Done-when, evidence and report

`coverage-core.ts` carries the corrected stream fallback, section-7 commands run with results recorded, one commit holds the diff. Report commit id, files changed, test output (kept via `akrogon run-check --name <label> -- <cmd>` citing its `check <label>: <exit> <path>` line), limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

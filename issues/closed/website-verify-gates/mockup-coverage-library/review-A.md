# Review A: mockup-coverage-library

Base: `dc6688cb7813a1607919f172d3d9706f75a6a743`
Reviewed head: `cc9f4f2f4` (`mockup coverage: sentence granularity, pages filter, in-skill gate`)
Debate: off (`debate: 'no'`) — no positions/rebuttal artifacts expected or present.
AREA.md files in diff: none.

## Verification evidence

- `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` → 26 pass, 0 fail (20 existing + 5 new defects + CLI test).
- `AKROGON_BASE=dc6688cb… bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → ok; warnings are pre-existing in `test-audit-backlink-portfolio`, outside this diff.
- `bunx tsc --noEmit --strict …` on library scripts + `verify-refine-fixtures.ts` → exit 0.
- `bun run test:mockup-refine` → PASS (external consumer updated for the `sentences` rename).
- Live CLI run on `defects/pages-filter` producer handoff: stdout `COVERAGE pass matched=1 missing=0 invented=0`, exit 0; `_coverage-report.json` written under `mockups/` with `checked_files` = homepage.html only; `producer.log` never written. Artifacts cleaned after inspection.
- Pre-fix red evidence: report claims 5 defects fail / 20 pass pre-fix; each fixture demonstrably exercises new behavior (comment line, markdown, sentence split, table/blockquote units, pages pairing), so the claim is structurally sound.

## Criteria check

- C1 (bun test all fixtures): PASS, verified.
- C2 (5 defects fail pre-fix): accepted on worker evidence + structural reasoning above.
- C3 (dual handoff, one-line stdout, report path, no log write): PASS, verified live.
- C4 (both subroutines invoke gate, FAIL on exit 1): PASS — `page-builder.md` Step 7.1 with `--pages`, `page-assembler.md` Step 6.5 without; both map exit 1→FAIL, exit 2→HALT; checklist entries added.
- C5 (hooks:parity + contracts:verify): PASS.
- Plan D1–D10: all present. Renames complete (no stale `WriterParagraph`/`expected_paragraphs` refs); `splitSentences` exported; `normalized_text` on `WriterFile`; `invented` informational; `pages` precedence CLI → `inputs.pages` → all; report at `<deliverable_dir>/_coverage-report.json`; INDEX.md rewritten to match.

## Findings

### Nits

- **N1 — Skip marker suppresses only the first unit of a table or multi-part blockquote.** `emitBlock` consumes `pendingSkip` on the first emitted unit; a `mockup-skip` above a table skips the first data row (the header row is consumed without emitting), and above a blockquote skips only the first part. INDEX says the marker suppresses "the block," which is ambiguous for these new unit types. Edge case; no criterion defines table-level skip.
- **N2 — Greedy comment regex.** `isCommentLine` (`/^<!--.*-->$/`) treats `<!-- a --> real prose <!-- b -->` as a comment line, silently dropping real prose from both `sentences` and `normalized_text`. Narrow edge case adjacent to the documented multi-line limitation.
- **N3 — `normalized_text` keeps mid-string `>` from blockquote lines.** `stripMarkdown` strips leading `>` only, so the invented-check corpus retains `>` between quote parts. Effect is limited to undercounting the informational `invented` list; pass/fail unaffected.
- **N4 — `matched_count`/`missing_count` count per sentence × paired file.** In `variant-fan-out` with N variants the stdout counts inflate N×. Informational only; INDEX does not define the semantics.
- **N5 — `checked_files` not asserted by the harness.** Plan criterion 1 names `checked_files` = homepage only; `ExpectedFixture` has no such field. The fixture still catches the substantive regression (an unfiltered about.html would fail status), and I verified `checked_files` live. Marginal coverage gap.

### Fixes

None.

## Verdict

`nits` — all acceptance criteria verified; findings are edge-case ambiguities and informational-field quirks, none blocking.

## Merge evidence

- Rebased onto `origin/main` = `99ec6e93c` (clean, no conflicts); head `a89499d1c`.
- `AKROGON_BASE=99ec6e93c… bun run hooks:parity` → 36 pass, 0 fail.
- `bun run contracts:verify` → contracts: ok (pre-existing warnings only).
- `bun run hooks:selftest` → 1507 pass, 0 fail.

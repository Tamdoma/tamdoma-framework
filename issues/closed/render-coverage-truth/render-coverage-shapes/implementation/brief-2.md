# Sub-brief 2: classification and paragraph building (plan U2, D2-D10)

## 1. Goal

`data-extractor.ts` gains the locked classification rules and paragraph-building changes: `home` secondary prose, root `content` copy, link-value leaves, SectionImage `width`/`height`/`candidates[]`, typed-table header rows, action ids, ordered-list marker strip, `Label: body` pairs on prose paragraphs, and typed blank-line splitting. Plan decisions D2-D10; locks #770 D1, #771 D1/D2/D4 + corrections, #766 pick 1a, #774 D2.

## 2. Acceptance criteria

- `SECONDARY_PROSE_KEYS` contains `home`; archetype files (`404`, `thank-you`, etc.) classify `home` as copy.
- `scope.path === 'content'` (root) classifies copy → `copyStrings` (markdown path), keeping the `isContentReference` sibling check.
- A string leaf the vocabulary does not classify, whose whole value matches `/^(#|\/|tel:|mailto:|https?:)\S*$/`, is `link`.
- `width`/`height` join `SECTION_IMAGE_KEYS`; `candidates[].` joins `treatment.` under the image-relative asset check.
- `blocks[].headers[]`/`blocks[].columns[]` match `TABLE_HEADER_PATH` → structure.
- In a bound entry, a string leaf whose field name is `action` or ends in `Action` and whose whole value matches `^[a-z0-9]+([_-][a-z0-9]+)*$` is `structure` — placed after vocabulary/link rules, before the bound-entry copy default. `Buy` (uppercase) is NOT an id, stays copy.
- `toTypedParagraph` strips `^\d+[.)]\s+` line-wise after the heading strip.
- Prose paragraphs from `extractParagraphsFromLines` carry `pair` via `withLabelBodyPair`.
- `buildParagraphs` splits each typed copy value at blank lines (after `stripHtmlComments`, CRLF→LF); each non-empty part is its own typed paragraph with a unique id, each reusing the typed normalization path. A comment-internal blank line does not split (comment stripped to a space first).

## 3. Read-first list

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — the file you edit
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/paragraph-splitter.ts` and `types.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts` — `WriterParagraph.pair`
- Reference: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — same file with most of these hunks applied; copy its shape, then add the action-id rule and the typed blank-line split which Buffalo lacks
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` only.

- `classifyLeaf` gains a `value: string | number` param; `emitLeaf` passes the leaf value (Buffalo does exactly this).
- Order inside `classifyLeaf` (match Buffalo): root-`content` copy after page-envelope; `BLOCK_SHAPE_PATH || TABLE_HEADER_PATH` structure; image `treatment.`/`candidates[].`/`SECTION_IMAGE_KEYS` asset; vocabulary role; `LINK_VALUE_PATTERN` → link; bound-entry branch gains the action-id structure rule before `return 'copy'`; archetype secondary prose; unclassified.
- `buildParagraphs`: `lines` → `extractParagraphsFromLines(lines, file).map(withLabelBodyPair)`; typed loop splits each value on `/\r\n/g→\n` then blank lines (`\n\s*\n`), each part gets `lineOffset + index + 1` through `toTypedParagraph`.
- Constants: `SECONDARY_PROSE_KEYS` += `home`; `SECTION_IMAGE_KEYS` += `width`,`height`; new `LINK_VALUE_PATTERN`, `TABLE_HEADER_PATH` (Buffalo), `ACTION_ID_PATTERN = /^[a-z0-9]+([_-][a-z0-9]+)*$/` (name per your judgment).

Chunk prerequisites: none (same wave as U1/U3; disjoint paths). Shared test resources: none. Worker worktree commit: `223d5281b84c2a381e05bf6c74c9c77dad23431d`.

## 5. Do-not, reasons and exceptions

- Do not edit `route-pairing.ts`, `coverage-core.ts`, `INDEX.md`, fixtures, or test files — U1/U3/U4 own them; a planned test that stays red after your change is a mismatch returned to A.
- Do not touch `mockup-paragraph-coverage` or `paragraph-splitter.ts`.
- Do not classify `action` ids in unbound sections — the bound-entry gate is the contract (unbound stays unclassified, fixture asserts it).
- Never run any `git stash` subcommand — all worktrees share one stash and a pop can lift a sibling's edit. To check base behavior use a second worktree of the base. To set work aside, commit it, then `git reset --soft 223d5281b84c2a381e05bf6c74c9c77dad23431d` before making your final single commit.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.

Reasons restated: false unclassified/missing findings block `development-render-verify` (`repairs: []` gate); the bound gate and value-shape rules keep real labels checked while hrefs, ids and structure are not copy.

## 6. Ordered steps

1. Read `data-extractor.ts`, then the Buffalo version; diff them.
2. Apply classification hunks (criteria 1-6).
3. Apply paragraph-building hunks (criteria 7-9).
4. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
5. Run section-7 commands; record results.
6. Commit only `data-extractor.ts` as one commit; return the commit id.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-secondary-content-drop` — expect PASS (expected-fail assertion met: missing 1).
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-noncopy-removal` — expect PASS (missing 2, not 6).
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/fail-action-ids` — expect PASS (missing 1+1, unclassified 1).
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-typed-blank-split` and `.../fail-typed-blank-split` — expect PASS.
- `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures` — expect every fixture except `pass-verbatim-status-mirror` (needs U1, may be pending) to PASS; also `fail-word-stream-drop` may still show wrong missing until U3 lands (stream lanes already miss today — count should stay as expected). Report each result honestly.
- `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts` — the verbatim test asserts zero unclassified; its pairing half may still halt until U1 lands. Report what you see.

## 8. Done-when, evidence and report

`data-extractor.ts` carries all criteria, section-7 commands run with results recorded, one commit holds the diff. Report commit id, files changed, test output (kept via `akrogon run-check --name <label> -- <cmd>` citing its `check <label>: <exit> <path>` line), limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

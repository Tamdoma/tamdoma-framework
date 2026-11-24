# Plan: render-coverage-inline-html

## Summary

Route render coverage's data-side paragraph text through the same HTML-to-text function the rendered side uses, so inline HTML tags and entities in data strings compare equal to their rendered text. One shared export from `mockup-extractor.ts`, applied in `data-extractor.ts` per paragraph after the existing splitting. New pass fixture proves the fix.

Run shape: serial-solo (one unit, implemented by A, no workers).

## Decisions

- **D1** — One exported function `extractHtmlText(raw: string): string` in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`: `parse(raw)` → remove `script, style, noscript, template` nodes → `structuredText` → `decodeHtml`. `extractMockupCorpus` calls it on the comment-pre-stripped file text; byte-identical behavior for the mockup side (it does these four ops today, inline). Answers the design's open question: `stripHtmlComments` is **not** redundant — verified `parse().structuredText` does drop comments, but `stripHtmlComments` still runs before splitting where it turns multi-line comments into space and produces the empty lines that flush paragraph buffers; it stays for its splitting effect.
- **D2** — In `data-extractor.ts` `buildParagraphs`, the prose path converts each extracted paragraph after `extractParagraphsFromLines`: `paragraph.splitter` output is mapped `text → extractHtmlText(text)`, `normalized → normalizeText(text)`, `pair → labelBodyPair(text)` (replaces `withLabelBodyPair`); paragraphs empty after conversion are dropped. Splitting inputs unchanged: `stripHtmlComments` + `stripInlineMarkdown` still run on the raw content before line splitting. `pair` now computes on attribute-free text (a `title="Note: x"`-style attribute can no longer fabricate a label/body pair).
- **D3** — In `toTypedParagraph`, keep the existing per-line comment/markdown/heading-marker handling and join; apply `extractHtmlText` once to the joined text, then `normalizeText` and `labelBodyPair` on the converted text. Blank-line splitting of typed values unchanged.
- **D4** — New fixture `render-paragraph-coverage/kit/fixtures/pass-inline-html/`, modeled on `pass-data-comments-emphasis` (`.page-bindings.json`, `composition-maps/templates/home.json`, `project/src/data/pages/home.json`, `project/dist/index.html`, `expected.json` `{"status":"pass","checked_routes":["/"],"skipped_paragraphs":0}`). Data strings cover both extraction paths: a `content` field (prose path) with the `tel` link, a `heading` typed value (typed path) with the `num` span, `Tom &amp; Jerry`, `Arrives in < 5 minutes`, and a two-paragraph split guard where each half renders in a different `<p>`. `dist/index.html` renders the same text with the markup real and `&lt;`/`&amp;` escaped as a real build emits them.
- **D5** — `INDEX.md` algorithm step 5 is updated: prose paragraphs and typed parts are converted to rendered text by the shared `extractHtmlText` after splitting (inline tags dropped, entities decoded). One-line change; `test-verify/subroutines/verify/render-coverage.md` names only the runner command and report codes — unaffected.

Notes for review:
- Design wins over brief where they touch: the conversion is applied post-split per the design correction of 2026-11-22.
- Stated limit kept, no case added: `"a<b then text"` (a `<` followed by a letter with no closing `>`) loses the rest under node-html-parser 6.1.13 — confirmed live 2026-11-22 (`"a<b then text"` → `"a"`).
- Verified live on this checkout (node-html-parser 6.1.13): tel link, num span, `&amp;`, `Arrives in < 5 minutes` all convert to their rendered text; `<!-- -->` comments drop; `**`/`_` pass through untouched (markdown stripping keeps its job).

## Read-first paths

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — `buildParagraphs`, `toTypedParagraph`, `labelBodyPair`, `stripHtmlComments`, `stripInlineMarkdown`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/paragraph-splitter.ts` — splitting contract that must stay unchanged
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` — rendered-side text path and new export home
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts` — `normalizeText`, `MIN_PROSE_CHARS`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` — what `text`/`normalized`/`pair` drive
- `shared/html-entities.ts` — `decodeHtml` (unchanged; partial named-entity table per design exclusion)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` — fixture runner and `expected.json` keys
- `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-data-comments-emphasis/` — fixture shape template
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — algorithm doc updated by D5

## Needed interfaces

- `extractHtmlText(raw: string): string` exported from `mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` (new).
- `verify-fixtures.ts --fixtures-root <dir>` already exists for scoped fixture runs; `bun run validators:verify-render-coverage-fixtures` and `bun run validators:verify-mockup-coverage-fixtures` exist in `package.json`.

## Checklist

### Wave 1 (serial-solo, slot A implements)

**U1 — fixture + shared text function + data-side wiring**
- Owns: `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-inline-html/` (new), `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts`, `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`, `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`
- Shared test resource: none
- Steps:
  1. Commit the fixture alone (test commit; it is red on pre-change code — recorded under C1 below).
  2. Export `extractHtmlText` in `mockup-extractor.ts`; refactor `extractMockupCorpus` to call it.
  3. Wire `data-extractor.ts` per D2/D3.
  4. Update `INDEX.md` step 5 per D5.
  5. Run proofs C1–C3.

Docs affected: `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` (step 5, one line). No agent files, no other human docs affected — `test-verify/subroutines/verify/render-coverage.md` references only the runner command and report codes.

## Done-criterion proofs

All commands run through `akrogon run-check --name <label> -- <cmd>` from the worktree root.

### C1 — fixture reports none of the three missing (brief criterion 1)

- Observation: `pass-inline-html` reports `status pass` with 0 missing for the tel link, `num` span and `Tom &amp; Jerry` strings on post-change code; the same fixture on pre-change code reports them `MISSING`.
- Product failure caught: data strings carrying inline HTML falsely fail the blocking census (seed #815, 6 missing paragraphs on Buffalo `/`).
- Command: `bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts --fixtures-root <tmp-root>` where `<tmp-root>` holds only the new fixture (the runner discovers fixtures recursively).
- Red evidence (pre-change code, recorded below): the fixture run fails with `expected status pass, got fail` and `missing_count` for `/`.
- Also red for criterion 1's second half is the same run at the test commit, before product code.
- Size: seconds. Rerun trigger: any edit to `data-extractor.ts`, `mockup-extractor.ts`, `paragraph-splitter.ts`, `normalizer.ts`, `shared/html-entities.ts`, or the fixture.

### C2 — `Arrives in < 5 minutes` matches (brief criterion 2)

- Observation: the data string containing a literal `<` (not followed by a letter) round-trips through `extractHtmlText` unchanged and matches its rendered `&lt;` text — proven by the same `pass-inline-html` run (the string is in the fixture's typed path, and a `< 5` miss would flip the route to fail).
- Product failure caught: a literal-less-than data string reported missing, or the parser swallowing the tail of the string.
- Command: same as C1.
- Size: seconds. Rerun trigger: same as C1.

### C3 — one shared text function, existing fixtures unchanged (brief criterion 3)

- Observation: `data-extractor.ts` calls the function exported from `mockup-extractor.ts` (the only new import in the file); the full render and mockup fixture suites pass.
- Product failure caught: a divergent second text rule between data and rendered sides, or a regression in any existing fixture behavior (typed blank split, action ids, word stream, halts).
- Command: `bun run validators:verify-render-coverage-fixtures` and `bun run validators:verify-mockup-coverage-fixtures`.
- Size: seconds to ~1 minute. Rerun trigger: any edit under either library's `scripts/` or `shared/html-entities.ts`.

## Condition cases checked at planning

Criterion 3 states the conversion is applied "after its existing splitting" — splitting must stay unchanged. Decision D2 can reachably break it if conversion runs before splitting: `structuredText` merges raw paragraph text, so `Guard one.\n\nGuard two.` becomes one paragraph.

- **Case**: fixture `pass-inline-html` carries `Guard one paragraph stands alone.` and `Guard two paragraph stands alone.` as two raw paragraphs rendered non-adjacently (`<p>Guard one…</p>` before the heading, `<p>Guard two…</p>` after the reviews paragraph). A pre-split conversion merges them into `guard one… guard two…`, which appears contiguously in neither the normalized corpus nor the word stream → route fails. Post-split conversion keeps two matching paragraphs.
- **Red at planning**: temporary edit to `data-extractor.ts` converting the content string before line splitting (violation), run the scoped fixture, record output, discard the edit uncommitted. Recorded below.

## Red evidence recorded during planning

- `check pass-inline-html-pre-change-2: 1 implementation/check-pass-inline-html-pre-change-2-1795346038283-2106355.log` — new fixture on pre-change code: `expected status pass, got fail; expected failed_routes [], got ["/"]; expected missing_count 0 for /, got 3` — exactly the three inline strings (tel link, num span, `Tom &amp; Jerry`) report missing; proves C1's "before the change reports them missing". (`pass-inline-html-pre-change`, log `check-pass-inline-html-pre-change-1795346032378-2105788.log`, was the same run before `missing_counts` was added to `expected.json`.)
- `check render-fixtures-baseline: 1 implementation/check-render-fixtures-baseline-1795346040728-2106610.log` — full render suite on pre-change code: 28 PASS, only `pass-inline-html` FAIL — baseline for C3.
- `check mockup-fixtures-baseline: 0 implementation/check-mockup-fixtures-baseline-1795346044673-2107039.log` — mockup fixture suite green (44 tests) — baseline for C3.
- `check pass-inline-html-presplit-red: 1 implementation/check-pass-inline-html-presplit-red-1795346050104-2107791.log` — split-guard condition case red under the temporary pre-split conversion edit: `missing_count 0 for /, got 2` (the two `Guard …` paragraphs merged into one unmatchable paragraph). Edit discarded uncommitted; fixture committed at HEAD.

Tests committed on the leaf branch before product code: `pass-inline-html/` fixture (test commit, no `Test-Change` trailer — new files, not a case added to an existing test file).

## Implementation notes

2026-11-22 (check.fix repairs, per `Handed to A` in review-B.md):
- F1: the exact `Tom &amp; Jerry` from criterion 1 is exercised as a typed payload (`tagline` field), which matches atomically below the prose floor; the lengthened prose variant was replaced.
- F2: `verify-fixtures.ts` gains a `matched_texts` expected key asserting a `MATCHED` paragraph carries the exact text; `pass-inline-html` asserts `Arrives in < 5 minutes`, closing the word-stream blind spot for a dropped `<`.

## Blockers

None. `akrogon status render-coverage-inline-html` lists no `Missing:` env values; the design names no credentials; `grants` empty and no paid operation is needed — all proofs are local fixture runs.

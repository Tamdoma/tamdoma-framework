# Implementation report: render-coverage-inline-html

Serial-solo run (one unit, slot A implemented directly, no workers).

Base: `154753429c` (origin/main at pass start and at finish — rebase no-op)
Head: `d3b4345108`

## Changes and reasons

- `mockup-paragraph-coverage/scripts/lib/mockup-extractor.ts` — exported `extractHtmlText(raw)`: `parse` → remove `script, style, noscript, template` → `structuredText` → `decodeHtml`. `extractMockupCorpus` now calls it on the comment-pre-stripped text; same operations as before, so the mockup side is byte-identical. (D1)
- `render-paragraph-coverage/scripts/lib/data-extractor.ts` — prose paragraphs map through new `toRenderedParagraph` (`extractHtmlText`, `normalizeText`, `labelBodyPair` recomputed on attribute-free text, empty-after-conversion dropped); typed parts go through the same conversion inside `toTypedParagraph` → `toTypedResult` after the existing marker/line handling and join. Splitting (`stripHtmlComments`, `stripInlineMarkdown`, `extractParagraphsFromLines`, blank-line split) unchanged. `withLabelBodyPair` removed (folded into `toRenderedParagraph`). (D2, D3)
- `render-paragraph-coverage/kit/fixtures/pass-inline-html/` — new pass fixture (test commit `2150e0a029`, correction `617159585f`) covering `content` prose path (tel link, `Tom &amp;` entity, two-paragraph split guard) and typed path (`num` span heading, `Arrives in < 5 minutes`, filler value). (D4)
- `render-paragraph-coverage/INDEX.md` — algorithm step 5 documents the post-split `extractHtmlText` conversion for prose and typed paths. (D5)

## Commands run

| Label | Command | Exit | Log |
|---|---|---|---|
| pass-inline-html-c1-c2-v2 | `bun …/verify-fixtures.ts --fixtures-root /tmp/rc-fixture-single` | 0 | implementation/check-pass-inline-html-c1-c2-v2-1795346111612-2115733.log |
| render-fixtures-c3 | `bun run validators:verify-render-coverage-fixtures` | 0 | implementation/check-render-fixtures-c3-1795346137386-2123521.log (29 PASS, 0 FAIL) |
| mockup-fixtures-c3 | `bun run validators:verify-mockup-coverage-fixtures` | 0 | implementation/check-mockup-fixtures-c3-1795346139425-2123929.log (44 tests pass) |
| akrogon verify | `akrogon verify` on `d3b4345108` | 0 | implementation/check-cheap-1795346163995-2124188.log → `verify leaf d3b4345108: green` |

## Proof results

- **C1** (three inline strings not missing, and missing before the change): PASS. Green on `d3b4345108` (`pass-inline-html-c1-c2-v2`, exit 0, `missing_count 0`, `skipped_paragraphs 0`). Red-before on the same fixture against old code at `2150e0a029` in a detached worktree: `expected missing_count 0 for /, got 3` — `check pass-inline-html-red-on-oldcode: 1 check-pass-inline-html-red-on-oldcode-1795346126636-2122608.log`. Earlier planning pass also showed `got 3` on the pre-correction fixture (`check-pass-inline-html-pre-change-2-1795346038283-2106355.log`).
- **C2** (`Arrives in < 5 minutes` matches): PASS. The string is in the fixture's typed path; a miss would flip `/` to fail. Same green run as C1.
- **C3** (one shared text function; existing fixtures unchanged): PASS. `data-extractor.ts`'s only new import is `extractHtmlText` from `mockup-extractor.ts`; render suite 29 PASS / 0 FAIL and mockup suite 44 tests pass on `d3b4345108`.

## Deviation from plan

Test correction under the one-wrong-expectation exception: the committed fixture's entity string `Tom &amp; Jerry` normalized to 10 chars, below `MIN_PROSE_CHARS=12`, so it skipped instead of matching — done-criterion 1 requires an observed "not missing" result. Corrected to `Tom &amp; Jerry show` in a separate commit with `Test-Change:` trailer (`617159585f`), and the corrected fixture was re-shown red on old code before the fix commit.

## Process notes

- During red-before verification A briefly ran `git stash` on the two edited source files (skill forbids stash in leaf worktrees — shared stash ref). It was popped immediately, `stash@{0}` confirmed ours and dropped; no state lost. Red-before was then run correctly in a detached worktree at the test commit.
- `run-check` must run from inside a leaf worktree or take `--holder`; a stray scratch worktree cannot be a run cwd. Recorded here since it shaped the commands above.

## check.fix repairs (2026-11-22, reviewed head 917d2fc02d → repaired head 9c9a9f63d, base unchanged 154753429c)

### F1 — exact entity string exercised as typed copy

- Commit `065ad20a99`: `Tom &amp; Jerry` moved from prose `content` to a typed `tagline` field (typed payloads match atomically below `MIN_PROSE_CHARS`); dist renders the exact string. The lengthened `… show` variant is gone.
- Evidence: fail-before `check f1-red-on-base-code: 1 check-f1-red-on-base-code-1795346524917-2188935.log` (`missing_count 3` on base extractors at `154753429c`, detached worktree); pass-after `check f1-f2-head-green-precheck: 0`.
- Trailers cite check.review F1 for both `home.json` and `dist/index.html`.

### F2 — literal `<` round-trip now asserted

- Commit `9c9a9f63d`: `verify-fixtures.ts` gains `matched_texts` (asserts a `MATCHED` paragraph carries the exact `text`); `pass-inline-html/expected.json` asserts `Arrives in < 5 minutes`.
- Deliberate break shown red: `extractHtmlText(raw).replace(/</g,'')` in the typed path → `check f2-break-drops-lt: 1` with `no MATCHED paragraph with text "Arrives in < 5 minutes"` while route checks still passed — exactly the blind spot B demonstrated. Break edit discarded uncommitted.
- Green on head: `check f2-green-precheck: 0`.

### Post-repair proofs

- `check c1-c2-rerun: 0` — scoped fixture PASS (exact strings, matched_texts asserted).
- `check render-fixtures-c3-rerun: 0` — 29 PASS, 0 FAIL.
- `akrogon verify` on `9c9a9f63d`: green (receipt log under implementation/check-cheap-*).
- plan.md `## Implementation notes` records both repairs.

## Known limitations / unverified

- Design's stated parser limit kept, by design not cased: `"a<b then text"` (`<` followed by a letter, no closing `>`) loses the tail under node-html-parser 6.1.13 (confirmed live at planning).
- No `merge_checks` run (land run owns them, `bun run framework:verify`).
- Wall time: `akrogon verify` ~2.5 min; all other commands seconds.
- Grants: none; no paid or live operation was launched, so no count lines.

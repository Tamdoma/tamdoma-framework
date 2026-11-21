# Worker 3 report: word-stream matching in render coverage (U3)

Commit: 1a0d26c5a9ff8b08149cc4d5d62b4b8976f04483 (detached HEAD on 223d5281b84c2a381e05bf6c74c9c77dad23431d)

## Changed files and reasons

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` (only file, +35/-5)
  - Added imports: `MIN_PROSE_CHARS` (normalizer), `MatchVerdict`, `MockupCorpus` (types), `WriterParagraph` (./types).
  - `corpora` map now stores `{ corpus, corpusWords }` per page so `wordStream(corpus.normalized_text)` is computed once per page, not once per data file.
  - `runCoverage` calls `matchParagraph(paragraph, corpus, corpusWords)` instead of `matchSentence`.
  - `matchParagraph`: returns `matchSentence` verdict unless `MISSING`; on `MISSING`, the fallback matches when the paragraph has >=2 whitespace tokens holding a letter/digit, >=`MIN_PROSE_CHARS` (12) letters+digits (kept stream punctuation excluded from the count), and its stream is a contiguous substring of the page stream.
  - `wordStream(text)` with correction Q2: first removes `.`/`,` NOT digit-flanked (`/(?<!\d)[.,]|[.,](?!\d)/g`), then drops every non-letter/digit except `.`/`,` (`/[^\p{L}\p{N}.,]+/gu`). Comment extended to mention digit-flanked punctuation.
  - `matcher.ts`, `normalizer.ts`, `data-extractor.ts`, `route-pairing.ts`, fixtures, tests: untouched.

## Tests run

- `akrogon run-check --name u3-wordstream-drop -- bun .../verify-fixtures.ts --fixtures-root .../kit/fixtures/fail-word-stream-drop`
  - `check u3-wordstream-drop: 0 .../check-u3-wordstream-drop-1795203092248-1574023.log`
  - Caveat: this literal invocation is a vacuous pass. `fixtureDirectories` only scans children of the root, and `fail-word-stream-drop` has its `expected.json` at the root, so zero fixtures ran. See next entry for the real run.
- `akrogon run-check --name u3-wordstream-drop-v2 -- bun .../verify-fixtures.ts --fixtures-root /tmp/u3ws` (fixture copied under a scratch parent so the scanner sees it)
  - `check u3-wordstream-drop-v2: 0 .../check-u3-wordstream-drop-v2-1795203266135-1582959.log` — PASS. All five routes fail with missing 1 each: dropped words, swapped crumbs, `25,5` vs `255`, and the below-floor value stay MISSING.
- `akrogon run-check --name u3-fixtures-all-v2 -- bun .../verify-fixtures.ts --fixtures-root .../kit/fixtures`
  - `check u3-fixtures-all-v2: 1 .../check-u3-fixtures-all-v2-1795203269287-1583105.log`
  - 19 PASS, 9 FAIL (in fixture-sort order): `fail-action-ids` (missing_count /label-drop/ 2 vs 1), `fail-noncopy-removal` (missing_count / 6 vs 2), `fail-secondary-content-drop` (missing_count /privacy/ 0 vs 1 — `content` lands in `unclassified`, zero paragraphs extracted; verified by direct runCoverage call), `pass-action-ids`, `pass-noncopy-shapes`, `pass-typed-blank-split`, `pass-render-shape-normalization` (/privacy/), `pass-verbatim-status-mirror` (halt PAIRING_UNMATCHED_FILE), `pass-word-stream-match`.
  - Same command on a clean base worktree (HEAD 223d5281b8, worktree /tmp/u3-base, since removed) produced the identical 9 failures in identical positions. My diff adds zero new fixture failures; all 9 are pre-existing base-state gaps awaiting U1/U2 (extractor/pairing), which the brief anticipates.
- `bun run hooks:typecheck` — clean (`tsc --noEmit -p tsconfig.hooks.json`, exit 0).
- `bun install --frozen-lockfile --backend=copyfile` — done in worktree before runs.

## Known limitations

- `pass-word-stream-match` still fails at base and after this change; its expected `pass` needs U2's extractor shapes (list-marker strip / Label-body pair / crumb). It also fails identically in worker U2's own full-run log, so it is not caused by the fallback.
- The stream fallback only ever re-verdicts `MISSING`; SKIPPED and MATCHED paths are untouched by design.
- `akrogon run-check` refused to run from the ad-hoc base worktree ("No leaf worktree matches cwd"), so the base comparison ran `verify-fixtures.ts` directly with bun; same script, same flags, output format identical.

## Unverified criteria

- The matching side of the fallback (`corpusWords.includes(words)` returning MATCHED on a render-reshaped paragraph) has no green fixture yet — `pass-word-stream-match` is blocked by extractor-side work owned by U1/U2. The fallback code path itself is exercised (fail-word-stream-drop proves it evaluates and correctly declines), but no fixture currently proves a positive stream match. Everything else in sections 1-5 is verified.

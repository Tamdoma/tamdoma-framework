# Review A: render-coverage-shapes

Base: `4e5832fe2c319e2b74081d538f86a92e4f5571b0` (AKROGON_BASE). Reviewed head: `9ae12effe5ff4b20ebdaf9ec0c58890426ce5356` (5 commits: test commit + U1-U4).

## Evidence

- `bun run validators:verify-render-coverage-fixtures` → 28/28 PASS (`check impl-fixtures-final: 0`), incl. all 12 new fixtures.
- `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts ./.claude/hooks/tests/approved-render-coverage.test.ts` → 8 pass, 0 fail (`check impl-pairing-final: 0`).
- `bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts` → 126 pass, 0 fail (`check c7-spine-proof: 0`); `Harrison plumbers` red lane still MISSING.
- `git diff --exit-code 4e5832fe2c -- .claude/skills/_shared/libraries/mockup-paragraph-coverage/` → empty; mockup gate byte-identical.
- `akrogon verify` → green on the reviewed head.
- Diff read line-by-line vs plan decisions D1-D14 and the Buffalo reference.

## Per-criterion check

1. Verbatim claims: `resolveDataFileClaims` joins `projectPath` + `entry.data_file`; `seen` guard still precedes the existence check so ambiguous halts `PAIRING_AMBIGUOUS_ROUTE` before `PAIRING_UNMATCHED_FILE` (halt fixture proves); `home` in `SECONDARY_PROSE_KEYS`; verbatim unit test asserts pairing, unclassified 0, and both files read. Proven.
2. Root `content` → copy at `scope.path === 'content'`, before entry checks (root entries never have an entry scope, placement harmless); `isContentReference` keeps the sibling-reference carve-out. `pass-render-shape-normalization` (heading/list/table/quote/bold/`\*`) + `fail-secondary-content-drop` (missing 1) prove.
3. `LINK_VALUE_PATTERN` post-vocabulary applies to bound and unbound leaves (design Copy Projection), `width`/`height`/`candidates[].` asset, `TABLE_HEADER_PATH` structure; `pass-noncopy-shapes` unclassified 0, `fail-noncopy-removal` + `fail-scalar-drop` keep real copies checked.
4. Action-id rule inside the bound branch before copy default, correct id regex; unbound `action` stays unclassified (`fail-action-ids` `/unbound/` missing 0, unclassified 1); `Buy` stays copy.
5. `matchParagraph` falls back only on `MISSING`; word count = tokens with a letter/digit (lock's code); floor counts letters+digits only; digit-flanked `.`/`,` kept on both streams; contiguous match. All five fail lanes stay MISSING; `25,5` split across glued inline tags passes.
6. Typed split at `/\n\s*\n/` after comment strip; two parts render on opposite sides of intervening text; `Od 49 €` removal fails with missing 1.
7. Spine/writer-proof already claim `_approved` files; verbatim pairing reads the same files; 126 pass.
8. INDEX.md step 3 verbatim, new step 8 stream rule, Copy Projection and Typed Payloads updated; no rewrite wording left. `test-verify/subroutines/verify/render-coverage.md` describes run mechanics only — no behavior wording changed, no doc edit needed. No other agent/human doc affected; `.claude/skills/AREA.md` generic lines still true (no AREA.md in the diff).

## Findings

### Nits

- N1 (stream boundary): contiguous stream match ignores word boundaries at the value's edges — a value `a cat` matches page text `a cats` (dropped-word detection only fails when the *missing* word changes the stream). Same design class as the recorded accepted costs (`14250`/`14.250`); the real sites showed no such case, and promoting it needs a realistic source (a real rendered page where a shorter data value prefixes a longer rendered word). Nit, deferred.
- N2 (test-command form): my per-fixture `--fixtures-root <fixture-dir>` commands in the worker briefs were vacuous — `verify-fixtures.ts` scans child directories only, so a leaf dir runs zero cases and prints PASS. Workers caught it and verified via parent-dir copies; the criterion proofs used the whole-root run, which is unaffected. No change needed now; the invocation form is a footgun for future plans. (Written as a lesson candidate separately.)

No Fixes. Report gap check: `implementation/report.md` lists changed files, commands with results, base/head, refresh records, worker returns, limitations — complete.

## Verdict

`nits` — all 8 done-criteria carry passing proof on the reviewed head, exclusions honored (mockup untouched, no consumer edits, no new roles), two Nits recorded.

`akrogon phase render-coverage-shapes merge --slot A --verdict nits`

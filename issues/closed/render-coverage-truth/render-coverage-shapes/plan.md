# Plan: render-coverage-shapes

Scope: `render-paragraph-coverage` verbatim claim resolution, shape classification, word-stream matching, typed-value splitting. The mockup gate's library is untouched. Reference implementation (evidence, not wholesale copy): Buffalo Exterminators worktree, same paths; its two word-stream fixtures hold real client review text and are rebuilt with invented copy instead.

## Read first

- `brief.md`, `design.md` (locks #766, #767, #770, #771 corrected, #774 verbatim)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` — `_approved` rewrite to remove
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — classification walk, `classifyLeaf`, `buildParagraphs`, `toTypedParagraph`, `labelBodyPair`
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/coverage-core.ts` — per-paragraph match call site
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/paragraph-splitter.ts`, `types.ts`, `html-files.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{matcher,normalizer,types,mockup-extractor}.ts` — shared `matchSentence`, `normalizeText`, `MIN_PROSE_CHARS`; not edited
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — `field_roles` vocabulary (read only)
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — Algorithm step 3/5/8, Copy Projection, Typed Payloads
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` — `expected.json` keys: `status`, `halt_code`, `failed_routes`, `missing_counts`, `checked_routes`, `skipped_files`, `skipped_paragraphs`, `unclassified`; runner unchanged
- `.claude/hooks/tests/{page-map-data-pairing,approved-render-coverage}.test.ts` — tests encoding the rewrite
- `.claude/hooks/tests/composition-spine.test.ts` stage 12 (lines ~2008-2205: `spineBuild`, `droppedScalarBuild`, `Harrison plumbers`) and `.claude/hooks/tests/writer-proof.test.ts` `proofBuild` (~272-345) — both claim `_approved` files explicitly; verbatim pairing keeps them green
- Buffalo reference: `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/_shared/libraries/render-paragraph-coverage/` (lib diffs = lock hunks; diff vs this worktree already verified)

## Decisions

- D1 (lock #774): claims resolve verbatim in `resolveDataFileClaims`. Delete `APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment`, `existsSync` mirror probe from `route-pairing.ts`; `resolved = join(projectPath, entry.data_file)`. Skip reasons, ambiguous-route and unmatched-file halts unchanged.
- D2 (lock #774): `SECONDARY_PROSE_KEYS` gains `home` in `data-extractor.ts`.
- D3 (lock #770): `classifyLeaf` returns `copy` when `scope.path === 'content'` (root secondary `{meta, content}` body), placed after the page-envelope check, matching Buffalo placement.
- D4 (lock #771 D1): `LINK_VALUE_PATTERN = /^(#|\/|tel:|mailto:|https?:)\S*$/` — a string leaf the vocabulary does not classify whose whole value is one link target is `link`. Position: after `vocabularyRole` lookup, before bound-entry/archetype defaults (applies to unbound leaves too — design Copy Projection says "a string the vocabulary does not classify"). `classifyLeaf` gains a `value` param; `emitLeaf` passes the leaf value.
- D5 (lock #771 D2): SectionImage `width`, `height` join `SECTION_IMAGE_KEYS`; `candidates[].` joins `treatment.` in the image-relative asset check.
- D6 (lock #771 D4): `TABLE_HEADER_PATH = /(^|\.)blocks\[\]\.(headers|columns)\[\]$/` joins `BLOCK_SHAPE_PATH` as structure.
- D7 (lock #766 pick 1a): inside the bound-entry branch (`entry !== null && entry.bound`), before the `return 'copy'` default: a string leaf whose field name is `action` or ends in `Action` and whose whole value matches `^[a-z0-9]+([_-][a-z0-9]+)*$` is `structure`. Applies to data leaves and shown literals alike (both flow through `walkNode`/`emitLeaf`).
- D8 (lock #771 corrected): `toTypedParagraph` line-head strip gains `.replace(/^\d+[.)]\s+/, '')` after the heading strip.
- D9 (lock #771 corrected): prose paragraphs get the `Label: body` pair — `extractParagraphsFromLines(lines, file).map(withLabelBodyPair)` in `buildParagraphs` (typed paragraphs already pair via `toTypedParagraph`).
- D10 (correction Q1, replaces #771 D5): `buildParagraphs` typed path splits each copy value at blank lines after `stripHtmlComments` and CRLF normalization; each non-empty part becomes its own typed paragraph with a unique id (`${file}:${lineOffset + index + 1}:typed`), each reusing `toTypedParagraph`'s markdown/marker stripping and normalization.
- D11 (lock #771 D3 + correction Q2): `coverage-core.ts` gains a local `matchParagraph` that calls shared `matchSentence` first and, on `MISSING`, compares word streams. `wordStream(text)`: remove `.`/`,` not flanked by a digit on both sides, then drop every character that is not a Unicode letter or digit. Eligibility: at least 2 whitespace-separated normalized tokens holding a letter or digit, and at least `MIN_PROSE_CHARS` (12) letters and digits (punctuation excluded from the count). Stream match is contiguous on the paired page's stream. Render coverage only — `matcher.ts` is not imported or edited.
- D12: mockup library untouched; `git diff --exit-code $AKROGON_BASE -- .claude/skills/_shared/libraries/mockup-paragraph-coverage/` is the byte-identical proof.
- D13: `INDEX.md` rewritten per criterion 8 (step 3 verbatim claims; step 8 stream rule; Copy Projection incl. `home`, link-value, table-header, image keys, action id; Typed Payloads ordered-marker strip + blank-line split; no `_approved` rewrite description). No other agent/human doc affected.
- D14: reference port = apply the same hunks as Buffalo's lib diff, plus corrections D10, D11's digit-flanked keep and digit-only floor, and D7. Do not copy Buffalo fixture `pass-word-stream-match`/`fail-word-stream-drop` verbatim (real reviewer name); rebuild with invented copy.

## Waves

All four units own disjoint paths; no shared test resource (fixtures already committed in the test pass; `composition-spine`/`writer-proof` need no edits). One wave of three plus docs:

Wave 1 (parallel, 3 workers):
- U1 `scripts/lib/route-pairing.ts` — D1. Owns verbatim resolution, halts.
- U2 `scripts/lib/data-extractor.ts` — D2, D3, D4, D5, D6, D7, D8, D9, D10. Owns all classification and paragraph building.
- U3 `scripts/lib/coverage-core.ts` — D11. Owns `matchParagraph`/`wordStream`.

Wave 2:
- U4 `INDEX.md` — D13, documents landed U1-U3 behavior.

## Existing fixtures audit (no changes needed)

All 16 current fixtures claim `src/data/pages/…` (or `services/`, non-`pages/` dirs, `null`) with no `_approved`-rewrite dependency: `pass-approved-mirror-boundary` keeps one `_approved`-spelled claim and one working-path claim whose working and approved copies are byte-identical, so verbatim resolution reads equivalent content. No fixture uses `blocks[].headers[]`, `candidates[]`, `width`/`height`, `…Action` fields, or blank-line typed values. `fail-scalar-drop` still covers a removed finite number (criterion 3's "finite number" half).

## Criterion tests (planned reds to record below after runs)

New fixtures under `kit/fixtures/` (all invented copy):

| Fixture | Proves | Expected |
|---|---|---|
| `pass-verbatim-status-mirror` (c1) | `_approved` claim + `src/data/pages/404.json` claim side by side; working vs approved copy differ, approved text rendered; `home` key classified | pass, checked `/`, `/404`, unclassified 0 |
| `halt-pairing-ambiguous` (c1) | one file claimed by two routes | halt `PAIRING_AMBIGUOUS_ROUTE` |
| `pass-render-shape-normalization` (c2) | `{meta, content}` page with heading, numbered list, table, quote, bold lead, escaped `(\*)`; port of Buffalo scenario, invented copy | pass |
| `fail-secondary-content-drop` (c2) | same shape minus one rendered paragraph | fail, missing 1 |
| `pass-noncopy-shapes` (c3) | link-target values under non-vocabulary names, SectionImage `width`/`height`/`candidates[]`, `blocks[].headers[]`/`columns[]` | pass, unclassified 0 |
| `fail-noncopy-removal` (c3) | removed typed table body cell + shown literal | fail |
| `pass-action-ids` (c4) | `action`, `reviewCtaAction` ids in bound sections as data leaves and shown literals; only labels rendered | pass, unclassified 0 |
| `fail-action-ids` (c4) | visible `Buy` under `buyAction` removed; label beside an action removed; `action` id in unbound section stays unclassified | fail, missing + unclassified |
| `pass-word-stream-match` (c5) | value split across inline elements/list items/table cells/separators; both Korvat breadcrumb shapes; `1. Step` typed line; prose `Label: body`; `25,5` glued across adjacent inline tags | pass |
| `fail-word-stream-drop` (c5) | routes: crumb removed, crumbs swapped, dropped word, `25,5 cm` vs `255 cm`, `Price 1234,56` vs `Price1234,56` | fail, 5 routes, missing ≥1 each |
| `pass-typed-blank-split` (c6) | typed value, blank line inside comment + separate blank line → 2 typed paragraphs on opposite sides of intervening text | pass |
| `fail-typed-blank-split` (c6) | `Od 49 €` part not rendered | fail, missing 1 |

Hook test edits (Test-Change trailer on commit):
- `page-map-data-pairing.test.ts`: replace the two mirror-rewrite tests with Buffalo's `claims resolve verbatim` case (approved-mirror page + `pages/404.json` status page with `home` key, zero unclassified, both paired); rewrite the ambiguous test to two routes claiming one `_approved` file verbatim. Keep unmatched-file halts, skip tests.
- `approved-render-coverage.test.ts`: delete test 2 (`a data_file without the _approved segment resolves to the same saved revision once`) — encodes the removed rewrite.

## Criteria → observations

1. **#774 verbatim + `home`** — Proof: `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts` plus `bun run validators:verify-render-coverage-fixtures` (fixtures `pass-verbatim-status-mirror`, `halt-pairing-ambiguous`, existing `halt-pairing-*`). Boundary: `resolveDataFileClaims` join + `classifyLeaf` archetype path. Checked conditions: two-routes-one-file still halts (ambiguous test + fixture — shown red by temporary revert of the `seen` guard... verdict: kept halt, red case = the halt fixture which fails only if the halt is removed; deliberate-break shown by deleting `seen` check in a throwaway run if needed — see red log); missing file still halts (existing `halt-pairing-missing-file` fixture). Size: seconds. Rerun: any `route-pairing.ts`/`data-extractor.ts` change.
2. **#770 root `content`** — Proof: fixtures `pass-render-shape-normalization`, `fail-secondary-content-drop`. Boundary: `classifyLeaf` `scope.path === 'content'` → `copyStrings` → splitter → exact match. Condition checked: a removed rendered paragraph fails with missing 1 — red case is the fail fixture; the pass fixture is naturally red pre-change (content unclassified). Size: seconds.
3. **#771 D1/D2/D4 non-copy fields** — Proof: `pass-noncopy-shapes` (unclassified 0), `fail-noncopy-removal` + existing `fail-scalar-drop`. Conditions: link values render as hrefs only (absent from HTML text — corpus never contains them, so any misclassification to copy reports missing; red = fixture's own removed-literal lane for `fail-noncopy-removal`; pass fixture naturally red pre-change); headers/columns removable from render (same logic). Size: seconds.
4. **#766 action ids** — Proof: `pass-action-ids`, `fail-action-ids`. Conditions: unbound sections keep unclassified finding (unbound lane, naturally red pre-change); a visible `Buy` label under `buyAction` still checked (fails on removal — the `^[a-z0-9_-]+$` id pattern does not match `Buy`, so it stays copy; shown red naturally pre-change since `buyAction` value is unclassified); sibling label stays checked. Size: seconds.
5. **#771 D3 + #767 word stream** — Proof: `pass-word-stream-match`, `fail-word-stream-drop`, plus spine `a scalar the page drops turns the spine red` (`Harrison plumbers`, 16 chars, remains MISSING — the stream must not resurrect it). Conditions each get a lane: missing crumb, swapped crumbs (order matters), dropped word, digit-shift `25,5→255` (digit-flanked keep prevents the collapse), below-floor `Price 1234,56` stays exact-only. All red naturally pre-change or via the fail lanes. Size: seconds for fixtures; spine lane is one `bun test` ~minutes (cached astro build per process).
6. **Typed blank-line split (B,D)** — Proof: `pass-typed-blank-split`, `fail-typed-blank-split`. Conditions: comment-internal blank line does not split (two parts only — if it produced three, the missing-count math on the fail fixture changes; also unclassified/dropped paragraphs would surface); removal of one part fails with exactly 1. Naturally red pre-change (single unsplit paragraph misses). Size: seconds.
7. **Recorded composition + writer-proof builds** — Proof: `bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts` (existing tests, no edits needed — both already claim `_approved` files, so verbatim pairing reads the same files). Plus full fixture run for existing-fixture regression. Size: minutes (astro builds). Rerun: any lib change.
8. **INDEX.md + mockup byte-identity** — Proof: `git diff --exit-code 0fcd620852 -- .claude/skills/_shared/libraries/mockup-paragraph-coverage/` prints nothing; `grep -c 'APPROVED_SEGMENT\|_approved/` INDEX.md` shows only historical/neutral mentions removed (reviewer judges wording). Size: seconds. Rerun: any diff to the mockup library dir.

Planned whole-run verification after implementation: `bun run validators:verify-render-coverage-fixtures`, `bun test` on the four named test files, `bun run hooks:verify`, `bun run skills:typecheck` (design verification list).

## Interfaces

- `matchParagraph(paragraph: WriterParagraph, corpus: MockupCorpus, corpusWords: string): MatchVerdict` — local to coverage-core; `wordStream(text: string): string`.
- `classifyLeaf(state, scope, value: string | number)` — signature change; `emitLeaf` passes value.
- `WriterParagraph.pair` already exists (`[string, string]`); reused for prose paragraphs via `withLabelBodyPair`.
- No new modules; `types.ts` unchanged.

## Red observations (recorded during test pass)

Checks run through `akrogon run-check`; logs cited from `implementation/`.

- `check plan-setup: 0` — `bun install --frozen-lockfile --backend=copyfile` (worktree had no node_modules; pairing test first run failed `Cannot find package 'js-yaml'`).
- `check plan-pairing-prechange: 1` (`check-plan-pairing-prechange-1795202824991-1543589.log`) — `bun test ./.claude/hooks/tests/page-map-data-pairing.test.ts ./.claude/hooks/tests/approved-render-coverage.test.ts`: 7 pass, 1 fail. Intended red: `claims resolve verbatim` halts `PAIRING_UNMATCHED_FILE: src/data/_approved/pages/404.json ... does not exist` — the removed rewrite still redirects status-page claims through the mirror (criterion 1). `one data file claimed by two routes halts PAIRING_AMBIGUOUS_ROUTE` and both `PAIRING_UNMATCHED_FILE` tests pass unchanged (kept halts).
- `check plan-fixtures-prechange: 1` (first `check-plan-fixtures-prechange-1795202780468-1542173.log`, rerun `check-plan-fixtures-prechange-1795202829492-1543726.log`) — `bun run validators:verify-render-coverage-fixtures`: all 16 pre-existing fixtures PASS; intended reds for the new tests:
  - `pass-verbatim-status-mirror`: halt `PAIRING_UNMATCHED_FILE` (rewrite redirected `src/data/pages/404.json` through `_approved`) — criteria 1/2a.
  - `pass-render-shape-normalization`, `pass-noncopy-shapes`, `pass-action-ids`, `pass-word-stream-match`, `pass-typed-blank-split`: `expected status pass, got fail` — root content unclassified (2), non-copy fields unclassified (3), action ids unclassified (4), missing stream fallback + blank-line split (5/6).
  - `fail-secondary-content-drop`: `expected missing_count 1 for /privacy/, got 0` — root content unclassified, not matched (2).
  - `fail-action-ids`: `expected missing_count 1 for /label-drop/, got 2` — the bound `action` id is copy pre-change (4).
  - `fail-noncopy-removal`: `expected missing_count 2 for /, got 6` — headers/columns + other non-copy leaves are copy pre-change (3).
  - `halt-pairing-ambiguous`, `fail-word-stream-drop`, `fail-typed-blank-split`: PASS pre-change by their expected-fail assertions (behavior already fails for the wrong reason or the kept halt already exists; they turn green only under the new rules).

Temporary-edit red: not needed — every new rule's violation is the current code path, shown red above.

Tests committed on `render-coverage-shapes` before product code: `test(render-coverage-shapes): criterion tests for verbatim claims and shape rules`.

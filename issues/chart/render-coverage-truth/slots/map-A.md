# Map A: render-coverage-truth (2026-11-20)

All evidence better-than-training: framework main at a8273211f1, Buffalo Exterminators working tree (installed release bb3eedcf + uncommitted lock hunks), read 2026-11-20.

## Surface

- Library: `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/` `data-extractor.ts` (`classifyLeaf`, `buildParagraphs`, `toTypedParagraph`), `coverage-core.ts` (`runCoverage`), `route-pairing.ts` (`resolveDataFileClaims`), `INDEX.md`; matcher shared with the mockup gate (`mockup-paragraph-coverage/scripts/lib/matcher.ts` `matchSentence`, `normalizer.ts`).
- Consumers of the checker on main: `composition-spine.test.ts` stage 12 (real render coverage, red lane dropped scalar), `writer-proof.test.ts` (typed render coverage), `page-map-data-pairing.test.ts`, `approved-render-coverage.test.ts`, `validators:verify-render-coverage-fixtures` (in `framework:verify:rest-b`).
- Main changed nothing in these library files since Buffalo's release bb3eedcf; the Buffalo hunks apply as written (diff of the four files is only the lock hunks).

## F1 Locks #770, #771, #774 port cleanly

Buffalo diff = exactly the lock text: root `content` copy (#770 D1), `LINK_VALUE_PATTERN`, `width`/`height`/`candidates[].*` assets, `TABLE_HEADER_PATH` structure, word-stream fallback with 2-word and `MIN_PROSE_CHARS` floor in `coverage-core.ts` only, ordered-list marker strip, prose `Label: body` pair (#771 D1-D4), `resolveClaimPath`/`APPROVED_SEGMENT` removed and `home` prose key (#774). Buffalo test hunks: `page-map-data-pairing.test.ts` replaced cases, `approved-render-coverage.test.ts` rewrite case deleted. Fixtures to port: `pass-render-shape-normalization`, `pass-word-stream-match`, `fail-word-stream-drop`.

## F2 #774 verbatim claims are safe on main

`page-assembly.md` step 7 and the collection step record `data_file` as the imported `_approved` file; finalize status pages name `src/data/pages/<name>.json`; `verify-page-map.js` already checks each claim exists. Nothing else imports `resolveDataFileClaims`. Offers (`src/offers/<slug>/data/_approved/`) were never rewritten, so verbatim is the one rule for all. Existing fixture `pass-approved-mirror-boundary` claims `src/data/pages/home.json` with byte-identical files in both trees, so it passes either way and proves nothing about the rewrite; it stays valid.

## F3 #767 breadcrumbs: covered by #771 D3, needs only a proof

Breadcrumb `blocks[].content` is prose (copyStrings); `stripInlineMarkdown` drops the `[Noževi](...)` link; every Korvat trail is 2+ words and over 12 stream chars; the rendered `<li><a>…</a><span aria-hidden>/</span></li>` items are contiguous, so the letter stream matches. Pick: a pass fixture with the Korvat list-breadcrumb shape (both `/` and `>` separators) plus a fail fixture dropping one crumb. Reject a per-label breadcrumb rule (new mechanism D3 already subsumes).

## F4 #766 action ids: open fork

Cause: product-detail/product-reviews entries are bound but the vocabulary has no commerce role, so `classifyLeaf` returns `copy` for `action`/`reviewCtaAction` (line `if (entry !== null && entry.bound) return 'copy'`). The composition contract names `action` as a form CTA's action and footer `links[].action` from a closed list (`design-create-compositions/kit/contracts.md` CTA rule, footer union). #771 D1 states action ids are not covered by the link-value rule.
- O1 exact field name `action` is `link` (contract-named prop). Fixes `product-detail.action` (300) and form `action` URLs; leaves `reviewCtaAction` (300) copy. One-right-answer source: the composition contract.
- O2 `action` or camelCase `…Action` suffix (Korvat patch). Fixes both; cost: a copy field named `callToAction`/`primaryAction` holding label text silently stops being checked.
- O3 value shape: a whole lowercase kebab identifier (`^[a-z0-9]+(-[a-z0-9]+)+$`) is structure. Fixes both by value like #771 D1; cost: one-token hyphenated copy (`e-bike`) stops being checked.
- O4 add commerce roles to `section-shape-contract.ts` (`product-detail`, `product-reviews`) with `action`/`reviewCtaAction` field roles. Vocabulary is the named authority; cost: invents role names Korvat's composer used, and every new composer prop name re-opens it.
Lean: O1+O4-lite is heavy; O2 matches the seed and the contract word; decide in the fork with consultant views.

## F5 #771 D5 not adopted: a found break on Korvat

D5 rejects blank-line splitting of typed values because Buffalo did not need it; Korvat's `listing-grid.filterIntro` (12 misses) renders its two blank-line paragraphs in two places, and word-stream cannot join them across the grid. Built as written, Korvat's render-verify keeps 12 false misses, and the gate closes only on `repairs: []`. Signposts 2a says a found break gets a done-criterion and a dated correction. Fork: adopt the split (each part atomic, a dropped part still fails) as A's dated correction, or keep D5 and leave Korvat's 12 to operator residue.

## F6 Off route

163 Shopify-left product lines and 5 site-only markers on Korvat are site data (6a, consumer). Mockup gate matcher unchanged (#771 D3).

## F7 Split

One issue, completion owner of all five identities. Leaves by independently checkable outcome: (L1) verbatim claims #774 in `route-pairing.ts` + `home` key + tests; (L2) leaf classes #770 D1, #771 D1/D2/D4, #766; (L3) split-element matching #771 D3 + ordered-list strip + prose pair, #767 proof, D5 correction. No consumed output between them; file overlap in `data-extractor.ts`/`INDEX.md` is not a dependency. Alternative: one leaf (same library, ~80 lines); cheaper to review. Lean: two or three leaves per 5a.

## Pitfalls

- P1 Word stream joins across element boundaries: a value could match letters spanning two unrelated adjacent texts. Removed by the 2-word + 12-char floor (lock) and the fail fixture `fail-word-stream-drop`.
- P2 `composition-spine` stage 12 red lane (dropped scalar) and `writer-proof` must stay red/green under the new rules: they run in `hooks:verify`; each leaf's done-criteria rely on them.
- P3 `LINK_VALUE_PATTERN` makes a bare `#1` or `/mo` copy value a link (stops checking it, never false-fails). Recorded as a cost, not a break.
- P4 No recording family's model-facing input changes (checker is deterministic): no re-record, no grant, no needs row.
- P5 INDEX.md is read by test-verify's render route; its text must match the code (one rule definition).

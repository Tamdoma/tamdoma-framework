# Design: render-coverage-shapes

## Binding decisions, verbatim

Chart: issues/chart/render-coverage-truth.

### Seed decision #770 (forks/decision-770.md)

#### Operator decision (Ivan Juras, 2026-11-20)

Applied and verified on Tamdoma/buffalo-exterminators (local-business-website), after consulting AGY Neon and Claude Fable 5.2 high:

- D1. A root `content` string is copy: `classifyLeaf` in `render-paragraph-coverage/scripts/lib/data-extractor.ts` returns `copy` for `scope.path === 'content'`, after the page-envelope check. This is the secondary `{meta, content}` body that content-extraction prescribes. INDEX.md Copy Projection says so.
- D2. The markdown in that prose (numbered lists, quotes, split elements) is handled by the matcher rules recorded on Tamdoma/tamdoma-framework#771.

Verification (Buffalo Exterminators): /privacy, /terms and the other `{meta, content}` pages report 0 unclassified. Render-verify handoff 9733ff29: 0 unclassified and 0 missing on 134 routes. Fixture `pass-render-shape-normalization` carries a `{meta, content}` page that fails without D1 and passes with it. `hooks:verify` exit 0 (5499 pass, 0 fail).

seed decision from Tamdoma/tamdoma-framework#770, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Seed decision #771 with A's dated correction (forks/decision-771.md)

#### Operator decision (Ivan Juras, 2026-11-20)

Applied and verified on Tamdoma/buffalo-exterminators (local-business-website), after consulting AGY Neon and Claude Fable 5.2 high. It differs from the patch above in these points:

- D1. Link targets are classed by value, not by field name: a string the vocabulary does not classify, whose whole value is one link target (`#`, `/`, `tel:`, `mailto:`, `http(s):`, no whitespace), is `link` (`LINK_VALUE_PATTERN` in `data-extractor.ts`). This also catches `primaryHref`, `mapUrl` and `ctaHref` under any name. Numbers stay copy (both consultants). Action ids that are not URLs (#766) are not covered by this rule.
- D2. SectionImage `width`, `height`, `candidates[].*` and `treatment.*` are assets.
- D3. Split elements: the word-stream fallback is adopted in `render-paragraph-coverage/scripts/lib/coverage-core.ts` only, so the mockup gate's matcher is unchanged. After an exact miss, a value matches when its letters and digits, in reading order, appear in the page's. It applies only to values of 2 or more words and at least `MIN_PROSE_CHARS` (12) stream characters, so a short value such as `$50` never matches inside `14250` (AGY, Fable). It subsumes list bullets, `>` quote markers, `Lead.` drawn as `<strong>Lead</strong>`, and table pipes drawn as cells. The ordered-list marker strip (`^\d+[.)]\s+`) and the `Label: body` pair for halves shown apart stay.
- D4. A typed table's `blocks[].headers[]` / `blocks[].columns[]` header row is structure, matching the markdown splitter, which already skips a table's header row.
- D5. Not adopted: splitting typed values on blank lines (fix 3). It was not needed on this site.

Verification (Buffalo Exterminators, 134 routes): misses went from 944 on 130 routes to 0 of 13981 paragraphs (render-verify handoff 9733ff29). Two real site defects found along the way were fixed in the site, not the checker. New fixtures: `pass-render-shape-normalization`, `pass-word-stream-match`, `fail-word-stream-drop`. Each fails without its rule and passes with it, and all 19 fixtures pass. `hooks:verify` exit 0 (5499 pass, 0 fail). INDEX.md updated.

Not in scope: #766 action ids that are not URLs, #767 breadcrumbs.

seed decision from Tamdoma/tamdoma-framework#771, taken at import on 2026-11-20, not asked, decided by ivanjuras

Correction 2026-11-20, A's under the operator's door words 2026-11-20 ("The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart.") and signposts 2a, not operator words: D5 is replaced by blank-line splitting of typed values after comment stripping; D3's stream keeps `.` and `,` flanked by digits and counts only letters and digits toward its floor. Detail and reasons: forks/lock-corrections.md. Every other part of this decision stands as written.

### Seed decision #774 (forks/decision-774.md)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed on D1 and D2).

- D1. `render-paragraph-coverage` resolves every page-map `data_file` claim verbatim. The page map already records the data file each page imports: assembled pages name their `src/data/_approved/...` mirror file, and finalize status pages name `src/data/pages/<name>.json`. The `_approved` rewrite (`APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment`) is removed from `scripts/lib/route-pairing.ts`.
- D2. `home` is a secondary prose key in `scripts/lib/data-extractor.ts` (`SECONDARY_PROSE_KEYS`), so the status pages' home-link label is classified instead of unclassified.
- D3. Tests that encoded the rewrite are replaced. `.claude/hooks/tests/page-map-data-pairing.test.ts` now proves that an approved-mirror page and a finalize status page pair side by side, and that one data file claimed by two routes halts `PAIRING_AMBIGUOUS_ROUTE`. The rewrite case in `.claude/hooks/tests/approved-render-coverage.test.ts` is deleted. `INDEX.md` step 3 says claims resolve verbatim.

Verification: `hooks:typecheck` and `skills:typecheck` clean, `hooks:verify` exit 0 (hooks:selftest 5499 pass, 0 fail), `validators:verify-render-coverage-fixtures` PASS, pairing and coverage tests 10 pass, 0 fail. On Buffalo Exterminators the render-verify rerun (test-verify handoff 2bb22879) paired all 134 routes with no `PAIRING_UNMATCHED_FILE`, and `/404`, `/thank-you` and `/form-error` passed render coverage with `home` classified. The other routes still fail render coverage for separate reasons (link and number values counted as copy, template routes that map to no build unit), reported separately.

Not in scope: custom `thank_you_path` stems outside the archetype list (current writers emit only `/<slug>/thank-you`).

Done when: a site whose finalize step adds status pages next to an `_approved` mirror passes render coverage with no `PAIRING_UNMATCHED_FILE` and no unclassified `home` key.

seed decision from Tamdoma/tamdoma-framework#774, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Action ids (forks/action-ids.md)

A's pick under full autopilot, 2026-11-20, not operator words: 1a.

In `classifyLeaf` (`render-paragraph-coverage/scripts/lib/data-extractor.ts`), after the vocabulary lookup and the lock's `LINK_VALUE_PATTERN` line, inside the bound-entry branch (entry bound), before the bound-entry copy default: a string leaf whose field name is `action` or ends in `Action` and whose whole value matches `^[a-z0-9]+([_-][a-z0-9]+)*$` is `structure`. Data leaves and shown literals both reach it. INDEX.md Copy Projection states the rule.

Reason: signpost 4a (fix the false check itself); the composition contract names `action` as a CTA's control prop (`kit/contracts.md` CTA rule) and ids have no URL shape, so the name says control and the lowercase id says not a label; one rule covers `shopify-cart-add`, `judgeme-write-review`, `formspark`, `wishlist-toggle`.

Rejected: named paths only (re-opens on each new prop name), exact `action` (leaves 300 of 600), kebab value shape alone (hides visible phone numbers), vocabulary role, composition change, attribute matching (reasons in Findings).

Binding avoidance mechanisms: the bound-entry gate keeps unbound sections' unclassified finding; fixtures: pass with ids as data leaves and shown literals and only labels visible; fail when a visible one-word label (`Buy`) under an `…Action` name is removed; fail when the label beside an action is removed; unbound section with `action` id stays unclassified.

Accepted costs: a lowercase one-token label under an `…Action` name (`buyAction: "kupi"`) is unchecked; an uppercase id (`addToCart`) stays a false miss.

Standing dissent: none (B's O2 answered by D probe R7 and the final shape; B's final check raised F1 only, adopted).

### Lock corrections (forks/lock-corrections.md)

A's picks under full autopilot, 2026-11-20, not operator words, recorded as dated corrections to lock #771 under the operator's door words 2026-11-20 ("unless you find a mistake. Then you can fix it yourself in the chart") and signpost 2a. The lock text in forks/decision-771.md is unchanged.

Q1: 1a. In `buildParagraphs`, each typed value is comment-stripped, CRLF-normalized, then split at blank lines; each non-empty part is its own typed, atomic paragraph with a unique id. Reason: D5's stated reason is Buffalo-only; on the seed's own site it leaves 12 false misses the `repairs: []` gate cannot close. Rejected 1b.

Q2: 2a. In `wordStream`, first remove every `.` or `,` not flanked by a digit on both sides, then drop every other character that is not a letter or digit; applied to data and page alike; the 2-word and `MIN_PROSE_CHARS` eligibility counts letters and digits only. Reason: the lock's own claim that a changed word still misses fails for numbers; a tenfold size error would pass. Rejected 2b.

Binding avoidance mechanisms: fixtures with invented copy only (no real review text or reviewer names; Buffalo's three fixture scenarios ported with invented copy); pass fixture: two-place typed value incl. a comment holding a blank line; fail fixture: one typed part (short, `Od 49 €`) removed; fail fixture: `25,5 cm` data vs `255 cm` page; pass: `25,5` split across adjacent elements and the Korvat breadcrumb with `25,5 cm`; fail: `Price 1234,56` style 11-letter value below the floor stays exact-only.

Accepted costs: `14250` vs `14.250`, a sentence period glued between digits, and a decimal split by whitespace between elements miss.

Standing dissent: none.

Correction 2026-11-20, A's, from leaf review (B F2, D D3, D D4), restating Q2 without a new mechanism: retain Unicode letters and digits plus a period or comma whose immediate neighbors are digits, and drop every other character; apply this to both normalized strings; the 2-word test counts whitespace-separated tokens of the normalized text that hold a letter or digit, as in the lock's code; only letters and digits count toward the 12-character floor; the stream match is contiguous on the paired page. The avoidance pass case reads: `25,5` split across adjacent inline elements with no whitespace between them passes (a split across table cells or spaced elements is the accepted cost).

### Leaf split (forks/leaf-split.md)

A's pick under full autopilot, 2026-11-20, not operator words: 1a, one leaf `render-coverage-truth` in issue `render-coverage-truth`, completion owner of #766, #767, #770, #771, #774.

Reason: signpost 5a's independently checkable outcomes are kept as separate done-criteria inside one leaf; a split costs a second lifecycle run and a rebase over the same lines with no consumed output between parts (speed, price). Rejected 1b (#774 apart).

Standing dissent: none.

Correction 2026-11-20, A's, from leaf review (B F4, D D1): the one leaf is named `render-coverage-shapes`, in issue `render-coverage-truth`; it owns all five seeds.

### Session signposts, applicable lines (forks/signposts.md, A's picks under full autopilot)

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Standing design

Installed path: /home/ivan/.akrogon/releases/a52d3dad76ee78769b62a18c6798a84030a75a18/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- The checker is deterministic; no model or outside stage, no recording, no grant, no paid or live call.
- Each done-criterion is proven by the cheapest sufficient test: a fixture folder under `kit/fixtures/` run by the existing `scripts/verify-fixtures.ts` (`expected.json`), or a case in the two existing pairing hook tests. The fixture runner and the hook test files are the repo's existing test runner and fixtures, not machinery.
- New behavior shows one deliberate break turning its fixture red: each new rule has a pass fixture and a fail fixture, and each pass fixture fails with its rule removed.
- Tests that encoded the `_approved` rewrite are false expectations and are replaced or deleted with their reason (lock #774 D3).
- A test never keeps a hand-copied list of another file's entries.
- The action-id rule and the decimal rule are mechanical rules with one right answer (field name and literal value pattern from the composition contract and A's recorded picks); no count, share or similarity score stands in for a model choice.
- Writer and checker share one rule definition: `INDEX.md` states the rules the code applies; test-verify's render route runs the script.

## Held disagreements

Not a decision, the decision stands as corrected: against lock #771 as originally written, D5 (no blank-line split) leaves 12 false misses on Korvat and D3's stream matches `25,5 cm` against `255 cm` (evidence forks/decision-771.md Findings, B and D probes, 2026-11-20). Raised by A, B and D. State: fixed by A's dated correction under the operator's door words 2026-11-20 (forks/lock-corrections.md); unanswered by the operator.

## Leaf architecture

Owned surfaces (framework main):
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts`: `resolveDataFileClaims` joins each claim to the project root verbatim; `APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment` removed. Halts `PAIRING_AMBIGUOUS_ROUTE`, `PAIRING_UNMATCHED_FILE`, skip reasons unchanged.
- `.../scripts/lib/data-extractor.ts`: `SECONDARY_PROSE_KEYS` gains `home`; `classifyLeaf` gains the root `content` copy case after the page-envelope check, `TABLE_HEADER_PATH` structure, `candidates[].` and `width`/`height` assets, `LINK_VALUE_PATTERN` link after the vocabulary lookup, then the action-id structure rule inside the bound-entry branch before the bound-entry copy default; `toTypedParagraph` strips `^\d+[.)]\s+`; `buildParagraphs` adds the `Label: body` pair to prose paragraphs and splits each typed value at blank lines after `stripHtmlComments` and CRLF normalization, each part with a unique id.
- `.../scripts/lib/coverage-core.ts`: `runCoverage` matches through a local `matchParagraph` that calls the shared `matchSentence` first and, on `MISSING`, compares word streams; `wordStream` removes `.`/`,` not flanked by digits, then every character that is not a letter or digit except kept digit-flanked `.`/`,`; eligibility is 2 or more words and at least `MIN_PROSE_CHARS` letters and digits (punctuation not counted).
- `.../INDEX.md`, `.../kit/fixtures/` (new fixtures; the three Buffalo scenarios `pass-render-shape-normalization`, `pass-word-stream-match`, `fail-word-stream-drop` rebuilt with invented copy).
- `.claude/hooks/tests/page-map-data-pairing.test.ts` (rewrite cases replaced by the verbatim side-by-side case and the one-file-two-routes halt), `.claude/hooks/tests/approved-render-coverage.test.ts` (rewrite case deleted).

Reference implementation (evidence, not a file to copy whole): Buffalo Exterminators working tree at "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators", same paths; its hunks are main plus the lock text. Its two word-stream fixtures hold a real client review and must not be copied.

Consumers that rely on the changed state:
- `composition-spine.test.ts` stage 12 (`runCoverage` over the stage-11 build, dropped-scalar red lane) and `writer-proof.test.ts` (typed render coverage): both write `_approved` claims explicitly, so verbatim pairing reads the same files (D map R2); stage 12 removes `Harrison plumbers` (two words, 16 letters and digits), which is eligible for the stream, so the removed label must remain missing even after stream matching (B).
- test-verify `subroutines/verify/render-coverage.md` runs `scripts/run-coverage.ts`; report shape (`RenderCoverageReport`) is unchanged.
- `mockup-paragraph-coverage` shares `matchSentence`, `normalizeText`, `MIN_PROSE_CHARS`: unchanged; the word stream lives in render coverage only.

Exclusions:
- `mockup-paragraph-coverage` files (lock #771 D3); never copy them from Buffalo (older install).
- Custom `thank_you_path` stems outside the archetype list (lock #774 `Not in scope:`).
- `section-shape-contract.ts` vocabulary and composition producers (`design-create-compositions`): no new role, no change to `shown`.
- Consumer repos (signposts 6a); Korvat's Shopify-left lines and site markers.
- `page-assembly.md` collection-entry wording (assembly-finalize chart).

Matcher details (B,D): the 2-word test counts whitespace-separated tokens of the normalized text that hold a letter or digit, as in the lock's code; only letters and digits count toward the 12-character floor; the stream keeps Unicode letters and digits plus a `.` or `,` whose immediate neighbors are digits, applied to both normalized strings, and the match is contiguous on the paired page.

Fixtures use the runner's existing `expected.json` keys `missing_counts` (per route) and `unclassified` (report total), per `verify-fixtures.ts` `ExpectedFixture` and `expectedMismatch`; isolate unclassified cases by route when the distinction matters; `verify-fixtures.ts` is not changed (B,D).

Verification (B): `bun run validators:verify-render-coverage-fixtures` (not part of `hooks:verify`; run by name), `bun test` on `page-map-data-pairing.test.ts`, `approved-render-coverage.test.ts`, `composition-spine.test.ts`, `writer-proof.test.ts`, then `bun run hooks:verify` and `bun run skills:typecheck`.

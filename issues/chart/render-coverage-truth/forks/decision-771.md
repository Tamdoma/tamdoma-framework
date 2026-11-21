# Seed decision #771: render-paragraph-coverage reports 957 false missing paragraphs on an ecommerce site: split

## Question

Tamdoma/tamdoma-framework#771, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z:
- author CastrumS: `permission` write; body editors CastrumS (write), ivanjuras (admin); `lastEditedAt` 2026-11-20T13:46:53Z; `userContentEdits.totalCount` at most 2, every edit before the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:771){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login.

Findings against this decision (2026-11-20, A's map and consultants B, D; facts with evidence, built on main's code):
- D5 as written leaves 12 false misses on Korvat (`listing-grid.filterIntro`, two blank-line paragraphs drawn in two places); the word stream cannot bridge the intervening text (B and D probes with Buffalo's `buildParagraphs` and `matchParagraph`). Consequence: Korvat's `development-render-verify` cannot reach `repairs: []` on these routes.
- D3's word stream drops decimal punctuation, so data `25,5 cm` matches a page showing `255 cm` (B probe, D probe R1). Consequence: a tenfold measurement change passes, contrary to D3's "a dropped or reordered word still misses".
Both buildable, not blocking; fixed by A in forks/lock-corrections.md under the operator's door words.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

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

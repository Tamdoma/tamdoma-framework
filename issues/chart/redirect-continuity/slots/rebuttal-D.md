# Rebuttal, redirect-continuity, slot D

Read 2026-11-12: slots/map-merged.md only. Evidence tiers: code = read at HEAD ee56902b25; probe = A's P1 in the merged map; doc = official page read 2026-11-12.

## Verified at HEAD

- V5 wording: "no `html_handling` is set anywhere" is too wide. Satellites set `drop-trailing-slash` (code, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, reader's grep, not re-read by me). Change to "no website project sets it". Rest: none.

## Mechanism

None.

## Probe P1

- P1 settles my open proof E2 at the local tier: rules win over slash handling, matching is case-sensitive, queries carry, chains do not collapse. It confirms F3 as written (`/about/ /about 301` works with no loop).
- Not probed: an old `.html` source that equals a built file (`/about.html /about 301`). Old static sites have these. Add one line to the leaf's proof.
- P1 says nothing about host hops, so it does not move item 6.

## Forks

- F2 dead URLs: "`excluded` emits no rule, so the platform answers 404" holds only if the project's `not_found_handling` returns 404. The Workers fixture sets `not_found_handling` (code, `dev-cf-workers-deploy/test/fixtures/static-baseline/wrangler.jsonc`, value not read). A single-page setting would answer 200, which is Google's soft 404 (doc, developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors). Change: the live check requests excluded rows and reports their status. This is B's position, against C's "not requested".
- F3 open question: I withdraw the cross-chart dependency. Verify keeps its own derivation from dist, made exact, as A and C say. Propose stays on `src/pages`, exact for static routes, and a `[slug]` target is proven at verify. This drops `collectAstroRoutes` from my removal list (my G5).
- F4 merge tag: "(A,D) when the extension contributes `approved_redirect_map_path`" is A's mechanism. My line said "when the project has an approved map". I accept A's. F1 and F5: none beyond the items below.

## Proposed split

- "No real dependency" is wrong for one pair. The live check asserts one 301, exact Location and a direct 200. P1's control shows a target written `/new/` gives 301 then 307. Until `exact-final-urls` lands, the freeze approves maps that the live check then fails after cutover, where nothing can be undone. That is an outcome dependency, not file overlap: `deployed-redirect-check` depends on `exact-final-urls`.
- I withdraw my other ordering (final URLs before reasons). That one is schema overlap only.

## Where slots differ

1. Entry format: plain lines. The real Buffalo file is already a table (merged V9), so the agent must cut it either way. A label and file hash keep the original traceable.
2. Query variants: collapse. P1 shows the platform matches the path and carries the query, so variants are one rule. Change from my map: the summary lists the collapsed variants, not only a count, so the agent can see pages that were identified by query (`/?p=123`).
3. Off-origin rows: I move toward B. Fold only the www/apex twin. Any other host stops the run and names the rows. No alias input: the agent removes or keeps lines in its own list. A silent drop loses a real old subdomain, and `_redirects` cannot serve another host (doc, developers.cloudflare.com/workers/static-assets/redirects/).
4. Final-URL rule: its own leaf, yes. Shared with link-final-url, no (see F3 above).
5. Live check home: go-live. A hand-run script is skipped under launch pressure. B's point that `technical-seo-fix` has no deploy phase stands, so write the check as one function that go-live calls and that blueprint names as a step.
6. http/www verdict: hold, narrowed. Fail only on a temporary hop or a final host that is not canonical https. Report the hop count, never block on it, since host rules run before `_redirects` and make two or three hops normal. A 302 host hop is a fact, not a judgment (doc, developers.google.com/search/docs/crawling-indexing/301-redirects). New block, so N4.
7. Retention: no date. Nothing would read a `keep_until`, and a launch record is a new artifact. The prior-map source already makes a dropped redirect an explicit exclusion.
8. Ordering: one dependency only, `deployed-redirect-check` after `exact-final-urls`. No transport dependency if the Workers probe is extended in place.

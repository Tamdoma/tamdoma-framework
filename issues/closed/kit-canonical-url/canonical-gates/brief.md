# Brief: canonical-gates

## What
Extend the blocking `sitemap-shape` gate (`scripts/verify-sitemap.js`) so every built page's parsed head is checked: an indexable page has exactly one canonical, og:url and twitter:url, each equal to its clean absolute sitemap URL. A noindex page has none. Extend `scripts/verify-404.js` so `dist/404.html` must carry a robots `noindex` token and none of the three tags. Paths are under `.claude/skills/dev-build-astro/`.

## Why
The reported build passed every check while emitting `.html` canonicals (#70). Without a gate, the next template regression ships silently.

## Credentials
None.

## Done-criteria
1. `bun run test:sitemap-shape` self-test cases fail on: a missing tag, a duplicated tag, a relative URL, a wrong host or base, a query or hash, a `.html` build suffix, one of three tags disagreeing, an explicit canonical pointing to another page, and any of the three tags on a noindex page. A correct flat and a correct split-sitemap site pass. Expected URLs in fixtures are hand-written.
2. The gate's expected value per page comes from the built file's route and (A,B) the build origin record of resolved site and base (see design), not from `pageUrl`, `normalizePathname`, ambient env or the sitemap host. A dirty sitemap entry fails even when all three tags repeat it.
3. A `verify-404.js` self-test fails on: no robots noindex, a `not-noindex`-style substring, noindex only in a comment or body, and each of the three tags present. `noindex, follow` in any case passes.
4. Tags are read with `node-html-parser` from the head. Tag text in comments or scripts is ignored.
5. `verification-gates.json` descriptions for `sitemap-shape` and `404` state the new checks, and `subroutines/phases/verification-gates.md` (:240, :292) matches.
6. `bun run test:mpa-navigation` passes with the fixture built by kit-canonical-helper. (A,B) A separate negative test builds a scratch copy of the fixture with its layout reverted to `Astro.url.href` and asserts `verify-sitemap.js` itself exits nonzero with the canonical finding. The copy is not left in the tree. This leaf owns that negative-test harness. The Playwright trace path is recorded in the implementation report.
7. `bun run test:sitemap-shape`, `bun run test:sitemap-finalizer` and `bun run lint` exit 0.

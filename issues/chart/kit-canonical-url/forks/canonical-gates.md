# Canonical gates

## Question
Q1. Does the build get a gate that fails when an indexable page's canonical, og:url or twitter:url differs from its clean sitemap route?

Q3. Is a page allowed to set an explicit `canonicalUrl` that differs from its own clean route, and what does the gate accept then?

Q4. Does the SEO library example (`libraries/seo-structured-data.md`), which lacks the layout's noindex condition (:44), follow the layout's noindex contract?

Q5. Does the gate block only the framework's post-build workflow, or also make a bare `astro build` fail?

Q2. Does `verify-404.js` also assert that `dist/404.html` has robots noindex and no canonical?

### Carries
- canonical-derivation taken 2026-09-29: "1a | 2b - add all of those opengraph modifications." One helper; canonical, og:url, twitter:url share it and noindex suppression.
- Q3 and Q4 raised by slot B in canonical-derivation.

## Findings
- No build gate reads page canonical (`verify-sitemap.js:12-92`, `verify-h1-meta-content.js`, `verify-schema-conformance.js`).
- `crawling-analysis.md:49-54` accepts any self-referencing canonical.
- `verify-404.js:13-35` checks existence, non-empty and no refresh redirect only.
- Peer exchange 2026-09-29: `slots/canonical-gates-A.md`, `-B.md`, `-merged.md`, `-rebuttal-B.md`. Agreed (A,B): extend `sitemap-shape` gate; extend `verify-404.js`. Overrides: A adopted B's equality rule (indexable pages only). SEO library noindex: settled by canonical-derivation Q2, not re-asked. New question from B: gate entry point (framework post-build gate vs bare `astro build`).

## Taken
2026-09-29 operator: "1a | 2a | 3a | 4a" (operator round numbering: 1 = Q1, 2 = Q2, 3 = Q3, 4 = Q5; Q4 settled by canonical-derivation Q2).
Q1: the blocking `sitemap-shape` gate (`scripts/verify-sitemap.js`) parses every built page's head. An indexable page carries exactly one canonical, og:url and twitter:url, each equal to its clean absolute sitemap URL from build-config site and base. A noindex page carries none. Expected values come from independent route evidence and frozen cases, never from the helper or `normalizePathname`. Foreclosed: a separate gate.
Q2: `verify-404.js` also requires a robots `noindex` token and zero canonical, og:url and twitter:url tags. Foreclosed: 404 checks inside the URL gate.
Q3: the `canonicalUrl` prop stays. On an indexable page a supplied value must equal the page's own clean URL or the gate fails with expected and actual. On a noindex page suppression wins. Foreclosed: cross-page overrides, removing the prop.
Q4 (SEO library example): settled by canonical-derivation Q2. The example gains `noIndex`, suppresses all three tags together and uses the helper.
Q5: the framework post-build gate blocks the workflow. A bare `astro build` exit code is unchanged. Foreclosed: consumer build wiring.

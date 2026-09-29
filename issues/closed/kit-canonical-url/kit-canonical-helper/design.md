# Design: kit-canonical-helper

## Binding decisions, verbatim
### kit-canonical-url / canonical-derivation
2026-09-29 operator: "1a | 2b - add all of those opengraph modifications."
Q1 (A,B): one shared kit helper derives the address from `Astro.url.pathname` and `Astro.site`. It removes exactly one terminal `.html` only where Astro appended it in the static file build, maps the root `index.html` to the base root, keeps base once, nested segments, case and encoding, drops query and hash, and leaves an already-clean path unchanged. The kit layout, `libraries/seo-structured-data.md` and `test/mpa-navigation/src/layouts/BaseLayout.astro` use it. Foreclosed: explicit per-page canonical, post-build rewrite, `build.format: 'directory'`.
Q2 (B): the kit layout adds `twitter:url` with the same helper value, suppressed on noindex pages like canonical and og:url. Interpretation of "all of those opengraph modifications": canonical, og:url and twitter:url all come from the helper and share noindex suppression in every surface that emits them. Foreclosed: leaving the kit without `twitter:url`.

### kit-canonical-url / canonical-gates
2026-09-29 operator: "1a | 2a | 3a | 4a" (operator round numbering: 1 = Q1, 2 = Q2, 3 = Q3, 4 = Q5; Q4 settled by canonical-derivation Q2).
Q1: the blocking `sitemap-shape` gate (`scripts/verify-sitemap.js`) parses every built page's head. An indexable page carries exactly one canonical, og:url and twitter:url, each equal to its clean absolute sitemap URL from build-config site and base. A noindex page carries none. Expected values come from independent route evidence and frozen cases, never from the helper or `normalizePathname`. Foreclosed: a separate gate.
Q2: `verify-404.js` also requires a robots `noindex` token and zero canonical, og:url and twitter:url tags. Foreclosed: 404 checks inside the URL gate.
Q3: the `canonicalUrl` prop stays. On an indexable page a supplied value must equal the page's own clean URL or the gate fails with expected and actual. On a noindex page suppression wins. Foreclosed: cross-page overrides, removing the prop.
Q4 (SEO library example): settled by canonical-derivation Q2. The example gains `noIndex`, suppresses all three tags together and uses the helper.
Q5: the framework post-build gate blocks the workflow. A bare `astro build` exit code is unchanged. Foreclosed: consumer build wiring.

### kit-canonical-url / existing-sites
2026-09-29 operator: "1a"
Leaves ship the helper, emitters and gates only. Already-built client sites keep their generated layouts. On each site's next workflow build the new gates block stale output, and the operator (or an authorized consumer repair) moves the site's URL tags onto the helper without replacing the layout, rebuilds, passes gates and deploys. Rollout timing is the operator's call. Foreclosed: an automatic migration step in `migrate-to-baseline.js`.

canonical-gates applies here only in its Q3 part (the `canonicalUrl` prop stays) and its Q4 part (the SEO library example follows the noindex contract). Its gate parts Q1, Q2 and Q5 are owned by canonical-gates.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

Interpretation: auth and secret rules do not apply. The fixture is a real Astro build, not a mocked render. No vanity tests: helper tests use hand-written expected URLs. Negative and edge cases are mandatory: root, nested, nested index, base, encoded, query/hash, dev-clean path, noindex page. The flow a crawler sees is the built HTML head. The end-to-end check is `bun run test:mpa-navigation`, which builds, serves and runs Playwright (headless Chromium, trace on, no video) and leaves a trace. No operator step.

## Leaf architecture
Owned surfaces (under `.claude/skills/dev-build-astro/`):
- New kit helper file, `kit/pattern-page-url.ts`, exporting `pageUrl`. Consumer path `src/scripts/page-url.ts`. Its rules are the canonical-derivation Q1 decision. (A,B) `pathname` and `site` alone are ambiguous: Astro emits `/docs/index.html` both for the root with base `/docs` and for route `/docs/index` with base `/` (`node_modules/astro/dist/core/build/generate.js:483-501`), and a real dev route ending in `.html` must keep it. So the interface also takes the configured base (`import.meta.env.BASE_URL`) and whether the page is a static build output (for example `import.meta.env.PROD`). The leaf fixes the exact signature and names it in its report. Base is never added twice.
- `kit/pattern-layout-template.astro` (:24-34, :78-92): default `canonicalUrl` from `pageUrl`, add `twitter:url`, keep noindex suppression for all three.
- `libraries/seo-structured-data.md` (:30, :40-62): same contract in the example, add `noIndex`.
- `test/mpa-navigation/src/layouts/BaseLayout.astro` (:33) and `test/mpa-navigation/src/scripts/page-url.ts` (byte copy), plus the head-tag check in `test/mpa-navigation/run.js`.
- `kit/README.md`, `kit/quickref.md` and `subroutines/phases/whole-skill-default.md` copy instructions.

Exclusions: `scripts/verify-sitemap.js`, `scripts/verify-404.js` and `verification-gates.json` (owned by canonical-gates). No change to `migrate-to-baseline.js` or to already-built client sites. No `build.format` change.

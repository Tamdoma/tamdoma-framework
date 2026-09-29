# Design: canonical-gates

## Binding decisions, verbatim
### kit-canonical-url / canonical-gates
2026-09-29 operator: "1a | 2a | 3a | 4a" (operator round numbering: 1 = Q1, 2 = Q2, 3 = Q3, 4 = Q5; Q4 settled by canonical-derivation Q2).
Q1: the blocking `sitemap-shape` gate (`scripts/verify-sitemap.js`) parses every built page's head. An indexable page carries exactly one canonical, og:url and twitter:url, each equal to its clean absolute sitemap URL from build-config site and base. A noindex page carries none. Expected values come from independent route evidence and frozen cases, never from the helper or `normalizePathname`. Foreclosed: a separate gate.
Q2: `verify-404.js` also requires a robots `noindex` token and zero canonical, og:url and twitter:url tags. Foreclosed: 404 checks inside the URL gate.
Q3: the `canonicalUrl` prop stays. On an indexable page a supplied value must equal the page's own clean URL or the gate fails with expected and actual. On a noindex page suppression wins. Foreclosed: cross-page overrides, removing the prop.
Q4 (SEO library example): settled by canonical-derivation Q2. The example gains `noIndex`, suppresses all three tags together and uses the helper.
Q5: the framework post-build gate blocks the workflow. A bare `astro build` exit code is unchanged. Foreclosed: consumer build wiring.

### kit-canonical-url / canonical-derivation
2026-09-29 operator: "1a | 2b - add all of those opengraph modifications."
Q1 (A,B): one shared kit helper derives the address from `Astro.url.pathname` and `Astro.site`. It removes exactly one terminal `.html` only where Astro appended it in the static file build, maps the root `index.html` to the base root, keeps base once, nested segments, case and encoding, drops query and hash, and leaves an already-clean path unchanged. The kit layout, `libraries/seo-structured-data.md` and `test/mpa-navigation/src/layouts/BaseLayout.astro` use it. Foreclosed: explicit per-page canonical, post-build rewrite, `build.format: 'directory'`.
Q2 (B): the kit layout adds `twitter:url` with the same helper value, suppressed on noindex pages like canonical and og:url. Interpretation of "all of those opengraph modifications": canonical, og:url and twitter:url all come from the helper and share noindex suppression in every surface that emits them. Foreclosed: leaving the kit without `twitter:url`.

### kit-canonical-url / existing-sites
2026-09-29 operator: "1a"
Leaves ship the helper, emitters and gates only. Already-built client sites keep their generated layouts. On each site's next workflow build the new gates block stale output, and the operator (or an authorized consumer repair) moves the site's URL tags onto the helper without replacing the layout, rebuilds, passes gates and deploys. Rollout timing is the operator's call. Foreclosed: an automatic migration step in `migrate-to-baseline.js`.

canonical-derivation applies here only as the expected output the gate enforces. Its helper and emitter work is owned by kit-canonical-helper.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

Interpretation: auth and secret rules do not apply. Gates run on real built output. No vanity tests: every self-test case pairs a defect with the failure it must produce. Negative and edge cases are mandatory and listed in done-criteria 1 and 3. The end-to-end check is `bun run test:mpa-navigation`, which builds the fixture, runs both gates and Playwright (headless Chromium, trace on, no video) and leaves a trace. No operator step.

## Leaf architecture
Owned surfaces (under `.claude/skills/dev-build-astro/`):
- (A,B) Build origin record: today the verifier gets only a project path (`scripts/verify-sitemap.js:62-92`), while the kit resolves site from env via `loadEnv` and base from config (`kit/pattern-astro-config-template.mjs:35-45`). This leaf owns a build-time record of the resolved `site` and `base`, written from Astro's config in an `astro:build:done` integration (the kit's existing sitemap-finalizer or page-map integration, or a new kit file), and read by the verifier. It owns the kit config template, the chosen integration file, its copy step in `subroutines/phases/whole-skill-default.md` and `kit/README.md`, and the fixture's `astro.config.mjs`. A build without the record fails the gate with a named finding. Re-reading ambient env or trusting the sitemap host is not allowed.
- (A,B) Existing-site repair instructions: a section in `kit/README.md` telling the operator to copy the `pageUrl` helper, move the three URL tags onto it, and install the record-producing integration, then rebuild. The missing-record finding names that section. Automatic migration stays excluded (existing-sites).
- `scripts/verify-sitemap.js`: new head check per built page, reusing the existing sitemap discovery (flat and split) and robots reader. Route identity comes from the built file path under `dist/` and the configured site and base, with the finalizer's nested `index.html` handling (`kit/pattern-sitemap-finalizer.cjs:65`) checked against the kit-canonical-helper frozen cases rather than trusted.
- `scripts/verify-404.js`: noindex token and zero-tag checks, parsed with `node-html-parser`.
- Self-test fixtures for both scripts, `verification-gates.json`, `subroutines/phases/verification-gates.md`.
- `node-html-parser` is already a root dependency (`package.json:127`).

Interface consumed from kit-canonical-helper: the fixture layout emits the three tags from `pageUrl` and suppresses them on noindex pages. This leaf never imports `pageUrl`.

Exclusions: helper and emitters (owned by kit-canonical-helper). A bare `astro build` exit code is unchanged. Already-built client sites are not rebuilt.

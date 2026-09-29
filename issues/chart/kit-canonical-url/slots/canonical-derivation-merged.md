# Merged: canonical-derivation

### 1 · How should each page work out its correct address?

Evidence (A,B): layout default `Astro.url.href` at `kit/pattern-layout-template.astro:32` (canonical :78, og:url :84); same default in `libraries/seo-structured-data.md:30` and `test/mpa-navigation/src/layouts/BaseLayout.astro:33`; `build.format: 'file'` with `trailingSlash: 'never'`; `site` always resolved (`kit/pattern-site-url.cjs`). (A) No page passes `canonicalUrl` (grep `canonicalUrl=` over `.claude/skills/dev-build-astro` *.astro and *.md, 2026-09-29); overrides are allowed by the prop at :24.
Evidence (B, verified by A): the kit layout emits no `twitter:url` (only twitter:card/title/description/image, :89-92); only the SEO library emits it (:59). `base` is commented out in the kit config (:44-45) but advertised.
Evidence (A,B): Astro 7.3.3 documents and implements `.html` in `Astro.url.pathname` under file builds (`config.d.ts:1250-1260`, `core/build/generate.js:469,483,500`, docs.astro.build build.format).
Evidence (B): the sitemap finalizer's `normalizePathname` (:85) serves noindex matching, and retained `<loc>` values come from `@astrojs/sitemap` route pathnames (`dist/index.js:60`). The rule matches, but the finalizer function is not a canonical API to import. (A had cited it as "the rule already exists"; the rule matches, the reuse does not.)

- **1a (recommended) (A,B)** One shared kit helper derives the address from `Astro.url.pathname` and `Astro.site`: remove exactly one terminal `.html` only in the static file-build context (the suffix Astro appends at `generate.js:477,500`, per B), preserving a legitimate `.html` route extension elsewhere, map the root `index.html` to the base root, keep base once, nested segments, case and encoding, drop query and hash, and leave an already-clean path unchanged (dev server). Canonical and og:url in the layout, the SEO library example and the test fixture all use it.
- **1b (A,B)** Every page passes its clean route explicitly. No filename reversal, but a new required prop at every call site, and the bug returns on the first omission.
- **1c (B)** Rewrite the tags after the build from the route list. A second HTML-writing stage, and dev output stays wrong.
- **Not recommended (A):** switching to `build.format: 'directory'` changes the deployed file layout and hosting behavior for every client site. B corrected A's claim that it changes every public URL: with `trailingSlash: 'never'` routes stay clean (`generate.js:473`).

Pitfalls (A,B): strip only one terminal `.html`, never every segment; do not collapse a nested `/x/index.html`, which is a real route in file mode; root must be the base root, not empty; no double base; never a localhost or request origin.

Disagreement: B would add `twitter:url` to the kit layout. A would not: the kit does not emit it today, so it cannot be wrong, and adding a tag widens scope. Held for the operator.

New material questions raised (B), moved to canonical-gates: whether an explicit `canonicalUrl` override that differs from the sitemap route is allowed (decides the gate's rule), and whether the SEO library example, which lacks the kit's noindex condition (:44), must follow the layout contract.

## B rebuttal applied
- F2 build-only suffix removal: accepted into 1a.
- F3 directory claim: A's claim corrected, B attribution removed.
- F4 attribution: override inventory attributed to A with search scope.
- F1 twitter:url: still disagreed. The chart destination and B's prompt scope name twitter:url, but the kit never emits it. Presented to the operator as question 2.

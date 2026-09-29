# Slot B prompt: kit-canonical-url / canonical-gates

Blind, independent, read-only on code; write only your output file. Do NOT read `issues/chart/kit-canonical-url/forks/`, the `## Agent findings` of INTAKE.md, or other slot files except `canonical-derivation-merged.md` and `canonical-derivation-rebuttal-B.md` (already shared with you).

## Intake
Same #70 source section of `issues/chart/kit-canonical-url/INTAKE.md`. Destination: every page built from the dev-build-astro kit emits canonical, og:url and twitter:url equal to its clean sitemap route, and a build gate fails when they differ.

## Current questions (one round)
Q1. Does the build get a gate that fails when an indexable page's canonical, og:url or twitter:url differs from its clean sitemap route?
Q2. Does `verify-404.js` also assert that `dist/404.html` has robots noindex and no canonical/og:url/twitter:url?
Q3. Is a page allowed to set an explicit `canonicalUrl` that differs from its own clean route, and what does the gate accept then?
Q4. Does the SEO library example (`libraries/seo-structured-data.md`), which lacks the layout's noindex condition, follow the layout's noindex contract?

### Carries (locks)
- canonical-derivation taken 2026-09-29, operator verbatim: "1a | 2b - add all of those opengraph modifications." One shared kit helper derives the address (strip only the build-appended `.html`, root to base root, keep base once); canonical, og:url and a new kit `twitter:url` all use it and share noindex suppression in every surface that emits them (layout, SEO library example, test fixture).
- Later fork (do not answer): whether rebuilding already-built client sites is in scope.

## Task
Same round shape as before (opening paragraph; per question: plain sentences with evidence paths, Research lines with tier/source/date/finding/what it changed, options Na (recommended)/Nb..., Pitfalls; one Challenge check; then `Other material forks or fog`). Number questions 1-4 as above.

Write to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/kit-canonical-url/slots/canonical-gates-B.md
Then stop.

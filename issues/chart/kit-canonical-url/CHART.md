# Chart: kit canonical URLs

## Destination
Every page built from the dev-build-astro kit emits canonical, og:url and twitter:url equal to its clean sitemap route, and a build gate fails when they differ.

## Forks taken
- [Canonical derivation](forks/canonical-derivation.md): one shared helper strips the build-added `.html`; canonical, og:url and a new kit twitter:url all use it.
- [Canonical gates](forks/canonical-gates.md): sitemap-shape gate checks all three tags per page; 404 gate checks noindex and no tags; overrides must equal own URL; framework workflow only.
- [Existing client sites](forks/existing-sites.md): out of leaf scope; gates flag old sites on next build, operator repairs and redeploys.

## Open forks
None.

## Fog
None.

## Off route
- Satellite 404 self-canonical: delivered by closed renderer-nav-chrome.
- Legacy satellite route: retired by closed legacy-route-retirement.
- Repairing and redeploying already-built client sites: operator rollout after merge (existing-sites 1a).

Handed off 2026-09-29

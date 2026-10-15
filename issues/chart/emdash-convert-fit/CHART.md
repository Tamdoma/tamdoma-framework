# Chart: emdash-convert-fit

## Destination
Converting a static Astro site to EmDash either succeeds without losing site behaviour or refuses up front with every incompatibility listed, never overwrites live SSR routes, and accepts project-defined section block types without framework file edits.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Fit scope](forks/fit-scope.md): Does conversion add a fit check with a minimum contract, a migration, or preserve integrations?
- [Route families](forks/route-families.md): Are route families configurable, never overwriting prerender=false?
- [Project block map](forks/project-block-map.md): Does a project add block types through its own validated rows file or rows derived from section data, and are same-role renderer variants supported or refused?

## Fog
- Security headers and preview noindex on EmDash pages (handed over 2026-10-16 by [workers-deploy-run headers owner](../workers-deploy-run/forks/headers-owner.md) Q2 2a, #254): EmDash pages are made by the Worker, so `_headers` never reaches them. The middleware would add noindex on hosts other than `canonical_host` and fall back to the csp library's baseline headers when `security.headers` is absent; `dev-build-emdash/scripts/write-profile.ts:570-571` writes `{}` today, and `dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:20-35` skips EmDash-owned paths.

## Off route
None.

# Brief: block-changes

## What

Four checks follow the URL Rule now in arch-create-ia `kit/contracts.md` (`## URL Rule`):

- test-audit-deliverable `libraries/rules/architecture.md` URL Depth counts each route's non-empty path segments against the URL Rule's limit of 2. Routes the IA keeps as existing live URLs are exempt. The combo exception and the forward-slash count go.
- `_shared/scripts/family-membership.ts` `resolveFamilies` raises `DUPLICATE_ROUTE` for writer-manifest routes that match once trailing slashes are stripped.
- dev-build-astro `scripts/reserve-offer.ts` refuses with `OFFER_ROUTE_COLLISION` an offer route that matches a `.page-map.json` route once trailing slashes are stripped.
- dev-build-astro `kit/pattern-page-map-writer.cjs` `writePageMap` throws `PAGE_MAP_BINDINGS_INVALID` when two different pages share a route, so `astro build` exits non-zero.

## Why

Tamdoma/tamdoma-framework#620 moved main services to root (`/<service>`), where offer pages and other root pages also sit. That issue closed when leaves build-routes and url-rule merged. Today the audit still allows 3 levels for combo pages and counts slashes. `DUPLICATE_ROUTE` compares raw strings, so `/about` and `/about/` pass. Offer reservation looks only at `src/pages` files, and a root rest route file serves its members without one file per route. Astro drops one of two pages that share a route, warns and exits 0 (measured 2026-11-14). The operator approved all four as changes to what blocks (N4 late items W1–W4, 2026-11-14T08:38:23Z).

## Done-criteria

1. `architecture.md` URL Depth says depth follows the arch-create-ia `kit/contracts.md` URL Rule: count each route's non-empty path segments, at most 2, and treat routes the IA's decisions keep as existing live URLs as exempt. Severity stays High. No combo exception, slash count, prefix check or shape check remains in that rule.
2. `DUPLICATE_ROUTE` fires for two writer-manifest routes equal after trailing slashes are stripped (bare `/` stays root), and its message names both raw routes. Routes that differ only in case, `.html` or `/index` are not folded.
3. `reserve-offer.ts` refuses with `OFFER_ROUTE_COLLISION` an offer route that equals a route in the site's `.page-map.json` after trailing slashes are stripped from both. With no page map present, today's result stands.
4. `writePageMap` throws `PAGE_MAP_BINDINGS_INVALID` when two bindings share a route after trailing slashes are stripped and belong to different owners, naming both routes, sources and data files. Two bindings are one owner when their `sources` name the same `src/pages` file and at most one of them has a non-null `unit_id`. An example is a status page bound once by its batch and once by finalize, which passes. Two members served by one family file both carry unit ids, so they fail. A real `astro build` of a fixture with such a pair exits non-zero.
5. Criteria 2, 3 and 4 apply one trailing-slash rule: criteria 2 and 3 through one exported function in `_shared/scripts/`, and the kit writer (copied into client sites, unable to import it) inline. The two agree on `/a` vs `/a/` (equal), `/` vs `//` (equal) and `/A` vs `/a` or `/a.html` vs `/a` (not equal).

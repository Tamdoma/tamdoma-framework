# Brief: emdash-routes

## What

dev-build-emdash converts a site whose named families are served by root rest route files (`src/pages/[...<param>].astro`, leaf build-routes) so each converted entry is served at its IA route:

- `scripts/lib/route-families.ts` classifies families from composition membership and `.page-map.json` bindings, not from `src/pages/<family>/[slug].astro` folders. Its three fit findings `TEMPLATE_NO_ROUTE`, `SSR_FAMILY_TEMPLATED` and `STATIC_FAMILY_NO_TEMPLATE` follow that classification. Legacy folder families keep today's conditions.
- The conversion groups each converted family's members, and custom pages deeper than one segment, into literal-parent buckets. Each bucket is one EmDash collection with pattern `/<parent>/{slug}` (root bucket `/{slug}`). `build-seed.ts` takes pattern and entry slug from the page-map route.
- Every conversion writes one served-route record, `src/emdash/route-collections.json`. The seed's `url_pattern`s, the handler's candidates, the route rules and the sitemap all read it.
- One root SSR handler, a new kit pattern placed at `src/pages/[...route].astro`, serves rule-built conversions. It replaces the per-family entry-route copies and the root `[slug].astro`, and looks entries up with `getEmDashEntry` per candidate collection.
- The sitemap resolves entry paths from the record only.

## Why

Tamdoma/tamdoma-framework#620 moved main services to root and put a service in a town at `/<service>/<town>`. That issue closed when leaves build-routes and url-rule merged. A site built under those leaves has root rest route files, so today `route-families.ts` finds no family folders and the conversion stops with `CONVERT_UNFIT` before any write. Without this leaf, sites built under the new rule cannot use the `emdash-cms` extension. `build-seed.ts` writes `"/" + templateType + "/{slug}"`, and the sitemap falls back to `/${collection}/{slug}`. Both guess a prefix the site no longer uses. The operator approved W5, the change to the three fit findings (N4 late items, 2026-11-14T08:38:23Z).

## Done-criteria

1. On a site with root rest route files, `route-families.ts` reads family membership from composition membership (`_shared/scripts/family-membership.ts` family key) and `.page-map.json` bindings:
   - `TEMPLATE_NO_ROUTE` fires for a template whose family has no member in `.page-map.json`.
   - `SSR_FAMILY_TEMPLATED` fires for a templated family whose bound dynamic route file is server-rendered.
   - `STATIC_FAMILY_NO_TEMPLATE` fires for a dynamic family route file (root `[...<param>].astro` or legacy `<family>/[slug].astro`) bound to members of no template family. Dedicated CUSTOM and SECONDARY page files and storefront families never trigger it.
   - A storefront family is one whose members' `data_file` lies under `src/data/products/`, `src/data/categories/`, `src/data/_approved/products/` or `src/data/_approved/categories/`. Its route file stays static and is never replaced. `build-seed.ts` static routes use the same test, so `dataFamily` reads past an `_approved/` segment.
   - A legacy folder-family site gets the same findings as today.
   - The `convert.md` finding table states the new conditions.
2. The route-family scan computes one bucket plan:
   - Converted family members, and custom pages deeper than one segment, are grouped by the parent path of their `.page-map.json` route, outer slashes stripped once.
   - Each group is one collection with pattern `/<parent>/{slug}`, and the root group uses `/{slug}`. The entry slug is the route's last segment, and a kept 3-segment URL is another parent.
   - A family's root group, or its only group, keeps the family slug as its name. Any other group is named family slug, `_`, then the parent segments joined by `_`, and the whole name goes through `toSchemaSlug` once (`services/termites` gives `service_location_services_termites`, and `3d-printing` gives `service_location_3d_printing`).
   - Custom pages at root stay in `pages`, and `/` keeps slug `home`. Deeper custom pages go to `pages_<parent>` collections that share the pages field plan.
   - A name clash, such as `a-b` against `a/b`, fails in the existing seed validation (`SEED_VALIDATE_FAILED`).
   - `build-seed.ts` takes each pattern and entry slug from this plan, so a standalone run needs no earlier output.
3. Every conversion writes the plan to `src/emdash/route-collections.json`:
   - Each parent (root as `""`) lists its served collections with their literal patterns in candidate order, `pages` first at root.
   - Legacy folder families appear as `/<dir>/{slug}`. The map is empty when nothing is served.
   - The handler's candidates and the sitemap's paths read this file at run time. The `routeRules` entries come from the same plan.
4. On rule-built conversions, `src/pages/[...route].astro` (new kit pattern) splits the request path into parent and last segment and tries the recorded candidates in order with `getEmDashEntry` until one returns an entry:
   - The walk over candidates is recursive, so no `getEmDash*` call sits inside a loop or callback, and the generated page passes `verify-emdash-queries.ts`.
   - It throws entry errors, applies the hit's cache hint, returns 404 for the home entry and for no hit, and renders as `pattern-emdash-entry-route.astro` does. It never calls `resolveEmDashPath`.
   - The converter removes the non-storefront root rest route files it replaces.
   - It writes one `routeRules` entry per bucket pattern (`<parent>/[slug]`, root `/[slug]`) at maxAge 300 and swr 86400.
   - Legacy folder-family conversions keep today's route files and rules.
   - dev-build-astro `kit/README.md` and `kit/quickref.md` give the handler's placement beside the existing entry-route lines.
5. The other conversion steps follow the plan:
   - The fit check (`lib/convert-fit.ts` replaced-file findings) treats the root rest route files the conversion replaces as replaced, so a rule-built site is not refused for them.
   - `fill-local.ts` maps each converted route to its bucket collection and last-segment slug, so `page-entry-map.json` names every converted route.
   - `export.ts` written paths include the handler and `route-collections.json`.
6. `pattern-emdash-sitemap-route.ts` `resolveEntryPath` resolves each entry from the record only:
   - The `/${collection}/{slug}` fallback is gone, and a collection the record does not list is left out.
   - A null or edited database pattern does not change the sitemap.
   - The sitemap lists the served indexable entry routes plus the retained indexable static routes, as today.
7. A fixture is converted by the documented conversion steps (write-profile, build-seed, fill-local) from a source site built with root rest route files:
   - The source holds root services `/bed-bugs` and `/ants`, service-location `/bed-bugs/amherst-ny` and a kept `/services/termites/amherst-ny`, storefront product `/products/skillet` (bound to `src/data/_approved/products/skillet.json`, as current page assembly writes), static pages, an offer route and `sitemap.xml`.
   - A local EmDash server then serves the result, and every route in `.page-map.json` is requested.
   - Each converted route answers 200 with its own entry, and `/products/skillet` answers from its kept static file.
   - Static pages and the offer route answer as before.
   - `sitemap.xml` lists the criterion-6 set.
   - An unknown path answers 404.

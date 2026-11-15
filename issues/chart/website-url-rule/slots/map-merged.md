# Merged opening map: website-url-rule (#620)

Sources: slots/map-A.md, map-B.md, map-D.md (blind, HEAD 25067ae595). C dropped before returning (pi quota 429). Tags name the slots that wrote the line.

## State at HEAD

- M1 The old rule is prose in about 12 to 17 files, not 5: arch-create-ia `kit/contracts.md` URL Depth Rules and registry rows, `kit/process-local.md`, `kit/process-national.md` (`max_depth: 4`), `kit/process-ecommerce.md` (`max_depth: 5`), `kit/process-ecommerce-addon.md` (`/shop/[category]/[product]`), `subroutines/structure/url-design.md` (URL Depth Rules by Scope, an upward `max_depth` override), mapping `plb-locations.md`, `sab-service-areas.md`, `solution-hierarchy.md`, `content-hub.md`, `product-catalog.md`, `libraries/location-page-guide.md`, `libraries/ecommerce-ia-guide.md`; blueprints national-brand and ecommerce; test-audit-deliverable `rules/architecture.md` URL Depth (High); `_shared/libraries/r1-r7-execution-method.md` (read only by journey-strategy, never by the IA writer) (A,B,D). test-audit-technical-seo `site-architecture-guide.md` Site Depth mixes click depth with path depth and counts home as level 1 (B,D).
- M2 No single file reaches all four IA routes today in the way a rule needs: `context-build.ts` `buildContext` injects kit quickref and contracts on every route (B); D read `always.libraries` empty and process files loaded per scope; targeted runs only `apply-change` with all seven libraries, including the 3-level instruction in `location-page-guide.md` (B,D).
- M3 No website code checks depth or the `/services/` prefix (A,B,D). Route readers work for any route: `map-unit-types.ts` `classify` (exact `/`, `/about`, `/contact`, `/privacy`, `/terms`, national `/pricing` first, then TYPE), `mapRows` unit ids (last segment, collisions renamed), `check-keyword-duplicates.ts`, `family-membership.ts`, Astro navigation, page-map, sitemap and href-gate scripts, technical-SEO inventory scripts (A,B,D). B probed `mapRows` in memory: `/bed-bugs`, `/bed-bugs/amherst-ny`, `/ants/amherst-ny` map to service pages with unique ids.
- M4 One producer re-creates the old shape: dev-build-astro `subroutines/phases/page-assembly.md` Named Template Types puts each family at `src/pages/[collection]/[...slug].astro` and records each route "from the entry slug under the collection route prefix"; `phases/whole-skill-default.md` Service Page Template builds `/services/${slug}` links; `kit/README.md` allows `src/pages/[slug].astro` for a `/{slug}` pattern with no guidance for two root families or `/<service>/<town>/`; `kit/emdash/pattern-emdash-sitemap-route.ts` `resolveEntryPath` defaults to `/${collection}/{slug}` (B,D; A confirmed page-assembly steps 2 and 8). A built route that differs from the IA route stops the build late at the href gate (A).
- M5 `map-unit-types.ts` `has_child_pages` comes from path descent: a `/services/` hub over root services gets `false`, so `custom-page.md` Step 6 writes no Overview section (D).
- M6 URL uniqueness is prose plus an illustrative JS block in `url-design.md` URL Uniqueness; `parseIaRows` drops a second row with the same route and TYPE silently; two rows with one route and different TYPEs both pass and both map to `core-pages/contact-2.md` (B probed); `family-membership.ts` `DUPLICATE_ROUTE` fires later, at composition (B,D). Root names a service slug can hit: `URL_RULES` routes, hubs (`/locations`, `/service-areas`, `/services`, `/solutions`, `/industries`, `/resources`, `/blog`, `/shop`, `/products`, ...), non-indexable archetypes (`search`, `thank-you`, `confirmation`), commerce functional pages, landing-page offers at root `/<slug>` (`offer-routes.ts`; `reserve-offer.ts` sees static page files only) (D).
- M7 `routeParent` in `batch-size-fit.ts` has one user, `siblingHeroes`; root services make every root page a sibling. rewrite-sibling-check owns it and proposes removing `sibling_heroes` whole (N4 late item, pending) (A,B,D).
- M8 Fixtures and recordings: 680 to 723 matching files under test or fixture paths; none must change for the rule to hold because no code checks depth or prefix (A,B,D). Four proof harnesses (`run-batch-lane-trace.ts` and three others) seed `/services/` routes as arbitrary data (A,B,D).
- M9 The architecture audit pack maps High to `needs-revision` (B); no website blueprint dispatches test-audit-deliverable, it runs when the orchestrator routes to it (D; A confirmed: 0 hits under `workspaces/website`). The pack's depth rule is scoped by `target_skill`, so a national IA with 3 levels already breaks it as written (A).
- M10 The operator's own records in the consumer (A read both 2026-11-14): `url-structure.md` (the rule) and `url-structure-existing-urls.md` (operator 2026-11-12): existing URLs on a rebuilt site keep their paths, the rule applies to new URLs, `/services/` stays as the hub page URL, `/locations/` and `/near/` keep their prefixes; reason: Google does not rank by depth, so moving 64 ranking URLs adds redirects for no gain. The amended IA (D20) has 52 three-segment kept URLs and new pages in the new shape; 4 new town pages have no page at their parent path (B,D).
- M11 Satellite (seo workspace) has its own enforced cap (depth 3, home = 0) and code; landing-page offers use `/<slug>/v/<variant>`. Both are outside the website blueprints (A,B,D). technical-seo-fix is in the website workspace but audits an existing site (A).
- M12 No open leaf touches these surfaces (A,B,D). Related charts: rewrite-sibling-check (`routeParent`), redirect-continuity (old URLs, handed off), link-final-url (route spelling), ecommerce-keywords (IA check script, keyword-ownership closed) (D).
- M13 Existing-URL machinery: the redirect-continuity extension and `build-redirect-inventory.ts` (closed leaf supplied-url-inventory) build an inventory of a rebuilt site's live URLs; the IA has no notion of existing URLs today (A).

## Outside evidence

- Google Search Central URL structure guidance (updated 2026-10-21) and ecommerce site structure (2025-12-10): simple descriptive paths; no depth limit; structure is inferred mainly from links (B,D).
- John Mueller 2018 ("we don't count slashes", click depth matters), 2021 ("no benefit to an artificially flat URL structure", URLs are identifiers), 2024 ("make a useful structure") via SEJ and Search Engine Roundtable (D).
- Joy Hawkins (Sterling Sky), Local Search Forum 2020-2021: flat `domain.com/brooklyn-leaks`; do not change a URL that ranks (D). Ahrefs (Despina Gavoyannis, 2023-12-22): `/service/location` for a small single-area business, `/location/service` for multi-location (D); Ahrefs SEO-friendly URLs (2021): subfolders as needed, folder count is not crawl depth (B). Whitespark (Miriam Ellis 2025-12-18 / 2026-01-21; Dani Owens 2024): city and phrase in the URL; prefer service pages plus area pages over a full service-by-city matrix (B,D). Marcus Miller (Bowler Hat, 2015): `/locations/city/` (B).
- Agreement: no ranking gain from either depth; do not move ranking URLs for structure alone; keep browse structure in links and breadcrumbs. Disagreement: flat hyphen (Hawkins) versus nested (Ahrefs), location-first for multi-location (Ahrefs) (B,D).

## Options and slot positions

- Rule home: `kit/contracts.md` section, already injected on every route, audit reads it (A,B); one `_shared/libraries` file loaded on all four routes and by the audit (D, B's alternative); a script (rejected: more parts, a new block by default) (A,D).
- `/services/`: hub page only, nothing under it, category hubs at root `/<category>/` (A,B,D). Service under its category hub `/<category>/<service>/` forces hyphen town pages (D).
- Geo prefixes `/locations/`, `/service-areas/`, `/near/` stay (A,B,D).
- Combo spelling: `/<service>/<town>/` by default, hyphen form allowed when the service is not at root or a record says so (A,B,D); must `/<service>/` exist when its town page does (D).
- National: keep `/solutions/<s>/`, `/industries/<i>/`; features as `/solutions/<s>-<feature>/` or sections; articles at `/blog/<slug>/` or `/resources/<slug>/` (B,D); root `/<solution>/<feature>/` (A, B O2).
- E-commerce: `/products/<slug>/` always, categories as flat slugs under `/shop/` or `/collections/` (B,D; A leaned the same); `/<category>/<product>/` rejected (moves on recategorization, two URLs for multi-category) (B,D).
- Count: non-empty path segments, home = 0, cap 2 (A,B,D); satellite and landing-page offers out (A,B,D); technical-seo-fix out (A).
- Kept URLs on a rebuild: existing live URLs keep their path, rule applies to new URLs (D; M10 operator record).
- Audit pack: cite the rule, drop the combo exception, keep High (B,D); delete the rule since no blueprint runs it (D option); every option changes what blocks (A,B,D).
- Uniqueness and reserved names: producer text over the complete route set (A,B); extend the IA's existing script step (D); a new refusal changes what blocks (A,B,D).
- Build routes: one route owner emits members at their exact IA routes and dispatches to family renderers (B O1); per-family route files (B O2); derived prefixes (rejected, keeps the fragile derivation) (B). Needs a small real Astro build (B,D).
- Examples: change every example an agent copies (IA templates, write-content route templates, design-create-compositions, dev-build-astro, schema-recommendations-template, site-architecture-guide); leave fixtures, recordings and proof seed data (A,B,D).
- #617: rewrite-sibling-check owns `routeParent`; no grouping workaround here (A,B,D).
- Leaves: one (A,B, with an optional build split after measurement); three: rule record, checks (only on operator yes), build shapes (D).

## Pitfalls

- Root slug collisions (A,B,D): removed by a reserved-root list in the rule and the IA uniqueness step over the whole route set.
- Drift back into many copies (A,B,D): one rule home; other files cite it; examples carry slugs, one worked example per scope in the rule home (D).
- Build re-creates `/services/` (B,D): removed by the build leaf emitting exact IA routes.
- Hub loses Overview copy (D): `has_child_pages` must not depend on path descent for a hub that lists root pages.
- Moving ranking URLs on a rebuild (B,D, M10): removed by the kept-URL rule.
- Town page without a parent page (D): the rule requires `/<service>/` to exist when `/<service>/<town>/` does, except kept old URLs.
- Paid IA recording before the patterns are settled pins the wrong shape (D).
- Smuggling new blocks through example cleanup (B): every block change goes to the needs sheet.

## External operations

- Paid `arch-create-ia` sessions (N1, `claude-opus-5-5` medium) to show a written IA follows the rule (A,B,D); free first: segment and root-name counts over the consumer's real IA with `parseIaRows` (D).
- Paid architecture audit run, only if its rule changes and a criterion promises audit acceptance (B,D).
- Local Astro build (installed astro 7.3.3 in the framework repo) for the build route shape, free (B,D).
- No DNS, deploy, registrar or live-site call (A,B,D).

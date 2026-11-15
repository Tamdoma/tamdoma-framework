# Fork notes: emdash-routes (slot D)

Blind. HEAD `7dcdb4aa23`. Framework paths under `.claude/skills/` unless stated. emdash paths under `node_modules/emdash/` (1.0.1).
Tiers: T1 inspected file, T1m measured here 2026-11-14, MK model knowledge.

## Probe (T1m)

Scratch `/tmp/claude-1000/emdash-routes-D/`, node 26, framework `node_modules` through a symlink, one local SQLite file. No network, no Cloudflare, no deploy, no import. Scratch deleted after the run, `ls` shows no match. No repo file touched.

- P1 `compileUrlPattern`:
  - `/{slug}` gives `^\/([^/]+)$`. It matches `/botox`, not `/botox/summit-nj`.
  - `/botox/{slug}` matches `/botox/summit-nj` with slug `summit-nj`.
  - `/services/rat-exterminator/{slug}` matches the kept 3-segment URL with slug `north-buffalo-ny`.
  - `/{service}/{slug}` compiles, with params `service` and `slug`.
  - `/{service}-{slug}` throws "URL patterns allow only one placeholder per path segment".
- P2 `interpolateUrlPattern` (the builder behind menus, redirects and public URL surfaces):
  - pattern `/{slug}`, slug `botox/summit-nj` gives `/botox%2Fsummit-nj`. The slash is encoded.
  - pattern `/botox/{slug}`, slug `summit-nj` gives `/botox/summit-nj`.
  - pattern `null` gives `/<collection>/summit-nj`. emdash itself guesses the collection prefix.
- P3 `validateSeed` then `runMigrations` and `applySeed` on the SQLite file, five collections:
  - The same entry slug `summit-nj` in two collections is accepted and stored in both.
  - An entry slug with a slash (`botox/summit-nj`) is accepted and stored as written.
  - The slug `about` in both `pages` and `service`, each with pattern `/{slug}`, is accepted. emdash has no uniqueness across collections.
  - Two collections holding the same `url_pattern` are accepted.
- Not measured: `resolveEmDashPath` and `getEmDashEntry` in a running server. They need the Astro runtime. The leaf's proof is the existing local server path (`dev-build-emdash/scripts/fill-local.ts`, `startLocalEmDash`).

## Q1 Exact IA routes with distinct entry identities

### Pick: one collection per family and parent path, literal-prefix pattern, slug = last segment

- Shape:
  - The conversion groups each converted family's members by the parent path of their `.page-map.json` route (everything before the last segment).
  - Each group is one collection. Its pattern is `<parent>/{slug}`. Its entry slug is the route's last segment.
  - Examples: `/botox` goes to `service`, pattern `/{slug}`. `/botox/summit-nj` goes to a `service_location` collection for parent `/botox`, pattern `/botox/{slug}`. `/fillers/summit-nj` goes to its own collection. A hyphen page `/botox-summit-nj` goes to the root group. A kept `/services/rat-exterminator/north-buffalo-ny` gets pattern `/services/rat-exterminator/{slug}`.
  - All groups of one family share that family's field plan, built once from its template.
- Entry routes:
  - One copy of `pattern-emdash-entry-route.astro` per parent path, at `src/pages/<parent>/[slug].astro`.
  - The root copy `src/pages/[slug].astro` is filled with the ordered list of every collection whose pattern is `/{slug}` (`pages` first, then root family groups). It loads the entry from the first listed collection that has the slug. The template body is otherwise the same, because `Sections` renders any collection's blocks.
  - `routeRules` gets one line per parent path, as today.
- Sources that change:
  - `build-seed.ts`: pattern and entry slug come from the page-map route. Today the pattern is `"/" + templateType + "/{slug}"` and the slug is the data file name.
  - `route-families.ts`: a family is a template type with page-map members. Its route file comes from the page-map entry's sources, not from `src/pages/<family>/[slug].astro`. The converter removes the static `src/pages/[...<param>].astro` files it replaces.
- Reason:
  - It uses only what emdash 1.0.1 supports and what P1 to P3 measured. Every emdash URL consumer (redirect on slug change, preview URL, menus, emdash's own sitemap) computes the true URL from the pattern.
  - Identity is collection plus slug, so repeated towns do not collide (P3).
  - No prefix is derived from a type name. Kept 3-segment URLs fit the same rule, which closes a gap that predates the URL rule.
  - An editor who adds a town page inside an existing group gets the right URL with the auto slug.
- Cost:
  - More collections. One per service that has town pages, each with the same fields. The admin lists them separately.
  - A town page for a service that has no group yet needs a new collection and route file, which is a conversion step, not an editor action.
  - `TEMPLATE_NO_ROUTE` changes its condition (template with no page-map member). That is a change to a refusal, so it is the operator's decision (signpost 4a).

### Rejected

- O1 one collection per family, slug = full route with a slash, pattern `/{slug}`.
  - emdash encodes the slash (P2), so its redirects, preview URLs and content-reference menu links point at `/botox%2Fsummit-nj`.
  - Its own matcher cannot match the entry (P1).
  - An editor-made entry gets a `slugify` slug with no slash and lands at root.
  - Storage accepts a slash only because nothing validates the slug (P3). That is not a contract.
- O2 hyphen slug plus a stored route field, pattern null.
  - emdash then guesses `/<collection>/<slug>` for every consumer (P2).
  - The framework would need its own resolver for each of them. That is a second URL system.
- O4 `/{service}/{slug}` in one collection.
  - It compiles (P1), but `resolveEmDashPath` looks up by `params.slug` only and the table is unique on slug per locale. Two services cannot share a town.
- One root rest entry route calling `resolveEmDashPath` for every collection.
  - Fewest files, but `verify-href-gate.js` `routePattern` turns a server-rendered rest route into `.+`. Every missing internal link would become `unproven` instead of broken. That weakens a check.
  - It also rests on the one call the probe could not measure.
- Keep `/<templateType>/{slug}`.
  - Conversion changes URLs and cannot express `/<service>/<town>/`.

### Evidence

- T1m P1 to P3.
- T1 `src/query.ts` `resolveEmDashPath`: first collection in order whose pattern matches and whose entry exists, lookup by `params.slug` only. Read 2026-11-14.
- T1 `src/i18n/resolve.ts` `interpolateUrlPattern`: `encodeURIComponent(slug)`, null pattern falls back to `/${collection}/{slug}`. Called by `database/repositories/redirect.ts` `createAutoRedirect` and `menus/index.ts` `resolveContentUrl`.
- T1 `src/database/migrations/019_i18n.ts`: `UNIQUE(slug, locale)` per content table.
- T1 `src/seed/validate.ts`: collection slug must be a letter, then lowercase letters, numbers, underscores. Duplicate collection slugs are refused. Entry slug is only checked to be a string.
- T1 `dev-build-emdash/scripts/build-seed.ts`:
  - Family plan `urlPattern` and family entry slug as quoted above.
  - Page entries use `comp.page.slice(1)` as slug.
  - Menus are seeded as `type: "custom"` items with literal URLs, so menus do not depend on the pattern today.
- T1 `dev-build-emdash/scripts/lib/route-families.ts` `familyDirs`, `templateWithoutRouteFindings`.
- T1 `dev-build-emdash/scripts/write-profile.ts`: writes `family.route` from the entry pattern and one `routeRules` line per family.
- T1 `dev-build-astro/kit/emdash/pattern-emdash-entry-route.astro`: `getEmDashEntry("[COLLECTION]", slug)`, generic `Sections`.
- T1 slots `build-routes-B.md` Q2 (B measured zero families and two `TEMPLATE_NO_ROUTE`), `build-routes-rebuttal-C.md` Q2.
- MK: on server-rendered routes Astro picks one file per path and does not fall through. Unmeasured.

### Pitfalls

- Two root collections hold the same slug. emdash accepts it (P3) and the first listed wins silently.
  - At conversion it cannot happen if routes are unique, which is the duplicate-route question in fork blocks.
  - After conversion an editor can create one. Removed only by the fixed list order (`pages` first) being stated in the route file. A new refusal is the operator's.
- Collection names. The slug rule allows no hyphen and 63 characters.
  - Removed by one naming line: a family with one group keeps the family slug, which keeps today's names. Otherwise family slug, underscore, parent path through `toSchemaSlug`.
  - A clash or overlong name already fails loudly in `validateSeed` or the schema API.
- Custom pages deeper than one segment. `pages` uses `/{slug}` with slug `about/team`, which no `[slug].astro` serves.
  - This exists today and the rule allows 2-level pages.
  - Removed by putting `pages` members through the same grouping.
- A static rest file left beside the entry routes. Removed by the converter's write list naming it for removal.
- Trailing slash. IA routes end in `/`, the kit uses `trailingSlash: 'never'`. Removed by stripping outer slashes once when the group is formed.
- Offer routes (`src/pages/<offer-slug>.astro`) share the root level. A static file wins over `[slug]`, and `OFFER_URL_TAKEN` already exists. Whether it sees family members at root is a blocks item.
- Already converted sites keep their copied files and patterns. Out, per signposts.

### Unasked

- Does the admin let an editor move an entry between collections? If not, moving a town page to another service is delete and recreate.
- Should the leaf's proof be a local server run that requests each seeded route and compares the list with `.page-map.json`? I found no existing converted-versus-static route parity check. `add-offer.ts` uses the static build only for the offer's own routes.

## Q2 `resolveEntryPath` on a null `url_pattern`

### Pick: null resolves to no path, the entry is left out, and the sitemap logs the collection name once

- Reason:
  - Under Q1 the seed writes a pattern for every collection that has an entry route. A routable collection with a null pattern then has no route file from the conversion, so nothing serves it. Leaving it out is correct, not a loss.
  - The log line makes the one remaining case visible: a hand-added route for a collection created in the admin.
  - No prefix is guessed.
- Cost: one warning line in the copied sitemap route. Future collections made in the admin stay out of the sitemap until they get a pattern.

### Rejected

- Keep `/${collection}/{slug}`. It advertises a URL no route may serve, and it is the derivation the rule removes.
- Throw, so the sitemap returns an error. One admin-made collection would take down the sitemap for the whole site.
- Read a route stored on each entry. That is O2's second URL system.
- Plain deletion with no log. It meets "no guess" but leaves the drop silent.

### Evidence

- T1 `kit/emdash/pattern-emdash-sitemap-route.ts`:
  - `resolveEntryPath`: fallback, `{slug}` replaced only, null returned when a `{` remains.
  - GET handler: reads `slug`, `url_pattern` where `routable = 1`.
- T1m P2: emdash's own builder uses the same guess for null. After the change the kit sitemap and emdash's redirect and preview builders disagree for a null-pattern collection. That is acceptable only because the seed never writes null.
- T1 `kit/README.md`: the sitemap pattern is copied byte-unchanged, so the change reaches future conversions only.
- T1 `dev-build-astro/scripts/verify-sitemap.js`: `SITEMAP_MISSING_ROUTE` exists for expected routes missing from the sitemap. I did not read how its emdash runtime builds the expected list.

### Pitfalls

- A collection seeded without a pattern by mistake drops every entry. Removed by `build-seed.ts` having no code path that omits the pattern for a routable collection, plus `SITEMAP_MISSING_ROUTE` if its emdash runtime compares against `page-entry-map.json`.
- A pattern with `{id}` or a date token still returns null today with no log. Same log line covers it.
- emdash ships its own `sitemap-[collection].xml.ts` with the same fallback. The kit's flat sitemap owns the path. Unverified that the emdash route is unreachable on a converted site.

### Unasked

- Should a collection with no entry route be seeded `routable: false`, so the sitemap query never sees it? That would make the null case unreachable without any new branch.

## Collected

- U1 Operator decision: `TEMPLATE_NO_ROUTE` gets a new condition (signpost 4a).
- U2 Leaf proof: a local server run comparing served routes with `.page-map.json`, since `resolveEmDashPath` and `getEmDashEntry` were not measured.
- U3 Fork blocks: root duplicates across collections and offer routes against root family members.
- U4 `pages` deeper than one segment is broken today and should go through the same grouping.

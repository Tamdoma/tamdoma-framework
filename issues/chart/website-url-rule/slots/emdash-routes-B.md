# EmDash routes: blind notes B

2026-11-14. Inspected HEAD `7dcdb4aa23420236e79abd69f1cb8551fbcfddad`, installed EmDash 1.0.1. Read this fork's Question/Carries, build-routes Findings/Taken, blocks Question/Carries and the permitted earlier Q2 notes. No peer emdash-routes notes read. T1 below means operator record, T3 means inspected code, official documentation or a direct local observation. Paths begin at `.claude/skills/` unless otherwise specified.

## Q1: collection and route representation

1. **Pick: partition each converted family by the literal parent path of its actual member routes.** A bucket owns one collection with pattern `<literal-parent>/{slug}`; its entries use the final path segment as their slug and keep distinct collection/entry identities. The root bucket uses `/{slug}`. This represents both new and kept paths without a custom per-entry URL field or a change to EmDash's pattern language. All buckets reuse the family's existing schema/block mapping and can use EmDash's existing admin `group` to remain together.

   | Family route | Bucket pattern | Entry slug |
   |---|---|---|
   | `/bed-bugs`, `/ants` | `/{slug}` | `bed-bugs`, `ants` |
   | `/bed-bugs/amherst-ny` | `/bed-bugs/{slug}` | `amherst-ny` |
   | `/ants/amherst-ny` | `/ants/{slug}` | `amherst-ny` in another collection |
   | kept `/services/bed-bugs/old-town` | `/services/bed-bugs/{slug}` | `old-town` |
   | `/locations/buffalo-ny` | `/locations/{slug}` | `buffalo-ny` |

   Classify static families from template composition membership and `.page-map.json` bindings, not their directory names. Each binding's exact route and data file determine its seed entry. `route-families.ts` must recognize the taken root-rest shape through those relationships; do not rename data collections to URL prefixes or scan unrelated data JSON into the seed. `build-seed.ts` emits the bucket's explicit pattern, not `/<templateType>/{slug}`.

   After conversion use one root SSR entry handler to resolve the matching bucket/entry and render the existing block registry. Static home, 404, sitemap, offers and intentionally retained storefront routes keep their roles. The static build's one-rest-file-per-family decision does not establish that overlapping SSR files dispatch correctly. Update the kit entry pattern and README/quickref placement instructions together.

   **Cost:** more collections, potentially one town-page collection per service and a few kept-prefix buckets. Collection identifiers need stable allocation and labels, bounded by EmDash's 63-character schema-slug contract. Do not use the probe's encounter-order numeric names as a production identity scheme. Allocation belongs to the one generated conversion plan, reused by schema, entries, profile and fill; it is not a second manually authored route policy.

2. **Rejected shapes:**
   - One mixed-depth collection with `/{slug}` cannot match its town paths. Putting `/` inside a slug does not make the compiler token match another segment.
   - `/{service}/{slug}` in one collection does not distinguish the two Amherst entries: `resolveEmDashPath` looks up only the final matched slug, not service+slug. It also cannot generate that first token from the entry slug using the kit's current sitemap resolver.
   - One collection per page is unnecessary. Group by the literal parent, so normal main services share their root collection and a service's town pages share another.
   - A custom `public_path` field plus a new query/router/menu/permalink system would bypass existing collection-pattern behavior and add more mechanisms than the bucket shape.
   - Keeping independent root SSR files for multiple collections leaves route selection to Astro before the CMS entry is resolved. Use one owner at that boundary. Its implementation must preserve error and cache behavior, not merely return an entry.

3. **Evidence:** T3, P1 below validates six collections/seven entries and resolves every exact path, including duplicate final town slugs and a kept three-segment path. Installed `node_modules/emdash/src/schema/url-pattern.ts` `compileUrlPattern` matches tokens as single segments; `src/query.ts` `resolveEmDashPath` looks up `params.slug`. `src/seed/types.ts` supports collection `group`; `SchemaRegistry.listCollections` orders collections before resolution. Current framework `dev-build-emdash/scripts/lib/route-families.ts` uses directory-based classification; `build-seed.ts` builds pattern and entry slug from template/data-file names. T3, [official collections documentation](https://docs.emdashcms.com/concepts/collections/), read 2026-11-14, confirms collection slugs are immutable through the admin, their character/length limits, grouping, and one placeholder per segment. Installed code, rather than a different live docs version, establishes the 1.0.1 behavior here.

4. **Pitfalls and removal:**
   - **Error loss:** do not replace the current entry handler with an unchecked call to `resolveEmDashPath`. P2 observed a real `getEmDashEntry` provider error become `null` in that helper because it discards `error`. It also returns no `cacheHint`. Resolve the generated literal-parent candidates with the existing `getEmDashEntry` contract, preserve errors and tag its cache hints before rendering. The bucket shape has a simple parent-plus-one-slug contract; it does not require a general copy of EmDash's arbitrary-pattern router.
   - **Root ambiguity:** pages and services may both use `/{slug}`. P1 proves that a missing entry in one collection can fall through to the correct collection. It does not prove collisions cannot occur. Initial full-route uniqueness belongs to blocks. A new CMS publish-time or runtime duplicate refusal would also be a new decision under signpost 4a, not an implicit addition here.
   - **Admin growth:** grouping avoids scattering town collections through the top level. A new town in an existing service bucket works without rebuilding a seeded route list, measured in P1. A new service that also needs a new town prefix needs a new bucket/schema through the supported structural change process. Do not promise that arbitrary new structural prefixes appear from a title edit.
   - **Kept URLs:** bucket the actual parent at any kept depth rather than flattening it on conversion. Do not migrate already converted sites.
   - **Parity:** static/converted route fidelity must remain the acceptance criterion. P1 is not a full conversion, preview, cache or renderer acceptance run. Existing `dev-build-emdash/test/route-fidelity.test.ts` and converter fit/seed/profile tests are the relevant delivery surfaces, not a new remote proof obligation.

5. **Unasked:** settle the stable bucket-to-collection identity record before handoff, including interruption/rerun behavior and admin labels. Also specify whether the new SSR owner follows later admin edits to collection URL patterns or only patterns emitted by this conversion. My recommendation for this leaf is the generated literal-parent contract, with structural URL changes handled explicitly, matching the existing converter's code-owned route placement. Do not promise arbitrary CMS pattern editing while implementing only this restricted representation. The source probe's generic resolver establishes bucket identity feasibility, not a safe production handler with complete error/cache propagation.

## Q2: null collection patterns

1. **Pick: every newly converted routable bucket gets its explicit measured pattern. A routable null pattern does not resolve to an invented sitemap path.** Recommend a named, contextual failure for that state before returning a partial sitemap, rather than an omission or a collection-name default. Preserve legitimate non-routable collections by not walking them. Already converted sites remain out of scope.

   **This is a proposed new refusal and needs the operator's signpost 4a decision in blocks/the needs sheet.** It is not implemented or presumed approved. The converter producer must emit explicit patterns regardless; without approval, this fork cannot promise that removing the null fallback safely handles every permitted runtime null state. Keep that limitation explicit at handoff rather than disguising a null path as successful resolution.

   Cost: generated patterns become a clear conversion invariant, and a misconfigured new collection can fail the sitemap operation instead of publishing misleading or partial URLs. The error must name the collection and relevant pattern state.

2. **Rejected:**
   - `/${collection}/{slug}` is a documented EmDash link default, but it is not evidence that the site serves that path. The installed path resolver ignores null patterns. P1 demonstrates the mismatch with a valid seed, so merely delegating to the package's link interpolator does not solve served-route parity.
   - Returning null/skipping the entry can silently remove a served entry from the sitemap.
   - Assuming null means root `/{slug}` substitutes a different unrecorded policy.
   - Looking up only initial per-entry seed URLs would handle existing entries but lose newly published entries in the same valid bucket. The explicit collection pattern expresses both.

3. **Evidence:** T3, P1: a routable collection with omitted pattern passes `validateSeed`; `resolveContentRoutePath` generates `/unpatterned/item`, while actual `resolveEmDashPath` returns null. Installed `src/i18n/resolve.ts` `interpolateUrlPattern` implements the default; `src/query.ts` skips collections without `urlPattern`. Framework `dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts` `resolveEntryPath` currently authors its own collection-prefix default. [Official navigation docs](https://docs.emdashcms.com/guides/menus/), read 2026-11-14, document the same default for content-reference links, which confirms it is package behavior rather than proof of a matching Astro route. T1, signposts Taken 4a reserves changes to refusals for the operator.

4. **Pitfalls/removal:** do not classify null as invalid upstream EmDash data: it is accepted, as measured. It is outside this proposed converter's explicit-pattern contract. Do not write a partial sitemap before reporting it. Do not add an automatic inventory crawl, network lookup, package patch or migration of existing null-pattern sites. Keep unresolved-token handling and other sitemap changes outside this decision unless separately measured and authorized.

5. **Unasked:** which runtime configuration changes may create a routable null pattern after a successful conversion? State that limit alongside the new refusal decision. If the operator requires such collections to remain routable, the alternative must record an authoritative serving pattern for them first and have both SSR and sitemap consume it. A null value alone cannot identify that pattern.

## Local observations

**P1 — bucket seed/pattern/path probe, 2026-11-14.** Ran `bun /tmp/claude-1000/website-url-B-emdash-zkd985g5/probe.ts`, using the framework's installed EmDash 1.0.1 and node_modules. The script called the actual installed `validateSeed`, `compileUrlPattern`, `resolveContentRoutePath`, `resolveEmDashPath` and `getEmDashEntry` wrapper. A local in-memory SQLite table supplied collection metadata through the package's request-context DB override; an Astro `getLiveEntry` boundary fixture supplied seed entries. There was no seed apply/import, remote database, Cloudflare call, install or deploy.

- Six explicit-pattern collections, seven entries. Seed validation: valid, zero errors, zero warnings.
- All seven input paths round-tripped through pattern compilation, generated path and actual resolver to the expected collection/entry identity. The two Amherst entries remained distinct.
- Adding `new-town` to the existing bed-bugs collection after seed construction resolved `/bed-bugs/new-town` without changing the collection/pattern registry. Unknown town returned null.
- A separate valid omitted-pattern collection generated the library default path but was not resolved by `resolveEmDashPath`.
- Exit 0. Destroyed the in-memory database, removed the complete scratch directory and read back absence.
- Limits: real package seed and route semantics with fixture entry loading, not real content-table loading, a converted Astro SSR request, CMS preview/edit mode, cache invalidation or full conversion acceptance. Internal source imports were used for this local probe; production consumer code must not rely on unexported package subpaths.

**P2 — provider-error propagation observation.** Ran `bun /tmp/claude-1000/website-url-B-emdash-error-bdyktqtl/probe.ts` against the actual query/path wrappers with a fixture collection registry and Astro live-entry failure. Direct `getEmDashEntry` returned the fixture error; `resolveEmDashPath` returned null. Exit 0, scratch removed and absence read back. This proves that adopting the helper alone can hide entry-provider failures; it is not a database-outage or production-cache test.

Outside search: `site.emdash.dev collections urlPattern slug collection routing resolveEmDashPath`. The official collections, API, seed and menus documentation appeared. No practitioner account was used to override inspected package semantics. No model-knowledge claim substitutes for the two local observations.

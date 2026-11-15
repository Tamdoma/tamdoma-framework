# emdash-routes merged notes

Sources: emdash-routes-A.md, -B.md, -C.md, -D.md (blind). Tags name the slots that wrote the line. A ran no probe.

## Probes (all local, emdash 1.0.1, scratch deleted)

- `compileUrlPattern`: each placeholder matches one segment; `/{slug}` misses `/botox/summit-nj`; `/botox/{slug}` and `/services/rat-exterminator/{slug}` match their literal parents; `/{service}/{slug}` compiles; `/{service}-{slug}` throws (B,C,D).
- `resolveEmDashPath` looks the entry up by `params.slug` only, so `/{service}/{slug}` in one collection cannot hold two towns of one name (A,B,C,D). B ran the real resolver over six literal-parent collections and seven entries: every path resolved to its own entry, both Amherst entries distinct, a kept 3-segment path included, and a town added to an existing bucket after seeding resolved with no registry change.
- `validateSeed` and `applySeed` accept an entry slug with `/`, the same slug in two collections, the same slug `about` in `pages` and a family both at `/{slug}`, and two collections with one pattern (C,D; D applied the seed to SQLite).
- `interpolateUrlPattern`, used by `createAutoRedirect` (redirect on slug change), `resolveContentUrl` (content-reference menu items), preview and hreflang: pattern `/{slug}` plus slug `botox/summit-nj` gives `/botox%2Fsummit-nj`; a null pattern gives `/<collection>/<slug>` (C,D). `getEmDashEntry` finds a stored slash slug by plain equality (`src/loader.ts`) (C).
- `resolveEmDashPath` turns a provider error into `null` and returns no cache hint (B measured).
- Admin slugify strips `/` from title-generated slugs (C, `@emdash-cms/admin` dist `slugify.js`); whether an editor can type `/` into the slug field is unmeasured (C).

## Q1 Collection and route representation

- Options:
  - (a) literal-parent buckets (B,D): group a family's members by the parent path of their page-map route; each group is one collection with pattern `<parent>/{slug}` and entry slug = last segment; the root group uses `/{slug}`; groups of one family share its field plan; kept 3-segment URLs are just another parent. Reason: every EmDash URL consumer (auto redirects, preview, content-reference menus, its own matcher) computes the true URL from the pattern, and the auto slug works for an editor adding a town to an existing group (B,D). Cost: more collections, one per service with town pages; a town for a service with no group yet is a conversion step, not an editor action (B,D); collection names need a stable allocation within the 63-character schema-slug rule (B,D: a single-group family keeps its family slug, D).
  - (b) slash slug (A,C): one collection per family; entry slug = full IA route without outer slashes; pattern `/{slug}`. Reason: one record of the route at seed, request and sitemap; one admin list per family; no IA segment frozen into schema (A,C). Cost: EmDash-native URLs encode the slash, so auto redirects, content-reference menus, preview and hreflang emit `%2F` paths, and `resolveEmDashPath` cannot match nested entries (C named as known limits; D,B reject on it); editor-made entries get no slash from slugify (C,D).
  - Rejected by all: `/{service}/{slug}` in one collection (A,B,C,D); a stored route field (A,B,C,D); hyphen-joined slugs, which emit the hyphen URL rule-shape Q4 refuses (C); keep `/<templateType>/{slug}` (B,D); patch emdash for a rest placeholder (C; C asks who files it upstream).
- Serving files: differs.
  - One root SSR handler resolving the generated buckets with `getEmDashEntry`, keeping errors and cache hints, not `resolveEmDashPath` (B).
  - One entry-route copy per parent path at `src/pages/<parent>/[slug].astro`; the root `[slug].astro` copy tries the ordered list of `/{slug}` collections, `pages` first; `routeRules` one line per parent (D). D rejects a root rest SSR route because `verify-href-gate.js` `routePattern` turns it into `.+`, so missing internal links read `unproven` instead of broken.
  - One root dispatch `src/pages/[...route].astro` over the families listed in a generated `src/emdash/route-collections.json`, tagging only the hit's cache hint (C; A similar).
  - Sibling root rest files per family do not fall through on SSR (C,D, model knowledge, unmeasured).
- Classification: `route-families.ts` reads families from composition membership and `.page-map.json` bindings instead of `src/pages/<family>/[slug].astro` (A,B,C,D); `build-seed.ts` takes pattern and slug from the page-map route, not `"/" + templateType + "/{slug}"` and the data file name (A,B,C,D). `TEMPLATE_NO_ROUTE` changes its condition, a change to a refusal, so it goes to blocks and the operator (B,C,D). The converter removes the static rest files it replaces (D).
- Pitfalls: same slug in two root collections serves the first listed, silently (B,C,D); at conversion removed by route uniqueness, after conversion only by stated order (D,C); a new refusal is blocks. Custom pages deeper than one segment are unservable today by `[slug].astro` and should go through the same mechanism (C,D). Trailing slash stripped once (D). Offer routes at root against family members are a blocks item (D). Multi-locale is not in the converter's promise (C asks). Proof: a local server run requesting each seeded route and comparing with `.page-map.json` (D, no existing parity check found); C names `verify-first-boot.ts` check 2 `crawl-compare.ts`; B names `test/route-fidelity.test.ts`.

## Q2 Null `url_pattern` in the kit sitemap

- No slot keeps the `/${collection}/{slug}` fallback (A,B,C,D).
- Differs:
  - Leave the entry out, since every converted routable collection gets a pattern and a null one has no route file (A,D); D logs the collection once; D asks whether such a collection should be seeded `routable: false` so the case cannot arise.
  - Fail the sitemap with a named error, as a proposed new refusal for the operator (B); B rejects silent omission.
  - A generated served-route record (`route-collections.json`) read first, the database pattern second, null only when neither exists (C); C rejects plain omission because an editor-cleared pattern on a dispatch-served collection would drop served entries.
- Throwing takes the whole sitemap down for one admin-made collection (C,D).

## Points where slots differ

1. Q1 representation: literal-parent buckets (B,D) or slash slug in one collection per family (A,C).
2. Q1 serving files: one root handler (B), one entry route per parent path (D), one root dispatch from a generated record (C, A).
3. Q2 null pattern: omit (A, D with a log), named failure as a new refusal (B), served-route record first (C).

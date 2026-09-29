# Chart: emdash-cms

## Destination
A client whose blueprint accepted the EmDash extension gets an Astro site that renders live from EmDash on Cloudflare, with the Cloudflare page cache. Every page, the homepage, shared chrome and every template family can be edited in the EmDash dashboard. The agency admin claims setup, and the admin shows the chosen branding. Declined blueprints build exactly as today.

## Forks taken
- [runtime-shape](forks/runtime-shape.md): live pages with EmDash's Cloudflare cache, deterministic conversion of the verified static site, one extension after client review and before go-live in all four blueprints, OAuth first admin, `src/data` truth until import and EmDash truth after.
- [content-model](forks/content-model.md): hero and footer fixed, every other `src/data` section is an addable block, `pages` plus family collections, menus, native settings without logo and favicon (media revision), one `site` entry, Markdown text in repeater items.
- [deploy-runtime](forks/deploy-runtime.md): `runtime: static|emdash` in `dev-cf-workers-deploy`, no Lens on EmDash, one Worker, D1 and R2 with the site URL switched at go-live.
- [content-authority](forks/content-authority.md): the conversion script's update mode writes approved content fixes through EmDash REST, with revision tokens recorded at planning and served-page proof.
- [verification](forks/verification.md): one validated seed loaded locally by dev-bypass, a crawl comparison of every route, output gates rerun on the crawl, and six first-boot checks.
- [editor-access](forks/editor-access.md): a temporary Access gate on the whole Worker until the import verifies, a per-site agency GitHub OAuth app, Cloudflare email invites with passkeys, clients as Editor, agency acceptance before go-live.
- [seo-surfaces](forks/seo-surfaces.md): a kit flat sitemap with `/`, EmDash robots.txt, redirects in EmDash plus a Worker table for file-like paths, headers in middleware, editors limited to title, description and OG image by convention, toolbar off.
- [media](forks/media.md): content images to EmDash with per-block alt fields, logo and favicon as site files, EmDash `Image` with the `IMAGES` binding and a one-hour cache, a 20 MB per-image limit, Images Paid on EmDash accounts.
- [admin-branding](forks/admin-branding.md): client brand with an agency footer credit from existing brand files, client-language labels, readable dropdown values, update banner off.
- [scope](forks/scope.md): products and categories never in EmDash (a later akrogon shop addon owns them), a blog only when planned, landing pages on request with variants rendered from one entry.
- [landing-fleet](forks/landing-fleet.md): one EmDash site per client for all its landing offers, Workers Paid on EmDash accounts, ended offers unpublished and redirected with data kept.
- [landing-hub](forks/landing-hub.md): a verified hub binding picks first or later offer, deploy phases gain join mode, an add-to-site extension after bringup, a folder and EmDash collection per offer, shared domain, login and analytics per client.
- [landing-multi-offer](forks/landing-multi-offer.md): offers walked one after another with an `offer_slug` binding, join-mode deploy for static builds too, path-limited offer analytics, an unchanged-output gate, a separate prerequisite issue the EmDash join depends on.
- [operations](forks/operations.md): agency-owned restore with Time Travel plus a daily export and dated media copies, on-demand agent upgrades (no automatic update detection) with a mechanical edit freeze, canary first, hourly health checks.

## Handoff choices
Operator 2026-09-29, verbatim: "n1 - ok" (split: issue `landing-multi-offer` L1-L3, epic `emdash-cms` L4-L13 as proposed) and "n12 - no" (debate: no).

## Open forks
None.

## Fog
None.

## Brief rules from fog ([fog-merged](slots/fog-merged.md), A,B,C)
- Many locations: a location page loads one entry by slug. Listings and the kit sitemap read in cursor pages with an explicit limit, fail on a partial walk, and the sitemap URL count equals the published indexable entry count. Filters use stored fields, never ID arrays (the live `where` array is one unchunked `IN` list, loader.ts:916-919). The cold first-boot crawl at real size is the proof.
- Forms: stay on Formspark through `forms.yaml`, unchanged. Nothing reads `dist`, and the action carries the form ID. `form-integration` runs its browser check on the Worker preview URL, and a test submission needs per-run consent.

## Off route
- Satellite git write-back, sync Worker, GitHub PAT queue and custom git-sync plugin from the field reports: excluded by runtime-shape 1a (live pages), B F2.
- Satellite networks: operator 2026-09-29, "satellite websites won't have emdash".
- Ecommerce selling, product pages and product lists: operator lock, a later akrogon shop addon (Shopify or similar) owns them.
- technical-seo-fix retrofits of existing sites (A,B,C).
- Sandboxed plugins, including `@emdash-cms/plugin-forms`: they need `LOADER` and `PluginBridge`, and forms stay in code (A,B,C).
- Syncing EmDash edits back to `src/data`: operator agreed EmDash is truth after import.
- Inserted-phase route resolution: its own chart, `issues/chart/extension-routing/`, which this chart depends on.

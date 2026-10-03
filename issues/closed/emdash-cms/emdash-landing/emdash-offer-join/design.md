# Design: emdash-offer-join

## Binding decisions, verbatim

### landing-multi-offer

Operator 2026-09-29, verbatim: " 1a | 2a | 3a | 4a |"
- 1a: offers are walked one after another in the client's landing workspace and repo. The blueprint declares an `offer_slug` binding, passed as the project on every handoff. Re-entry uses the existing blueprint entry, and the finished offer's receipt and evidence paths are saved first. Each walk answers the extension offer again. Foreclosed: 1b workspace per offer, 1c mini-blueprint per offer.
- 2a: join is a landing blueprint feature, with or without EmDash. Offer folder `src/offers/<slug>/`, routes `/<slug>` and `/<slug>/v/<variant>` reserved before assembly. One `deploy.yaml`: prep keeps the push checkpoint, bringup waits for Builds on the existing Worker, go-live checks new paths without cutover. One forms declaration per offer with its own env name. Analytics reuses the shared GTM and GA4 base and adds only offer-slug-named tags and triggers limited to the offer's paths, with a before/after container read and a browser check on an existing and the new offer. New gate: for every existing route, HTML with asset names normalized plus the contents of every loaded asset match the live commit's build, and only declared additions may differ. Foreclosed: 2b full-file diff, 2c no proof.
- 3a: standalone landing projects stay as they are. Moving one in is a client-requested one-off, a mini-blueprint fit. Foreclosed: 3b mass move.
- 4a: static multi-offer is its own issue that ships first. The EmDash "add to client site" extension depends on it and adds REST schema and entry creation, preview compare and publish. Foreclosed: 4b inside the EmDash epic.

### landing-hub

Operator 2026-09-29, verbatim: "1 - Leaning toward A, but we already have an /admin-design-mini-blueprint skill. Look it up, can it be used to add to? Can we combine it somehow, so it's an elegant solution. We don't have to use it, I'm just asking. | 2a | 3a |"
- Q1: open. The operator leans 1a and asked about the mini-blueprint (answered in Findings).

Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
- 1a: one client repo, one `[project]` per offer. A first offer creates the client site. A later offer joins it only when the workspace has a hub binding (repo, Worker, domain) that verifies live, never because a receipt is missing. Join-mode inputs reach the blueprint's deploy phases: prep merges the offer folder and keeps the push checkpoint, bringup deploys on the existing Worker through Builds, with no new Worker, Access gate, setup, import or cutover, and go-live verifies the offer path. The EmDash "add to client site" extension attaches after `deployment-bringup`: REST schema and draft entry, signed-preview compare, publish. The receipt records each step and ID for resume, and running offers get a smoke check. Foreclosed: 1b operator answers first or later, 1c export and reimport.
- The operator's note makes joining a landing blueprint feature for static builds too. It doesn't exist today (see fork `landing-multi-offer`), so the EmDash join depends on it.
- 2a: one code folder per offer (`src/offers/<slug>/`, `public/offers/<slug>/`), scoped tokens and fonts, routes `/<slug>` and `/<slug>/v/<variant>`. Each offer is its own EmDash collection with its own block types, SEO enabled, found by the sitemap at request time, all in one sidebar group, and hidden when ended. Foreclosed: 2b shared block types, 2c prefixed types in `pages`.
- 3a: per client: landing domain, EmDash site and login, sitemap, redirects, one GTM and GA4 setup. Per offer: collection, design, variants, offer- and variant-tagged conversions, ad URLs, disclaimer, forms declaration with its own provider-key env name merged into one `forms.yaml`. Privacy and consent shared only when purposes and vendors match. Website and landing offers are two EmDash sites. Analytics apply gains add-without-removing, proven by a probe. Foreclosed: 3b landing inside the website site, 3c GTM per offer.

### landing-fleet

Operator 2026-09-29, verbatim: "1b | 2a | 3a"
- 1b: one EmDash site per client holds all of that client's EmDash landing offers, on one landing domain, each offer at `/{offer-slug}`. The client has one login. Accepted costs: one client repo instead of one per offer, namespaced offer design tokens and components, and an add-offer path that adds an offer to a live site without touching running offers. Details go to fork `landing-hub`. Foreclosed: 1a site per offer, 1c subdomain per offer.
- 2a: Workers Paid on every account that hosts EmDash sites, next to Images Paid. A human-only operator prerequisite per account, checked at the bringup preflight. Foreclosed: 2b free accounts.
- 3a: an ended offer is unpublished, its path redirects through the chosen redirect paths (EmDash for on-site, the Worker table for off-site) or returns 410, legal pages stay reachable, data stays. Deletion is a separate agency retention decision. Foreclosed: 3b teardown, 3c live "offer ended" page.

### scope

Operator 2026-09-29, verbatim: "1a - we will add ecommerce addon soon through akrogon, so they will be able to buy through Shopify for example. The product pages and product lists / collections whatever are never gonna be done through EmDash. | 2a | 3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash |"
- 1a: products, product lists and categories never go into EmDash, now or later. Their routes render on request from `src/data`, changed through code and Builds, and a later akrogon ecommerce addon (Shopify or similar) owns them. This is the one recorded exception to "EmDash is truth after import", so product fixes never use the REST update path. EmDash holds every other page, menus and the `site` entry. The kit sitemap lists these build-time routes next to EmDash entries. Foreclosed: 1b split product record, 1c EmDash catalog.
- 2a: a blog collection only when the approved IA has one. The project seed replaces EmDash's default `posts` seed, and first boot checks the collection list. A later blog is an agency change through code and Builds. Foreclosed: 2b empty blog everywhere, 2c blueprint switch.
- 3a: the landing-page extension is offered on request after `analytics-apply-execute`. The main page is one `pages` entry with blocks. Variant routes render that entry and swap in approved headline and CTA from code, so the variant manifest stays true. Forms, pixels and tracking stay in code. Foreclosed: 3b per-variant entries. The operator's note that many offers run at once, all editable, opens fork `landing-fleet`.

### runtime-shape

Operator 2026-09-29, verbatim: "I agree with your input on keeping src/data as the source of truth."
Meaning: `src/data` is the source of truth until import. Writer skills write `src/data` from then on, and old markdown is not synced. After import, EmDash is the source of truth, and nothing syncs back. One mapping script serves import and any later framework edit.

Operator 2026-09-29, verbatim: "1a - we need the optimum for users right away. Make sure we're using the EmDash way of doing this. | 2a | 3a - this needs to be fast and performant | 4a | 5a"
- 1a: live pages with EmDash's own Cloudflare cache (`cacheCloudflare()`, explicit `routeRules`, `Astro.cache.set(cacheHint)` on every page) and Worker placement near D1. Reason: best visitor speed from day one. Foreclosed: 1b no cache (B), 1c rebuild on publish.
- 2a: convert the verified static site with a deterministic script. Component roles map to EmDash block types, fields come from a fixed allowlist, content is filled locally and compared, then `emdash site export` / `site import`. Foreclosed: 2b EmDash-shaped extraction.
- 3a: one extension attached after `deployment-bringup` in all four blueprints. Reason: must be fast and performant. Foreclosed: 3b two extensions, 3c staged-extension mechanism.
- 4a: the agency admin completes setup on the preview address with GitHub or Google sign-in, then adds a passkey after go-live. Foreclosed: setup delayed to go-live.
- 5a: the `extension-routing` chart ships first, then this chart.

Revision, operator 2026-09-29, verbatim: "1a (02)", answering the attach-point round (`../slots/attach-point-merged.md`, rebuttals `../slots/attach-point-rebuttal-{B,C}.md`).
- 3a revised: the extension attaches after client review, before go-live. That is after `site-client-review` in local-business and after `analytics-apply-execute` in ecommerce, national-brand and advertising-landing-page. Client review, Lens and review repairs stay static and write `src/data`. The extension then deploys the EmDash profile to the same workers.dev Worker, the agency admin claims setup behind a verified access gate, `site import` runs once, first-boot checks and an editor-acceptance checkpoint (sign in, edit, publish, check the page) run, and go-live attaches the domain once to the EmDash site. SEO audit, fixes and indexing run on EmDash. Reason: review stays on the static site the operator set up, and one production launch ships the final runtime. Foreclosed: O3 attach after bringup (B's first choice), O1 attach after `url-indexing`.
- 4a stands: GitHub or Google first admin on workers.dev, passkeys after go-live.

### content-model

Operator 2026-09-29, verbatim: "1a - hero and footer are fixed, everything else can be edited. Whatever is in the src/data | 2a | 3a |"
- 1a as refined by the operator: hero and footer are fixed in place (their text stays editable). Every other section that comes from `src/data` is a block the client can add again, reorder and delete. Reading applied: forms and inventory sections become blocks too. The block stores only its `src/data` fields (heading, intro), and the component still renders form behavior and inventory items from code and collections. This removes the per-region split from the merged 1a. Foreclosed: 1b (movable hero).
- 2a: `pages` collection for homepage and custom pages, homepage found by the entry ID recorded at import. One collection per template family. Menus for navigation. Native settings for logo, site name, favicon, social and default SEO. One visible, non-routable `site` entry with quick create off for header, footer and contact details. No widget areas. Foreclosed: 2b custom delete protection.
- 3a: repeater item text is Markdown in a plain text field, rendered by the existing Markdown parsing. Foreclosed: 3b per-item blocks, 3c always per-item blocks.

Revision, operator 2026-09-29 (media 1a): logo and favicon stay site files rendered by the kit, because EmDash serves SVG from media only as a download (media/image-endpoint.ts:59-70). Native settings keep site name, tagline, social and default SEO. The Logo and Favicon settings stay empty.

### seo-surfaces

Operator 2026-09-29, verbatim: "1a | 2a | 3a | 4a |"
- 1a: one kit route owns `/sitemap.xml` as a flat URL list. It has the homepage at `/` by recorded entry ID, and every published, indexable page and family entry at its rendered URL, through the same resolver as page routing. It pages through all entries and fails on a partial listing. It excludes drafts, trash, `site`, noindex and non-canonical URLs. The kit also claims `sitemap-[collection].xml`. The sitemap carries the tags of every listed collection, including empty ones, and a warm sitemap must refresh after publish, noindex and delete. EmDash keeps robots.txt. The finalizer and `@astrojs/sitemap` leave the `emdash` profile config. url-indexing is unchanged and fetches fresh after go-live. The seed leaves Settings > General Site URL empty, a first-boot check proves it, and go-live checks the sitemap and robots.txt show the real domain. Foreclosed: 1b EmDash sitemaps, 1c static finalizer.
- 2a: redirect-continuity's approved map goes into the seed's `redirects` section. File-like sources (`/\.\w{1,10}$/`) and off-site targets go into one data table checked first in the kit's `worker.ts`. Conversion fails on loops, chains and duplicate sources. Every approved old URL is checked on the deployed site. Later rules use the same split: REST redirects API or the Worker table through Builds. One kit `src/middleware.ts` sets the security headers prep writes to `_headers` today, and EmDash's admin CSP and baseline headers stay. Foreclosed: 2b all in EmDash, 2c all in the Worker.
- 3a: SEO is enabled explicitly on routable collections. Editors change title, description and OG image. Canonical and "hide from search engines" are agency-only by convention, and the post-go-live SEO audit flags entries whose canonical differs from their URL or that are hidden. The layout renders `<title>` from resolved SEO, and the framework JSON-LD graph stays without EmDash's generic script. Foreclosed: 3b editor-owned canonical and noindex, 3c SEO off.
- 4a: `toolbar: false` is set explicitly. The first-boot cache check fetches a page signed in as an editor and confirms the anonymous cached copy is unchanged. The public CSP is unchanged. Foreclosed: 4b client toolbar.

### editor-access

Operator 2026-09-29, verbatim: "1a | 2a | 3a | q1 - no | 4a |"
- 1a: a temporary Cloudflare Access application on the whole Worker (`destination: {type: worker}`), allowing the agency admin's email plus one service token. It's created and read back before the EmDash deploy, and proven by anonymous redirects on a public page, `/_emdash/admin/setup` and `POST /_emdash/api/setup/admin`. The admin claims setup through it. `site import` sends the service token through `EMDASH_HEADERS` with the admin's `EMDASH_TOKEN`. After the import receipt verifies, the app, policy and service token are deleted, and an anonymous setup `POST` must return `SETUP_COMPLETE`. The deploy token needs Access apps, policies and service-token write, checked at preflight. `cf-rest.ts` gains the Access calls. The transfer token is read from env by the import script and never enters model context (site-transfer.mdx:536). Foreclosed: 1b gate removed after setup, 1c worker-entry guard.
- 2a: one GitHub OAuth app per site in the agency's GitHub organization, used only by the agency admin, with workers.dev and domain callbacks. It's created at an operator checkpoint because GitHub has no API for it. Secrets are set with `wrangler secret put` from env. Foreclosed: 2b client-owned app, 2c one shared app (10-callback cap).
- 3a: `cloudflareEmail()` with an agency sender domain, onboarded once per agency. After go-live, clients get email invites and register two passkeys on the domain. Email gives magic links and recovery. Whether Email Sending works on the agency plan is a probe. Foreclosed: 3b copied links.
- Q1 no: clients get Editor. Admin stays with the agency. Logo, site name, favicon, social and default SEO settings stay agency-managed. Templates read `site` by fixed ID.
- 4a: the agency runs acceptance on workers.dev before go-live: block edit, add or reorder, image and menu change, hidden draft, publish with warm-page refresh, revert, and a throwaway Editor refused a settings write. After go-live the client accepts the invite, registers two passkeys and publishes one edit. Evidence: identity, role, entry, revision, served page. Foreclosed: 4b client acceptance on workers.dev.

Operator 2026-09-29, verbatim: "n3 - we'll use sendemail.mdconsultingny.com for the first agency (there will be multiple, so we'll have to do it on a per project basis, keep that in mind. This should be put into the .env.example file as a template, in case that the client for that particular agency will need a CMS. Put it into the process in some of the phases or subphases as well)." and "you can also add those into the .env.example and follow the naming conventions and add comments for the new section."
- 3a revised: the sender domain is per agency, not one for the framework. The first agency uses `sendemail.mdconsultingny.com`. The domain comes from an env variable named per registry account (`<LABEL>_EMAIL_SENDER_DOMAIN`), templated in the framework `.env.example` with comments. When a blueprint accepts the EmDash extension, its preflight halts with instructions if the variable is empty or the domain isn't an accepted sender on the site's account. The launch sets `cloudflareEmail({ from })` from it, then activates the plugin under Extensions and selects it under Settings > Email (deployment/cloudflare.mdx, Email). Whether that activation has an API is a probe.

Operator 2026-09-29, verbatim: "n8 - yes"
- 1a refined: the agency admin email allowed through the Access gate is per agency, from the env variable `<LABEL>_EMDASH_ADMIN_EMAIL`.

Operator 2026-09-29, verbatim: "I'll use tamdoma account for testing. It's hello@tamdoma.ai | e4 - I'm gonna be using tamdoma.ai (my domain) for testing. So the email will be sendemail.tamdoma.ai"
- Probe identity: the Tamdoma Cloudflare account, admin email `hello@tamdoma.ai`, sender domain `sendemail.tamdoma.ai` (onboarded and verified by the operator). The first agency's production sender stays `sendemail.mdconsultingny.com`.

### verification

Operator 2026-09-29, verbatim: "ok, 1a", after A's unmeasured estimate of 5-10 minutes of script time for 100 pages with no model spend, and a 10-minute threshold to switch to `astro build` plus `wrangler dev`.
- 1a: the conversion script writes one EmDash seed file (collections, fields, menus, `site` entry, content, `$media` images). `emdash seed --validate` must pass. `astro dev` plus `GET /_emdash/api/setup/dev-bypass?token=1` fills the local site and returns the export token. A crawl of every `.page-map.json` route, sitemap routes, redirects and one unknown URL goes into `dist-emdash/`. Narrow normalization only. An equality set, and text checked in both directions. `site export` runs from the verified local site. Probes before handoff: whether `$media` reads local images (fallback: local REST upload), and the timed full run on a real 100-page site, where more than 10 minutes means switching to `astro build` plus `wrangler dev`. Foreclosed: 1b data-only compare, 1c screenshot-only diff, `emdash seed --database`.
- 2a: as recorded under Partial answer.

Operator 2026-09-29, verbatim: "n10 - no test sites, we're gonna see how it works in real production, then seed issues later on"
- 1a revised: no timed test run on a sample site before handoff. The first production conversion records its run time in evidence, and a run over 10 minutes becomes a new seed issue. The external-operation probes still run before handoff on a throwaway two-page fixture that is deleted afterwards, because each named call needs one real run.

### verification (Partial answer, referenced by its Taken)

Operator 2026-09-29, verbatim: "1 - how fast will that be for a 100 page website? | 2a"
- 2a taken: output gates rerun on the crawl (`dist-emdash/` in place of `dist`). `script-execution` runs against the running local site. `sitemap-shape` gains a per-collection rule. `motion-coverage` reruns. `architecture-compliance`, `composition-coverage` and `mockup-prefix` keep their static pass. First-boot checks 1-6 as in the merge, and checks 2-3 rerun on the real domain after go-live. Foreclosed: 2b `architecture-compliance` with EmDash rules (B).
- Q1 held on speed. A's estimate for 100 pages is unmeasured. The timing becomes a measured probe before handoff.

### media

Operator 2026-09-29, verbatim: "q1 - pay.", after A clarified that resizing covers every content image in EmDash, including imported ones, from launch.
- 1a, 2a, 3a as recorded under Partial answer.
- Q1 pay: Cloudflare Images Paid is turned on for every account that hosts EmDash sites. This is a human-only prerequisite owned by the operator, once per account, and the bringup preflight checks it before the EmDash deploy. Foreclosed: free plan with monitoring.

### media (Partial answer, referenced by its Taken)

Operator 2026-09-29, verbatim: "1a | 2a | 3a - But this is only for the images that are added through M dash, am I correct? We are already optimizing images inside of the framework as a part of the build. | 3a"
- 1a: images in exported `src/data` fields (hero, block, gallery, OG) go to EmDash media through `$media`, with bytes unchanged. Icons, SVG backgrounds, patterns and component-only images stay site files. Every block image gets a sibling alt field prefilled from `src/data`, and media rows carry alt as the picker default. Logo and favicon stay site files rendered by the kit, and the Logo and Favicon settings stay empty, because EmDash serves SVG only as a download (media/image-endpoint.ts:59-70). This revises content-model 2a. Foreclosed: 1b everything in EmDash, 1c logo in settings.
- 2a: EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading. A kit middleware rule sets `public, max-age=3600` on image responses, with no `stale-while-revalidate`. The comparison proves original digests, alt, rendered dimensions, crop and a per-image size budget. Foreclosed: 2b purge on replace, 2c pre-made sizes or originals.
- 3a: no special large-site path. The limit is per file, and conversion fails any image over 20 MB before seeding. Foreclosed: 3b raised `maxUploadSize`, 3c direct R2 copy.
- Q1 (Images Paid or free) held: the operator asked whether resizing covers only images added through EmDash.

### admin-branding

Operator 2026-09-29, verbatim: "1a | 2a |"
- 1a: `admin.siteName` is the business name, and `admin.logo` and `admin.favicon` point at the kit's `public/images/brand/` files. `admin.footerLabel` is the confirmed agency name, set once for the framework. The extension asks for a missing logo or favicon before writing the config. The light-background logo is used, with a contrast check and a browser check for an SVG favicon. The welcome pop-up's "EmDash" text is accepted. Foreclosed: 1b agency brand, 1c no credit.
- 2a: EmDash's own language resolution (cookie, then browser language, then English). The conversion writes collection, block and field labels in the client's working language. Dropdown options are readable values unless a probe proves value-and-label pairs show labels in the admin. `updateCheck: false`. Labels are checked in the dropdown, the selected value and list views before the client guide is written. Foreclosed: 2b Croatian catalog, 2c forced locale.

Operator 2026-09-29, verbatim: "n7 - yes, ok", answering the footer text "Built by MD Consulting".
- 1a refined: `admin.footerLabel` is per agency, since there are several agencies. It comes from the agency env variable `<LABEL>_EMDASH_FOOTER_LABEL`, for the first agency "Built by MD Consulting".

### Probe rules
From DRAFTING cross-leaf rules:
- Cache (seo-surfaces Probes, Rule for L6): every `Astro.cache.set(...)` runs in route frontmatter under `src/pages/`. Routes fetch menu, site settings and every shared entry with `...WithCacheHint` loaders and pass data to layouts as props. Components never call `Astro.cache.set`. L8 acceptance edits a menu item and a site setting and requires cached pages to change within 10 s.
- Seed options (content-model Probes, Rule for L6 and L7): select options are plain string arrays. Kit seed check fails non-string options. Conversion reads `GET /_emdash/api/manifest` as admin and requires every seed collection slug.
- `$media` cannot read local images (SSRF guard). Upload with `POST /_emdash/api/media`, set alt with `PUT /_emdash/api/media/{id}`, contentHash is sha1.
- Every entry round-trips once with `PUT` before export.
- Evidence of publish uses `updated_at` or the revision row, not `published_at`.

landing-hub Probes, S1:
  - Add-offer schema over REST (local): `POST /_emdash/api/schema/block-types` `{slug, label, fields}` (not the seed's `versions` shape) 200. `POST /schema/collections` `{slug, label, urlPattern, group, supports}` 200. `POST /schema/collections/{slug}/fields` for `title` and a `blocks` field with `validation.allowedTypes` 200. A blocks field naming a block type that doesn't exist yet fails `BLOCK_TYPE_NOT_FOUND`, so block types go first. `PUT /schema/collections/{slug}` `{hidden: true}` 200. Draft entry create in the new collection 200. Limit: the same calls on the deployed site are proven in S3.
  - A block type not in the field's `allowedTypes`: `VALIDATION_ERROR block type "text_section" is not allowed by this field`, so per-offer block isolation holds.

content-authority Probes, S1 (proof of the read and publish calls this leaf uses):
  - `GET /_emdash/api/content/pages/{id}`: returns `{item, _rev}`.
  - `POST .../{id}/publish` with `{_rev}`: 200, draft becomes live.

landing-hub Probes, S6:
- S6 Deployed add-offer calls (2026-09-30). Schema, draft, preview URL, publish and media calls ran on a deployed site with an `admin`-scoped token (verification S6). The signed preview URL is relative (`/<slug>?_preview=<sig>`), expires after 1 h, and is served `private, no-store`. GitHub `GET /repos/{owner}/{repo}` for the hub check is proven in deploy-runtime S5.
  - Limit: a new collection's route purge after publish on the domain was not measured. The entry-tag purge on `/` is proven in seo-surfaces S3.

verification Probes, S6 (the deployed lines this leaf uses):
  - Content: list `GET /content/pages` 200 `{items, total}` with no `nextCursor` key on the last page. `?status=published` and `?status=scheduled` 200. `GET /content/pages/{id}` 200 `{item, _rev}`. `PUT` with `{seo: {canonical, noIndex}, _rev}` 200, read back. The same `PUT` with the old `_rev` gave 409 `CONFLICT`. `POST /content/pages` `{slug, status: "draft", data}` 201. `POST .../{id}/preview-url` 200 `{url: "/<slug>?_preview=<sig>", expiresAt}`, and the relative URL served the draft with `cache-control: private, no-store`. `POST .../{id}/publish` `{_rev}` 200, `GET .../{id}/revisions` 200 `{items, total}` with `authorId`. `POST .../{id}/schedule` `{scheduledAt}` 200 status `scheduled`, listed under `?status=scheduled`.
  - Media: `POST /_emdash/api/media` multipart `file` 200 with `contentHash: "sha1:<hex>"`, width, height and `storageKey`. `GET /media/{id}` 200, `PUT /media/{id}` `{alt}` 200, read back. Anonymous `GET /_emdash/api/media/file/{storageKey}` 200 `image/png` with `public, max-age=0, must-revalidate` and `cf-cache-status: BYPASS`.
  - Schema: `POST /schema/block-types` 201, `POST /schema/collections` `{slug, label, urlPattern, supports}` 201, `POST /schema/collections/{slug}/fields` 201, `GET /schema/collections` 200 listing it.
  - Deletes: `DELETE /content/pages/{id}` 200, then `DELETE .../{id}/permanent` 200, then `GET` 404 (draft and scheduled entries). `DELETE /media/{id}` 200 `{deleted: true, storageDeleted: true}`, then `GET /media/{id}` 404 and the anonymous file URL 404. `DELETE /schema/collections/{slug}` 200. `DELETE /schema/block-types/{slug}` returned the site's 404 page, so no leaf may name that path.

editor-access Probes, S6 (token scope):
  - Scopes: a token with the content, media, schema, menus, settings and transfer scopes got 403 `INSUFFICIENT_SCOPE` "admin" on `GET /_emdash/api/manifest` and `GET /_emdash/api/admin/users`. The middleware table (`core/src/astro/middleware/auth.ts:757-806`) requires `admin` for `/_emdash/api/admin/*` (except transfer), `/import`, `/plugins`, `/settings/backups` and every unlisted route, including the manifest. `admin` satisfies every rule. A token with `["admin"]` got 200 on both.

seo-surfaces Probes, S5 (Worker redirect table, used by an off-site end target):
  - Matching is exact. `/legacy-about/` fell through to EmDash's 302 `/404`, which `routeRules` marks CDN-cacheable (`public, max-age=300, stale-while-revalidate=86400`).
  - Rule for L6: the table stores each old path in both slash forms, or normalizes the trailing slash before the lookup.
  - `emdash-kit` takes the normalize branch, so this leaf writes one source per path (A,C).

- landing-hub S9, Rule for L10, verbatim: "`end-offer` creates the redirects first and then unpublishes, and the served-page check runs after the unpublish, never after the redirect alone. Because a cached 301 or 410 outlives the redirect's deletion, reversing an end is not an agent step."

### Excluded binding decisions
- deploy-runtime: the runtime profile, Worker, D1, R2 and site URL belong to `emdash-deploy-profile` and `emdash-launch`. This leaf adds a collection to a launched site and changes no binding, variable or domain.
- content-authority: update mode for approved fixes to existing entries belongs to `emdash-content-fixes`. This leaf creates a new collection and entry. It only reuses the proven read and publish calls.
- operations: backup, upgrade and health belong to `emdash-fleet-backup`, `emdash-upgrade-route` and `emdash-health-run`. The new collection is covered by their site-wide export and checks with no change here.
- landing-multi-offer 1a, 2a and landing-hub 3a forms and analytics: owned by `offer-walk-binding`, `offer-join-deploy` and `offer-analytics-join`. This leaf uses their bound slug, hub check and join deploy.
- landing-fleet 2a: Workers Paid preflight, owned by `emdash-deploy-profile`.
- scope 1a, 2a: products and blog. Not touched.
- runtime-shape 3a revised (launch after `analytics-apply-execute`) and 4a: the launch extension is `emdash-launch`'s. landing-hub 1a places this join extension after `deployment-bringup`.
- editor-access 1a, 2a, 3a, 4a: Access gate, OAuth app, email and launch acceptance belong to `emdash-launch` and `emdash-access-gate`. From editor-access this leaf keeps Q1 (the agency admin's token writes the schema, the client Editor then edits the new collection) and the `SETUP_COMPLETE` check from the 1a sequence.
- verification 1a seed, `astro dev` fill, `site export` and 2a output gates on `dist-emdash/`: whole-site conversion, owned by `emdash-conversion`. This leaf reuses its compare rules for one offer.
- media 3a is applied (20 MB limit). media 2a `Image` binding and cache header belong to `emdash-kit`.
- admin-branding 1a: admin config, owned by `emdash-kit` and `emdash-launch`.
- DRAFTING rules not applied: setup seed, import, deploy, go-live, email and backup. This leaf runs no setup, import, deploy profile change, domain change, email step or backup.

### Applied here: offer end
landing-fleet 3a and landing-hub 2a "hidden when ended" are owned by this leaf through the on-demand `end-offer` route, for offers on an EmDash hub. Reading applied:
- "unpublished": every published entry of the offer's collection goes through `POST .../{id}/unpublish`, which keeps the draft (`emdash/src/astro/routes/api/content/[collection]/[id]/unpublish.ts:1-5`).
- "redirects through the chosen redirect paths (EmDash for on-site, the Worker table for off-site) or returns 410": on-site targets and 410 use `POST /_emdash/api/redirects`. EmDash accepts `type: 410` with no destination (`emdash/src/api/schemas/redirects.ts:10-15,41-55`), serves terminal statuses before the page route, and skips destinations that are not site-relative (`emdash/src/astro/middleware/redirect.ts:80-110`). Off-site targets go into `emdash-kit`'s Worker table through a join deploy. The redirect is created before the unpublish, so the unpublish's cache purge exposes it.
- "legal pages stay reachable": the offer's disclaimer and privacy pages are prerendered code routes (`offer-join-deploy` criterion 5) and are not redirect sources.
- "data stays": no `DELETE` call is sent. Deletion is a separate agency retention decision.
- "hidden when ended": `PUT /schema/collections/{collection}` `{hidden: true}` removes it from the sidebar and keeps it reachable by API.
- landing-fleet merge: the operator stops the ads before the end. The route confirms this at a checkpoint.
- Static-hub offer end stays out: landing-fleet 3a is about EmDash landing offers.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: fixture runs use the real dev-bypass admin token and the real run uses the real `EMDASH_TOKEN`. No auth stub.
- Server-side authorization on every non-public path: the token has scope `admin` (editor-access S6), and EmDash checks it on every call. The new collection's admin pages use EmDash's own role checks, and this leaf adds no public write path.
- State changes as real backend mutations: every schema, media, entry and publish step is a real REST call, read back by ID.
- No hardcoded secrets: `EMDASH_TOKEN` is read from the client `.env` by the script and never printed.
- No vanity tests: resume, drift, non-string option, preview mismatch and running-offer change each fail a named check.
- Negative and edge cases: hub not joined, static hub, setup not complete, non-string options, missing block type order, oversize image, receipt drift, preview mismatch, running offer changed. For `end-offer`: each of the three targets, a resumed run, legal pages still served, no delete call, running offers unchanged.
- User-visible flow: the preview and the served offer. Playwright, headless Chromium, trace on, no video, loads the preview URL, variants and served routes, and keeps traces and captures as evidence.
- Cheapest sufficient test: plan and receipt logic in unit tests, all REST calls against a local EmDash fixture, and one real run on the agency test hub for what local cannot prove: the deployed schema calls, the signed preview on the Worker, publish on the live cache, and the ended offer's redirect or 410 after the purge.
- Chain trigger: consumes `offer-join-deploy`'s `hub-check.json` and deploy evidence, `emdash-conversion`'s `mapSectionsToSchema`, `capturePage` and `comparePages`, and `emdash-kit`'s route template, `toSchemaSlug` and `checkSelectOptions`. Their own code runs real in this leaf's tests. REST responses are never recorded for replay. The fixture runs real EmDash.
- Slow-run repair scope: the real run may fix this leaf's code only, each fix with a fail-first test. It reruns from the receipt's last verified step. Final proof is a run at the final commit.
- Writer and checker share one rule: the options rule (plain string arrays) is `emdash-kit`'s `checkSelectOptions(fields)`, called here on the REST field shape before any schema write (A,C). The schema slug rule is `emdash-kit`'s `toSchemaSlug` (A,B). The mapping and compare rules are `emdash-conversion`'s `mapSectionsToSchema`, `capturePage` and `comparePages`, called unchanged (A,B).
- Agent-owned work: the extension's yes/no answer, the join push checkpoint, the end target and the ads-stopped confirmation are product-flow operator choices, not leaf prerequisites. This leaf provisions its own agency test hub by running `emdash-launch`'s extension and the baseline go-live on a landing fixture, and deletes it after criterion 12 (A,B).
- Secrets in `.env`: `EMDASH_TOKEN` and the registry tokens live in the client `.env`.

## Leaf architecture

### Owned surfaces
- `.claude/extensions/emdash-add-offer/extension.yaml` and `extension.md` (new). Phases:
  1. `emdash-add-offer-check`: `dev-build-emdash`, route `add-offer-check`.
  2. `emdash-add-offer-schema`: `dev-build-emdash`, route `add-offer-schema` (block types, collection, fields, manifest check, media, draft entry).
  3. `emdash-add-offer-routes`: `dev-build-emdash`, route `add-offer-routes` (route files replacing the static offer pages).
  4. `emdash-add-offer-prep`: `dev-cf-workers-deploy`, scope `prep`, `checkpoint: true` (join prep with the push checkpoint).
  5. `emdash-add-offer-bringup`: `dev-cf-workers-deploy`, scope `bring_up` (join bring_up).
  6. `emdash-add-offer-publish`: `dev-build-emdash`, route `add-offer-publish` (preview compare, publish, served checks).
- `.claude/skills/dev-build-emdash/` on-demand route `end-offer`, subroutine `subroutines/end-offer/end-offer.md`, script `scripts/end-offer.ts` exporting:
  - `planOfferEnd(offer: OfferRecord, target: EndTarget): OfferEndPlan` (pure), where `EndTarget` is `{kind: "on_site", path} | {kind: "off_site", url} | {kind: "gone"}`
  - `applyOfferEnd(plan, api: EmDashApi, receipt: EndOfferReceipt): Promise<EndOfferReceipt>`
  - `endedChecks(domain, plan, before: SiteCapture[]): Promise<ServedResult>`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: `extension_points: [{after_phase: deployment-bringup, extension_ids: [emdash-add-offer]}]`.
- `.claude/skills/dev-build-emdash/`, created by `emdash-conversion`: routes `add-offer-check`, `add-offer-schema`, `add-offer-routes` and `add-offer-publish`, with subroutines under `subroutines/add-offer/`. Script `scripts/add-offer.ts` exports:
  - `planOfferSchema(offerData: OfferData, blockMap: BlockMap, language: string): OfferSchemaPlan` (pure). It calls `mapSectionsToSchema({collection: toSchemaSlug(offer_slug), urlPattern: "/<slug>", group, sections, blockMap, labels})` and then `checkSelectOptions` on every field list (A,B,C).
  - `applyOfferSchema(plan, api: EmDashApi, receipt: AddOfferReceipt): Promise<AddOfferReceipt>`
  - `uploadOfferMedia(images, api, receipt)`
  - `createDraftEntry(plan, data, api, receipt)`
  - `writeOfferEntryId(projectRoot, offerSlug, entryId, receipt)`: writes `offers[toSchemaSlug(offerSlug)]` into `src/emdash/entry-ids.json`, keeps every other key, and records the ID in the receipt. On resume it reads the file and requires the same ID (A,B).
  - `previewCompare(entry, api, staticBuild): Promise<CompareResult>`, built on `capturePage(url)` and `comparePages(emdash, approved)` from `emdash-conversion`'s `lib/compare.ts` (A,B)
  - `publishEntry(entry, api, receipt)`
  - `servedChecks(domain, offers, before: SiteCapture[]): Promise<ServedResult>`
- `.claude/skills/dev-build-emdash/scripts/libraries/emdash-api.ts`: typed REST client with `listCollections`, `createBlockType`, `createCollection`, `updateCollection`, `createField`, `uploadMedia`, `setMediaAlt`, `createEntry`, `getEntry`, `listEntries`, `previewUrl`, `publish`, `unpublish`, `createRedirect` and `getManifest`. Writes send `X-EmDash-Request: 1`. If `emdash-conversion` already ships a client there, this leaf adds the missing methods to it.
- Tests: `.claude/skills/dev-build-emdash/test/add-offer.test.ts`, `.claude/skills/dev-build-emdash/test/end-offer.test.ts`, and a local fixture under `.claude/skills/dev-build-emdash/test/fixtures/add-offer/` with one existing offer collection.

### Interfaces
Call order on the site, all under `/_emdash/api`, with IDs written to the receipt after each call:
1. `GET /manifest`
2. `POST /schema/block-types` (each)
3. `POST /schema/collections`
4. `POST /schema/collections/{slug}/fields` (each)
5. `GET /manifest` (requires every collection slug)
6. `POST /media` and `PUT /media/{id}` (each image)
7. `POST /content/{slug}` (`status: draft`)
8. `writeOfferEntryId`, then join prep, push checkpoint and join bring_up for one commit with the route files and `src/emdash/entry-ids.json` (A,B)
9. `POST /content/{slug}/{id}/preview-url` and Playwright compare
10. `GET /content/{slug}/{id}` (current `_rev`)
11. `POST /content/{slug}/{id}/publish`
12. Anonymous served checks

Receipt: `add-offer-receipt-v1`, holding `{offer_slug, collection, steps: [{name, status, ids, rev?, at}], captures_before, captures_after}`. On resume, each done step's IDs are read back with `GET /manifest` or `GET /content/{slug}/{id}` before the next step runs. A missing ID stops the run with `RECEIPT_DRIFT`.

`end-offer` call order, all under `/_emdash/api` unless noted, receipt `end-offer-receipt-v1` written after each call:
1. Operator checkpoint: ads stopped, target chosen.
2. `GET /content/{collection}?status=published` (paged until no `nextCursor` key)
3. Sources: `/<slug>` plus each variant path `/<slug>/v/<variant>` from `variant-manifest.json`, one source per path, because EmDash's middleware and the kit's Worker table both normalize the trailing slash (A,C). On-site or `gone`: `POST /redirects` `{source, destination?, type, groupName: "offer-end-<slug>"}` for each source. Off-site: one Worker table entry per source, then join prep, push checkpoint and join bring_up.
4. `POST /content/{collection}/{id}/unpublish` (each published entry)
5. `PUT /schema/collections/{collection}` `{hidden: true}`
6. `GET /schema/collections` and `GET /content/{collection}/{id}` read-back
7. Anonymous ended checks, polled up to 60 s

Between the route deploy (step 8) and publish (step 11), `/<slug>` has no published entry. The static offer is already public on the hub domain after the blueprint's `deployment-bringup`, so during this window `/<slug>` is public but unadvertised. Ads start only after `deployment-go-live` (A,C).

### Exclusions
- No `DELETE` call on entries, media, collections or block types. `DELETE /schema/block-types/{slug}` is not a working path (verification S6).
- No static-hub offer end.
- No `site import`, setup, Access gate, OAuth, email or deploy-profile change.
- No sitemap change. The kit sitemap finds offer collections at request time (`emdash-kit`).
- No change to the first offer's conversion (`emdash-conversion`).
- No `issues/` paths.

### Dependencies
- `offer-join-deploy`: `hub-check.json`, join prep and bring_up, `captureSite` and `compareSites`.
- `emdash-launch`: a launched EmDash landing hub with `SETUP_COMPLETE` and an `admin`-scoped `EMDASH_TOKEN`, and the launch contract (`launch-preflight`, `convert`, `launch`, `first-boot`) this leaf runs to provision its own agency test hub (A,B). Through it: `emdash-conversion` (the `dev-build-emdash` skill, block mapping, compare rules) and `emdash-kit` (route template, `checkSelectOptions`, `toSchemaSlug`, request-time sitemap of offer collections, and the Worker redirect table for off-site end targets).

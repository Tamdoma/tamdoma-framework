# Design: emdash-kit

## Binding decisions, verbatim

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

### media (Partial answer)
Operator 2026-09-29, verbatim: "1a | 2a | 3a - But this is only for the images that are added through M dash, am I correct? We are already optimizing images inside of the framework as a part of the build. | 3a"
- 1a: images in exported `src/data` fields (hero, block, gallery, OG) go to EmDash media through `$media`, with bytes unchanged. Icons, SVG backgrounds, patterns and component-only images stay site files. Every block image gets a sibling alt field prefilled from `src/data`, and media rows carry alt as the picker default. Logo and favicon stay site files rendered by the kit, and the Logo and Favicon settings stay empty, because EmDash serves SVG only as a download (media/image-endpoint.ts:59-70). This revises content-model 2a. Foreclosed: 1b everything in EmDash, 1c logo in settings.
- 2a: EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading. A kit middleware rule sets `public, max-age=3600` on image responses, with no `stale-while-revalidate`. The comparison proves original digests, alt, rendered dimensions, crop and a per-image size budget. Foreclosed: 2b purge on replace, 2c pre-made sizes or originals.
- 3a: no special large-site path. The limit is per file, and conversion fails any image over 20 MB before seeding. Foreclosed: 3b raised `maxUploadSize`, 3c direct R2 copy.
- Q1 (Images Paid or free) held: the operator asked whether resizing covers only images added through EmDash.

### media (Taken)
Operator 2026-09-29, verbatim: "q1 - pay.", after A clarified that resizing covers every content image in EmDash, including imported ones, from launch.
- 1a, 2a, 3a as recorded under Partial answer.
- Q1 pay: Cloudflare Images Paid is turned on for every account that hosts EmDash sites. This is a human-only prerequisite owned by the operator, once per account, and the bringup preflight checks it before the EmDash deploy. Foreclosed: free plan with monitoring.

### admin-branding
Operator 2026-09-29, verbatim: "1a | 2a |"
- 1a: `admin.siteName` is the business name, and `admin.logo` and `admin.favicon` point at the kit's `public/images/brand/` files. `admin.footerLabel` is the confirmed agency name, set once for the framework. The extension asks for a missing logo or favicon before writing the config. The light-background logo is used, with a contrast check and a browser check for an SVG favicon. The welcome pop-up's "EmDash" text is accepted. Foreclosed: 1b agency brand, 1c no credit.
- 2a: EmDash's own language resolution (cookie, then browser language, then English). The conversion writes collection, block and field labels in the client's working language. Dropdown options are readable values unless a probe proves value-and-label pairs show labels in the admin. `updateCheck: false`. Labels are checked in the dropdown, the selected value and list views before the client guide is written. Foreclosed: 2b Croatian catalog, 2c forced locale.

Operator 2026-09-29, verbatim: "n7 - yes, ok", answering the footer text "Built by MD Consulting".
- 1a refined: `admin.footerLabel` is per agency, since there are several agencies. It comes from the agency env variable `<LABEL>_EMDASH_FOOTER_LABEL`, for the first agency "Built by MD Consulting".

### scope
Operator 2026-09-29, verbatim: "1a - we will add ecommerce addon soon through akrogon, so they will be able to buy through Shopify for example. The product pages and product lists / collections whatever are never gonna be done through EmDash. | 2a | 3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash |"
- 1a: products, product lists and categories never go into EmDash, now or later. Their routes render on request from `src/data`, changed through code and Builds, and a later akrogon ecommerce addon (Shopify or similar) owns them. This is the one recorded exception to "EmDash is truth after import", so product fixes never use the REST update path. EmDash holds every other page, menus and the `site` entry. The kit sitemap lists these build-time routes next to EmDash entries. Foreclosed: 1b split product record, 1c EmDash catalog.
- 2a: a blog collection only when the approved IA has one. The project seed replaces EmDash's default `posts` seed, and first boot checks the collection list. A later blog is an agency change through code and Builds. Foreclosed: 2b empty blog everywhere, 2c blueprint switch.
- 3a: the landing-page extension is offered on request after `analytics-apply-execute`. The main page is one `pages` entry with blocks. Variant routes render that entry and swap in approved headline and CTA from code, so the variant manifest stays true. Forms, pixels and tracking stay in code. Foreclosed: 3b per-variant entries. The operator's note that many offers run at once, all editable, opens fork `landing-fleet`.

### landing-hub
Operator 2026-09-29, verbatim: "1 - Leaning toward A, but we already have an /admin-design-mini-blueprint skill. Look it up, can it be used to add to? Can we combine it somehow, so it's an elegant solution. We don't have to use it, I'm just asking. | 2a | 3a |"
- Q1: open. The operator leans 1a and asked about the mini-blueprint (answered in Findings).

Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
- 1a: one client repo, one `[project]` per offer. A first offer creates the client site. A later offer joins it only when the workspace has a hub binding (repo, Worker, domain) that verifies live, never because a receipt is missing. Join-mode inputs reach the blueprint's deploy phases: prep merges the offer folder and keeps the push checkpoint, bringup deploys on the existing Worker through Builds, with no new Worker, Access gate, setup, import or cutover, and go-live verifies the offer path. The EmDash "add to client site" extension attaches after `deployment-bringup`: REST schema and draft entry, signed-preview compare, publish. The receipt records each step and ID for resume, and running offers get a smoke check. Foreclosed: 1b operator answers first or later, 1c export and reimport.
- The operator's note makes joining a landing blueprint feature for static builds too. It doesn't exist today (see fork `landing-multi-offer`), so the EmDash join depends on it.
- 2a: one code folder per offer (`src/offers/<slug>/`, `public/offers/<slug>/`), scoped tokens and fonts, routes `/<slug>` and `/<slug>/v/<variant>`. Each offer is its own EmDash collection with its own block types, SEO enabled, found by the sitemap at request time, all in one sidebar group, and hidden when ended. Foreclosed: 2b shared block types, 2c prefixed types in `pages`.
- 3a: per client: landing domain, EmDash site and login, sitemap, redirects, one GTM and GA4 setup. Per offer: collection, design, variants, offer- and variant-tagged conversions, ad URLs, disclaimer, forms declaration with its own provider-key env name merged into one `forms.yaml`. Privacy and consent shared only when purposes and vendors match. Website and landing offers are two EmDash sites. Analytics apply gains add-without-removing, proven by a probe. Foreclosed: 3b landing inside the website site, 3c GTM per offer.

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

### deploy-runtime
Operator 2026-09-29, verbatim: "2a | 3a" and "1a (02)". Q1 was answered after the operator asked for the deploy skill's name (`dev-cf-workers-deploy`).
- 1a: `dev-cf-workers-deploy` gains `runtime: static|emdash` in the project deploy config. `static` is the default and is unchanged. `emdash` renders the Worker entry, bindings, cron, placement and `EMDASH_SITE_URL`, sets secrets from environment variables named in the accounts registry, replaces `main_absent` with an entry-file proof, and inspects `.wrangler/deploy/config.json` on every step. Pitfalls recorded in the merge also carry: exact wrangler 4.125.x run from the project, compressed size limit, five cron triggers per free account, Builds trigger audit, slow first response, 10 D1 per free account. The extension's deploy is a bringup rerun on the existing workers.dev Worker with `runtime: emdash`. It adds no new public deploy action (attach-point rebuttal B). Foreclosed: 1b separate EmDash deploy skill.
- 2a: moot under the revised attach point. Client review runs on the static site, so Lens never wraps EmDash pages. The extension turns the static review wrapper off before converting (attach-point B), and the kit's `src/worker.ts` has one variant.
- 3a: one permanent Worker, D1 and R2. Content is imported once, after client review. At go-live `EMDASH_SITE_URL` and Astro `site` change to the real domain, the domain is attached, and the admin, OAuth sign-in, media and cache purge are checked. Evidence records the deployed `EMDASH_SITE_URL`. The OAuth callback list includes both addresses. Custom-domain attach keeps Worker variables. Rollback keeps D1 and R2 under an explicit recovery policy because a static rollback serves stale content (attach-point B). Branch previews are off or isolated. Foreclosed: 3b separate preview and production stacks.

### CHART: Brief rules from fog
- Many locations: a location page loads one entry by slug. Listings and the kit sitemap read in cursor pages with an explicit limit, fail on a partial walk, and the sitemap URL count equals the published indexable entry count. Filters use stored fields, never ID arrays (the live `where` array is one unchunked `IN` list, loader.ts:916-919). The cold first-boot crawl at real size is the proof.
- Forms: stay on Formspark through `forms.yaml`, unchanged. Nothing reads `dist`, and the action carries the form ID. `form-integration` runs its browser check on the Worker preview URL, and a test submission needs per-run consent.

### Probe rules and facts, verbatim
content-model Probes:
  - Rule for L6 and L7 (hardens the S1 readable-values rule): select and multiSelect options in any seed or schema write are a plain string array. The kit's seed check fails on any non-string option before seed apply, and the conversion's verification reads `GET /_emdash/api/manifest` as admin and requires every collection slug from the seed to be present.
  - S4: `getEmDashEntry("pages", <ULID>)` finds the entry. `entry.id` is the slug, and the ULID is `entry.data.id`.
  - S4: `getEmDashCollection("pages", {limit, cursor})` returns `{entries, nextCursor, hasMore, cacheHint}`, and `nextCursor` is `undefined` on the last page. REST list `GET /_emdash/api/content/{collection}` omits the `nextCursor` key on the last page.
  - S4: `Astro.locals.emdash.db` is undefined for anonymous visitors (500 on `selectFrom`). `getDb()` from `emdash/runtime` works for everyone. Listing collections with `has_seo=1` and `routable=1` from `_emdash_collections` worked through it.
  - S4: Rule for L6: project code reads the database through `getDb()` from `emdash/runtime`, never `Astro.locals.emdash.db`. Code that needs the ULID reads `entry.data.id`.

seo-surfaces Probes:
  - Seed `redirects` applied, including `/old.html`. Served: `/old-about` 301 to `/about`. `/old.html` not redirected by EmDash (302 to `/404`), confirming 2a's Worker table for file-like sources.
  - Rule for L6: every `Astro.cache.set(...)` runs in route frontmatter under `src/pages/`. Routes fetch the menu, site settings and every shared entry they render (with `...WithCacheHint` loaders), set all hints there, and pass the data to layouts as props. Components never call `Astro.cache.set`. L8 acceptance edits a menu item and a site setting and requires cached pages that show them to change within 10 s.
  - Cause: Astro applies cache headers, including `Cache-Tag`, when the route's `next()` resolves (`astro/dist/core/cache/handler.js:67-70`), before a streamed page renders its layout. Tags set inside components are lost. The entry tag set in page frontmatter works (the home edit purged in about 4 s).
  - S4: Fix (deployed version `102a2613`): routes read settings only with `getSiteSetting(key)`, one call per key. That call reads the database once per request (`settings/index.ts:178-199`). The route tags the page with the literal `emdash:settings`, because `siteSettingsTag()` is not exported (`cache/chrome-tags.ts:10`). No route or layout calls `getSiteSettings()`. Otherwise `getSiteSetting` reuses the stale batch primed in the same request. Three rounds: cached `/about` (HIT) showed each new tagline after 0.8 s, 1.9 s and 1.4 s (MISS).
  - S4: Rule for L6: the kit's settings loader reads each needed key with `getSiteSetting(key)`, sets the hint `{tags: ["emdash:settings"]}` from one kit constant, and never calls `getSiteSettings()` or `getSiteSettingsWithCacheHint()`. The kit check fails any route, layout or component that calls them. L8 acceptance keeps the settings edit within 10 s as the proof.
  - S4: Limits: `EmDashHead` and plugins may still call `getSiteSettings()` for their own output (favicon, SEO defaults), so those parts can lag across isolates. Only title, tagline and logo were measured.
  - S5: Matching is exact. `/legacy-about/` fell through to EmDash's 302 `/404`, which `routeRules` marks CDN-cacheable (`public, max-age=300, stale-while-revalidate=86400`).
  - S5: Rule for L6: the table stores each old path in both slash forms, or normalizes the trailing slash before the lookup.

The S4 settings rule replaces the settings part of the S3 rule. Menus and shared entries keep `...WithCacheHint` loaders.

media Probes:
  - S3: `Image` from `emdash/ui` with `priority` renders `loading="eager"`, `fetchpriority="high"`, the source width and height, and a srcset from 640w up to 3200w for a 1600px source. With only `width={640}` it keeps the source height and crops (`fit=cover`). A plain string `image` is treated as a URL.
  - S3: The media file default is `public, max-age=0, must-revalidate`. Project middleware replaced it with `public, max-age=3600` locally, and `cloudflare-cdn-cache-control: no-store` stayed. Deployed, the default showed with `cf-cache-status: BYPASS` (verification S6).
  - S3: Rule for L6: pass `Image` the stored `ImageValue` object, set both width and height or neither, and never pass a media ID string. Media cache headers come from project middleware.
  - S3: Limits: the `/_image` resize response was not fetched, because locally its URL points at the deployed domain.

deploy-runtime Probes:
  - S6: `EMDASH_SITE_URL` from the wrangler vars is live locally. The anonymous admin redirect, invite URL, passkey RP ID, sitemap, robots and `/_image` links all point at the deployed domain, not 127.0.0.1.
  - S6: Rule for L6 and L7: local runs that crawl, compare or sign in set the site URL to the local origin for that run, and never read the deployed value. How to override it (for example a `.dev.vars` value or `--var`) is not probed, so L6 proves its chosen way in its own tests.
  - S10 (A): a local-only wrangler config passed as `cloudflare({configPath})` sets `EMDASH_SITE_URL` to the local origin, and the admin redirect, robots and a route's `process.env.EMDASH_SITE_URL` follow it. The deployed `wrangler.jsonc` is untouched. A new local binding ID gives a fresh D1.

admin-branding Probes (S2):
  - `admin.logo` and `admin.favicon` render: `<link rel="icon" href="/probe-favicon.svg">` and `adminBranding {logo, siteName}`. Playwright found the logo `img` in the sidebar.
  - `toolbar: false` removes the toolbar for a signed-in admin. Signed-in Editor and anonymous pages were identical. `updateCheck: false` makes `GET /_emdash/api/admin/core-update` return `latest: null`, `checkedAt: null`.

verification Probes:
- S3 gated import, analyze (2026-09-29, operator ran `scratchpad/probe-emdash-gated.ts site import ../probe.emdash --analyze --json` with an API token scoped to `transfer:analyze` and `transfer:execute`, plus the Access service token in `EMDASH_HEADERS`). The CLI verified the package (`sha256:13122b0b…`, 16 files) and reached EmDash through the gate. EmDash answered `TRANSFER_TARGET_NOT_EMPTY`. D1 count: 2 rows in `_emdash_redirects` and nothing else. Setup applied the seed's redirects, and `site-transfer.mdx:80` counts redirects as content, not scaffold. Rule for L6 and L7: the seed used at setup has no redirects and no content. Redirects travel only in the site package. Probe repair: the two rows were deleted in D1 and the count re-read as 0.
  - `npx emdash seed --validate seed/seed.json`: exit 0 "Seed file is valid". Limit: it accepted a `select` with value-label pair options that later breaks writes (see admin-branding), so validation doesn't prove data or options.
  - `astro dev` then `GET /_emdash/api/setup/dev-bypass?token=1`: 200, admin created, token returned. Collections, blocks, menus, redirects, `site` entry and content applied.

admin-branding Probes:
  - `select` with `validation.options` as value-label objects: seed validate and apply accept it, but every later `PUT` of that entry fails `VALIDATION_ERROR day_pair: Invalid input: expected [object Object]`. Result: 2a's default holds. Dropdowns use readable string values only, and value-label pairs are foreclosed.

## Excluded binding decisions
- verification Taken: the seed script, local fill, crawl compare, gate rerun and `site export` belong to `emdash-conversion`. This leaf takes only the seed-shape probe rules above, which its seed check enforces.
- content-authority: the REST update mode and fix records belong to `emdash-content-fixes` and to the page-to-entry map in `emdash-conversion`. The kit adds no write path.
- operations: backup, health run and upgrade route belong to `emdash-fleet-backup`, `emdash-health-run` and `emdash-upgrade-route`. The kit supplies the pins a new project starts from. `emdash-upgrade-route` bumps the client project's `package.json` and lockfile, not `EMDASH_BASELINE` (A,B).
- landing-fleet: one site per client, Workers Paid and ended-offer handling are launch and offer-join work (`emdash-launch`, `emdash-offer-join`). The kit route shape for offers comes from landing-hub 2a, copied above.
- landing-multi-offer: static offer walking, join-mode deploy and the unchanged-output gate belong to the `landing-multi-offer` issue.
- deploy-runtime 1a and 3a: the deploy profile, bindings, secrets and site URL switch belong to `emdash-deploy-profile` and `emdash-launch`. Only 2a (one `src/worker.ts` variant) shapes this leaf.
- Cross-leaf deploy, go-live, email activation and backup probe rules: they bind L4, L8, L11 and L12, not the kit.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
1. Never mock auth. The Playwright run signs in through the real local dev-bypass, which creates a real admin and session in the local database. No test stubs EmDash auth.
2. Server-side authorization on every non-public path. The kit adds no non-public path. The middleware only adds headers and never touches `/_emdash/api/*` auth. The e2e run checks that anonymous `GET /_emdash/admin` goes to the login page.
3. State changes are real backend mutations. The fixture site is filled by the real seed apply into local D1 through dev-bypass. No test writes rows directly.
4. No hardcoded secrets. The fixture needs no secret. The dev-bypass token is held in memory by the test and never printed or written.
5. No vanity tests. Every test pins a failure the probes found or a shape a later leaf depends on.
6. Negative and edge tests are mandatory. Each check code in done-criteria 4 and 5 has a failing fixture. The redirect table covers a miss. The sitemap builder covers a partial walk, a draft, a noindex entry, a non-canonical entry and an empty collection whose tag must still be set (A,B). `toSchemaSlug` covers a hyphenated offer slug, a hyphenated role and an input that stays invalid (A,B).
7. User-visible flow. Public pages and the admin screen are user-visible, so done-criterion 7 is a Playwright run (headless Chromium, trace on, no video). The trace path goes in the implementation report. `@playwright/test` is already a framework dev dependency.
8. Cheapest sufficient test. Pure functions (redirect match, adapters, sitemap builder, slug normalizer) get `bun test` unit tests. Query and seed rules get static checks on fixtures. Only what needs a running EmDash (headers on real responses, the sitemap route override, media Cache-Control, admin branding, the local site URL) uses the e2e run. Cache purge on a deployed site needs a real Cloudflare zone, so the warm-sitemap refresh after publish, noindex and delete is proven in `emdash-launch` criterion 8 (A,B). Locally the e2e run proves the sitemap content changes after each of the three writes.
9. Chain trigger. This leaf's outputs (kit patterns, `block-map.json`, `verify-emdash-seed.ts`, `verify-emdash-queries.ts`) are consumed by `emdash-conversion`. This leaf has no model or outside stage, so every stage runs real in its own checks.
10. Slow or live run. Not a slow-run leaf. Nothing here calls Cloudflare.
11. Writer and checker share one rule. `block-map.json` is written only by `generate-emdash-block-map.ts`, and `--check` fails on drift. The seed rules live once in `verify-emdash-seed.ts`, which exports `checkSeed(seed, mode, registry)` and `checkSelectOptions(fields)` so `emdash-conversion` and `emdash-offer-join` import them rather than copying them (A,C). The URL-slug-to-schema-slug rule lives once in `kit/emdash/schema-slug.ts` (A,B). The cache and listing rules live once in `verify-emdash-queries.ts`, and `libraries/emdash-runtime-guide.md` cites them by code without restating logic. The sitemap walk depends on group size, so its unit test uses a page size of 2 with 5 entries (must pass) and a walk that stops early (must fail `SITEMAP_PARTIAL_WALK`). The real-size cold crawl belongs to `emdash-launch`.
12. Leaf work is agent-owned. No human-only step.
13. Secrets in `.env`. None needed.

## Leaf architecture

### Owned surfaces
All paths are relative to `/home/ivan/Work/infra/tamdoma/framework/`.

Version pins:
- `.claude/skills/dev-build-astro/kit/astro-baseline.mjs`: add `export const EMDASH_BASELINE` next to `ASTRO_BASELINE`. It holds exact versions for `emdash`, `@emdash-cms/cloudflare`, `@astrojs/cloudflare`, `@astrojs/react`, `react`, `react-dom` and `wrangler`. `emdash` and `@emdash-cms/cloudflare` must be equal. The set with astro 7.3.3 from `ASTRO_BASELINE` installs with no peer warnings (verification S8). `wrangler` has one source, L4's `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt`, and a kit test fails when `EMDASH_BASELINE.wrangler` differs from it (A,B,C). deploy-runtime 1a names "exact wrangler 4.125.x" from the merge, and no probe ran 4.125.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-package.emdash.json`: the dependency block the conversion merges into the project `package.json`. It removes `@astrojs/sitemap`, and a test asserts it equals `EMDASH_BASELINE`.

Config and entry:
- `kit/emdash/pattern-emdash-astro-config.mjs`. It starts from the fixture shape (`output: "server"`, `cache: { provider: cacheCloudflare() }`, `routeRules`, `react()`, `emdash({ database: d1({ binding: "DB", session: "auto" }), storage: r2({ binding: "MEDIA" }) })`) and adds:
  - `adapter: cloudflare({ configPath: process.env.EMDASH_LOCAL_WRANGLER_CONFIG })`. The variable is set only by `startLocalEmDash`, so builds and deploys read the project `wrangler.jsonc` as before (deploy-runtime S10) (A,B).
  - `site` from `site-url.cjs`, the same as the static template, so the Builds `SITE` value that L4 switches at go-live sets Astro `site` on the next build (A,C F6).
  - `trailingSlash: 'never'`, `toolbar: false`, `updateCheck: false`, `authProviders: [github()]`, `plugins: [cloudflareEmail({ from: '[EMAIL_FROM]' })]`, and `admin: { siteName: '[SITE_NAME]', logo: '[LOGO_PATH]', favicon: '[FAVICON_PATH]', footerLabel: '[FOOTER_LABEL]' }`.
  - `routeRules` for `/`, every page and family route, offer routes and `/sitemap.xml`, with maxAge 300 and swr 86400 as in the probe.
  - It keeps `svelte()` for existing islands and the `buildOrigin` integration.
  - It has no `@astrojs/sitemap`, no sitemap finalizer and no page-map writer.
  - Bracket slots are filled by `emdash-conversion`. This leaf never reads env.
- `kit/emdash/pattern-emdash-worker.ts`: exports the same symbols as the fixture's `src/worker.ts` (default handler with `scheduled: createScheduledHandler()`, and `PluginBridge`). Its `fetch` first calls `matchWorkerRedirect(url, table)` from `kit/emdash/worker-redirects.ts` against `src/emdash/worker-redirects.json`, then passes the request to the EmDash handler. There is one variant (deploy-runtime 2a).
- `kit/emdash/worker-redirects.ts`: `matchWorkerRedirect(url: URL, table: WorkerRedirectTable): WorkerRedirect | null`, a pure function. The table shape is `{ version: 1, rules: [{ source, destination, status: 301 | 302 | 410 }] }`. It strips one trailing slash from the path (except `/`) before the lookup, so `/legacy-about/` and `/legacy-about` match the same rule (seo-surfaces S5). The redirect keeps the query string.
- `kit/emdash/pattern-emdash-middleware.ts`. It merges the headers in `src/emdash/security-headers.json` (a map of header name to value, the same map prep writes to `_headers` today) into every response that has no such header yet. It sets `Cache-Control: public, max-age=3600` on every response whose `Content-Type` starts with `image/` and whose path starts with `/_emdash/api/media/file/` or `/_image`, which covers media files and resized images. It leaves EmDash admin responses' CSP and baseline headers unchanged.
- `kit/emdash/site-settings.ts`: `export const EMDASH_SETTINGS_TAG = "emdash:settings"` and `loadSiteSettings<K extends SiteSettingKey>(keys: readonly K[]): Promise<{ values: Pick<SiteSettings, K>, cacheHint: { tags: [typeof EMDASH_SETTINGS_TAG] } }>`. It calls `getSiteSetting(key)` once per key and never calls `getSiteSettings()` or `getSiteSettingsWithCacheHint()` (seo-surfaces S4 rule). The literal is needed because `siteSettingsTag()` is not exported.
- `kit/emdash/local-dev.ts` (A,B):
  - `renderLocalWranglerConfig(input: { localId: string, port: number }): LocalWranglerConfig` is pure. It returns `main: "../src/worker.ts"`, the compatibility date and flags of the kit Worker, the deployed binding names (`DB`, `SESSION`, `MEDIA`, `IMAGES`, `EMAIL`) with local-only IDs (`database_id` and KV `id` equal to `localId`, bucket `<localId>-media`), and `vars.EMDASH_SITE_URL: http://127.0.0.1:<port>`.
  - `startLocalEmDash(input: { projectPath: string, port: number, localId: string }): Promise<{ origin: string, stop: () => Promise<void> }>` writes that config to `<projectPath>/.emdash/wrangler.local.jsonc` (gitignored under `.emdash/`). It then starts `astro dev --host 127.0.0.1 --port <port>` with `EMDASH_LOCAL_WRANGLER_CONFIG` pointing at it and `SITE` set to the local origin. `stop` runs `astro dev stop`, since astro 7 runs dev as a daemon.
  - The site URL, sitemap, robots and admin redirect then name the local origin, and the deployed value is never read (deploy-runtime S10). A new `localId` gives an empty D1, KV and R2 with no file moves, so the conversion source and the import target are two IDs in one project.
  - `emdash-conversion` and `emdash-content-fixes` start every local site through it.
- `kit/emdash/schema-slug.ts`: `toSchemaSlug(slug: string): string` replaces every `-` with `_` and throws `SCHEMA_SLUG_INVALID` when the result fails EmDash's `^[a-z][a-z0-9_]*$` (`api/schemas/common.ts:47`). It is the one mapping from an offer URL slug to its collection slug, and from `<collection>_<role>` to a block type slug. `emdash-conversion`, `emdash-offer-join`, the offer route and `entry-ids.json` all use it (A,B).

Routes (each sets every cache hint in its frontmatter):
- `kit/emdash/pattern-emdash-home-route.astro`. It loads the `pages` entry by `entryIds.home` from `src/emdash/entry-ids.json` with `getEmDashEntry`. It loads the `site` entry by `entryIds.site`, the menus by name with `getMenuWithCacheHint`, and settings with `loadSiteSettings`. It calls `Astro.cache.set` for each hint and passes chrome and SEO to the layout as props.
- `kit/emdash/pattern-emdash-entry-route.astro`: one route per routable collection, placed at the collection's URL pattern. It loads one entry by slug and returns 404 when the entry is missing or is the home entry.
- `kit/emdash/pattern-emdash-offer-route.astro` and `pattern-emdash-offer-variant-route.astro`. The first serves `/<offer_slug>` and loads the offer's entry by `entryIds.offers[toSchemaSlug(<offer_slug>)]` (A,B). The second serves `/<offer_slug>/v/[variant]`, renders the same entry and swaps in the approved headline and CTA from `src/offers/<offer_slug>/` code (scope 3a, landing-hub 2a). It returns 404 for an unknown variant.
- `kit/emdash/pattern-emdash-404.astro`: a real 404 status with a `noindex` robots meta and no canonical, og:url or twitter:url tag, as `verify-404.js` requires. The chrome loads the same way as in the other routes.
- `kit/emdash/pattern-emdash-sitemap-route.ts` (`src/pages/sitemap.xml.ts`):
  - It reads the routable collections with SEO on through `getDb()` from `emdash/runtime` (the same query `handleSitemapData` uses in `api/handlers/seo.ts`), never `Astro.locals.emdash.db` (content-model S4 rule).
  - It walks each collection with `getEmDashCollection(type, { limit, cursor })` until `nextCursor` is `undefined`. A walk that returns fewer entries than the collection's published count throws `SITEMAP_PARTIAL_WALK`.
  - It maps each entry through the same resolver as the routes and drops drafts, `site`, noindex and non-canonical entries.
  - It puts the home entry (matched on `entry.data.id`, since `entry.id` is the slug) at `/` and adds the code routes from `src/emdash/static-routes.json` (products and categories, scope 1a).
  - It sets the cache hint of every routable SEO collection, including one with no published entry, so a first publish into an empty collection purges the sitemap (seo-surfaces 1a) (A,B). It returns one flat `urlset`.
- `kit/emdash/pattern-emdash-sitemap-collection-route.ts` (`src/pages/sitemap-[collection].xml.ts`): returns 404, so the project claims the path that EmDash would otherwise serve (seo-surfaces S6).
- `kit/emdash/sitemap-builder.ts`: the pure part of the sitemap. `buildSitemapUrls(pages: CollectionPage[], resolver, staticRoutes, homeId): string[]`, `sitemapCacheHint(pages: CollectionPage[]): CacheHint` (the union of every walked collection's hint, empty ones included) and `renderUrlset(urls, origin): string`.

Rendering:
- `kit/emdash/pattern-emdash-layout.astro`. It is based on `kit/pattern-layout-template.astro`. It takes `seo: SeoMeta` from `getSeoMeta` (package `emdash`, seo-surfaces S7) as a prop and renders `<title>` and meta from it, with the framework `@graph` JSON-LD as the only JSON-LD. It does not import `EmDashHead`, `EmDashBodyStart` or `EmDashBodyEnd`. The favicon links point at `/images/brand/` files. It never calls `Astro.cache.set`.
- `kit/emdash/pattern-emdash-sections.astro`: renders an entry's `blocks` field. For each item it looks up `_type` in the generated `src/emdash/block-registry.ts` (`Record<string, AstroComponent>`) and passes `blockToSectionProps(block)`. An unknown `_type` throws during rendering, so the page fails loudly.
- `kit/emdash/adapters.ts`, pure functions:
  - `menuToNavigation(menu, panels): NavigationSpec` rebuilds the `src/data/shared/navigation.json` shape. Dropdown panels stay in code and are keyed by recorded menu item ID.
  - `siteEntryToChrome(entry): SiteChrome` rebuilds the `src/data/shared/site-chrome.json` shape.
  - `blockToSectionProps(block): SectionProps` rebuilds the composition-data-v1 section shape, turning `<field>_alt` siblings into image `alt`.
  - `heroFromEntry(entry): HeroProps` reads the fixed hero fields.
- `kit/emdash/pattern-emdash-image.astro`: wraps `Image` from `emdash/ui`. Its props are `image: ImageValue` (the stored value, never a media ID string), `alt` and `sizes`, plus `size?: { width: number, height: number }`, so width and height come together or not at all (media S3 rule). It sets `loading="eager"` and `fetchpriority="high"` when `priority` is true (hero only), and lazy loading otherwise.
- `kit/emdash/block-map.json`: generated from `.claude/skills/_shared/schemas/section-shape-contract.ts`.
  - Rows: `{ role, blockType: string | null, pageFields: string[] | null, fields: [{ name, type, required, markdown?: true }] }`.
  - `hero` has `blockType: null` and page fields.
  - Image fields get a sibling `<name>_alt` string field.
  - Repeater item text is a Markdown `text` field.
  - `related-links`, `child-listing` and `service-area-grid` keep only their text fields (links and items come from menus, collections and code).
  - `kit/emdash/labels/<lang>.json` holds the label catalogs that the conversion reads for the client's working language. `en` and `hr` ship first.

Scripts, library and tests:
- `.claude/skills/dev-build-astro/scripts/generate-emdash-block-map.ts [--check]`.
- `.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts <seed.json> --mode setup|fill [--registry <block-registry.ts>]`. It exports `checkSeed(seed: EmDashSeed, mode: SeedMode, registry: ReadonlySet<string>): SeedIssue[]` and `checkSelectOptions(fields: readonly SchemaField[]): SeedIssue[]`. `checkSelectOptions` takes the REST field shape `{slug, type, validation}` that both a seed and the schema API use, and `checkSeed` calls it for every collection and block type (A,C). Codes: `SEED_OPTION_NOT_STRING`, `SETUP_SEED_HAS_CONTENT`, `BLOCK_RENDERER_MISSING`, `SEO_NOT_ENABLED`, `SITE_COLLECTION_ROUTABLE`.
- `.claude/skills/dev-build-astro/scripts/verify-emdash-queries.ts <project>`. It scans `src/` with the TypeScript compiler API. Codes: `CACHE_SET_OUTSIDE_ROUTE`, `SHARED_LOADER_WITHOUT_HINT`, `UNBOUNDED_LISTING`, `ID_ARRAY_FILTER`, `FETCH_IN_LOOP`, `SITE_SETTINGS_BATCH_READ` (any `getSiteSettings(` or `getSiteSettingsWithCacheHint(` call) and `LOCALS_DB_READ` (any `Astro.locals.emdash.db` read).
- `.claude/skills/dev-build-astro/libraries/emdash-runtime-guide.md`: when each pattern is used, and the check codes by name.
- `.claude/skills/dev-build-astro/test/emdash-kit/`:
  - `site/` is a fixture project built only from the patterns. It has a setup seed and a fill seed that pass `verify-emdash-seed.ts`, two `pages` entries, one family collection with two entries, one offer collection with a hyphenated offer slug and a variant, one routable collection with no entries, a `site` entry, a menu, a file-like redirect, one image, and a `wrangler.jsonc` whose `EMDASH_SITE_URL` is a deployed-style address, so the e2e run proves `startLocalEmDash` overrides it.
  - `negative/` holds one fixture per check code.
  - `*.test.ts` holds the unit tests.
  - `e2e.spec.ts` holds the Playwright run.
- `package.json` (framework root): `test:emdash-kit` (`bun test .claude/skills/dev-build-astro/test/emdash-kit/`) and `test:e2e:emdash-kit` (Playwright on `e2e.spec.ts`, trace on, video off).
- `kit/README.md` and `kit/quickref.md`: one line per new pattern.

### Interfaces other leaves rely on
- Project files the conversion writes and the patterns read:
  - `src/emdash/entry-ids.json`: `{ home: string, site: string, offers: Record<string, string> }`.
  - `src/emdash/worker-redirects.json`.
  - `src/emdash/security-headers.json`.
  - `src/emdash/static-routes.json`: `{ routes: string[] }`.
  - `src/emdash/block-registry.ts`.
- `checkSeed` and the codes above. `emdash-conversion` imports them.
- `checkSelectOptions(fields)`. `emdash-offer-join` calls it on each REST block type and field plan before the first write (A,C).
- `toSchemaSlug(slug)`. `emdash-conversion` and `emdash-offer-join` name every offer collection and block type through it (A,B).
- `block-map.json` rows and `labels/<lang>.json`.
- `EMDASH_BASELINE`, the dependency set a new project starts from. Its `wrangler` equals L4's `wrangler-emdash-version.txt` (A,B,C).
- `renderLocalWranglerConfig` and `startLocalEmDash`, used by `emdash-conversion` and `emdash-content-fixes` for every local run (A,B).

Promises this leaf accepts for `emdash-launch`:
- The config has the GitHub auth provider, `updateCheck: false`, `admin.footerLabel` and the `cloudflareEmail({ from })` slot. `emdash-conversion` fills the slots.
- Public pages send `cache-control: no-cache` to browsers and are cached at the edge by `routeRules`. Media file and resized-image responses send `public, max-age=3600`. `emdash-launch` first-boot checks verify both on the deployed site.
- A warm `/sitemap.xml` refreshes after a publish, a noindex write and a delete. `emdash-launch` criterion 8 proves it on the deployed site (A,B).
- Routes read settings only through `loadSiteSettings`, so a settings edit purges cached pages. `emdash-launch` acceptance proves it within 10 s.
- `startLocalEmDash({projectPath, port, localId})` starts the spine's stage 2 target with a new local ID (A,B).

Needs this leaf places on `emdash-deploy-profile` (outside this issue), accepted by A's decision 2 (A,C). Under `worker.runtime: emdash`:
- The Worker `main` is the project's `src/worker.ts` (L4 criterion 2).
- Prep skips `assertSitemapFinalizerPair` and the `_headers` write, because the middleware sets the headers from `src/emdash/security-headers.json` (L4 criterion 2).
- Wrangler is pinned from L4's own `data/wrangler-emdash-version.txt`. This leaf tests that `EMDASH_BASELINE.wrangler` equals it. L4's preflight halts on a project-local wrangler that differs from the pin (L4 criterion 3).

### Exclusions
- No change to static kit behavior. `pattern-astro-config-template.mjs`, the sitemap finalizer, `pattern-page-map-writer.cjs` and the layout template stay unchanged.
- No deploy config, `wrangler.jsonc`, bindings or secrets (`emdash-deploy-profile`).
- No seed building, content fill, crawl or gate rerun (`emdash-conversion`).
- No REST writes (`emdash-content-fixes`).
- No cache purge proof on a deployed zone (`emdash-launch` acceptance).
- No product or category routes. They keep today's `src/data` routes.

### Dependencies
- The EmDash 1.0.1 package API as used by the probe fixture: `emdash`, `emdash/ui`, `@emdash-cms/cloudflare` and `@emdash-cms/cloudflare/worker`.
- `_shared/schemas/section-shape-contract.ts` as the block map source.
- `emdash-deploy-profile` (L4, blocked-by): it creates `.claude/skills/dev-cf-workers-deploy/data/wrangler-emdash-version.txt`, the single wrangler pin that criterion 2's second test reads, and the `emdash` registry block the kit's config reads. (A,B)

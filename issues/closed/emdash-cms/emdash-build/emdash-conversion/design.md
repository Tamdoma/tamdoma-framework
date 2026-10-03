# Design: emdash-conversion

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

### verification (Partial answer)
Operator 2026-09-29, verbatim: "1 - how fast will that be for a 100 page website? | 2a"
- 2a taken: output gates rerun on the crawl (`dist-emdash/` in place of `dist`). `script-execution` runs against the running local site. `sitemap-shape` gains a per-collection rule. `motion-coverage` reruns. `architecture-compliance`, `composition-coverage` and `mockup-prefix` keep their static pass. First-boot checks 1-6 as in the merge, and checks 2-3 rerun on the real domain after go-live. Foreclosed: 2b `architecture-compliance` with EmDash rules (B).
- Q1 held on speed. A's estimate for 100 pages is unmeasured. The timing becomes a measured probe before handoff.

### verification (Taken)
Operator 2026-09-29, verbatim: "ok, 1a", after A's unmeasured estimate of 5-10 minutes of script time for 100 pages with no model spend, and a 10-minute threshold to switch to `astro build` plus `wrangler dev`.
- 1a: the conversion script writes one EmDash seed file (collections, fields, menus, `site` entry, content, `$media` images). `emdash seed --validate` must pass. `astro dev` plus `GET /_emdash/api/setup/dev-bypass?token=1` fills the local site and returns the export token. A crawl of every `.page-map.json` route, sitemap routes, redirects and one unknown URL goes into `dist-emdash/`. Narrow normalization only. An equality set, and text checked in both directions. `site export` runs from the verified local site. Probes before handoff: whether `$media` reads local images (fallback: local REST upload), and the timed full run on a real 100-page site, where more than 10 minutes means switching to `astro build` plus `wrangler dev`. Foreclosed: 1b data-only compare, 1c screenshot-only diff, `emdash seed --database`.
- 2a: as recorded under Partial answer.

Operator 2026-09-29, verbatim: "n10 - no test sites, we're gonna see how it works in real production, then seed issues later on"
- 1a revised: no timed test run on a sample site before handoff. The first production conversion records its run time in evidence, and a run over 10 minutes becomes a new seed issue. The external-operation probes still run before handoff on a throwaway two-page fixture that is deleted afterwards, because each named call needs one real run.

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

### content-authority
Operator 2026-09-29, verbatim: "1a |"
- 1a: the runtime-shape 2a conversion script gains one update mode. Import records a `src/data` page to entry ID map. Each fix goes to the owner of the broken thing: a stored value goes to EmDash, a generator goes to code. When the fix plan is prepared, each content fix is recorded as entry ID, revision token, field path by block `_key`, old value and new value, and is approved at the existing plan checkpoint. At apply time the script writes through REST `PUT /_emdash/api/content/{collection}/{id}` (`data` or `seo`) with the recorded token. A conflict, held lock or pending client draft sends that item back for review, and a fresh token is never fetched to push past it. It publishes with the revision returned by the write, reads through `.../compare`, and proves each fix on a fresh fetch of the served page. Evidence for content fixes is entry ID, revision and a served-page check, and `affected_files` stays for file changes. The same path serves later direct `write-content` apply-change, `targeted/missing-fields` and `targeted/apply-site-annotations` requests on a launched site. Menus, settings and media use their own APIs, each probed separately. The leaf uses an admin-created bearer token held in an env var. Reason: one scripted path, no model spend, and client edits are never overwritten. Foreclosed: 1b manual dashboard tasks, 1c edit `src/data` and push.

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

### CHART: Brief rules from fog
- Many locations: a location page loads one entry by slug. Listings and the kit sitemap read in cursor pages with an explicit limit, fail on a partial walk, and the sitemap URL count equals the published indexable entry count. Filters use stored fields, never ID arrays (the live `where` array is one unchunked `IN` list, loader.ts:916-919). The cold first-boot crawl at real size is the proof.
- Forms: stay on Formspark through `forms.yaml`, unchanged. Nothing reads `dist`, and the action carries the form ID. `form-integration` runs its browser check on the Worker preview URL, and a test submission needs per-run consent.

### Probe rules and facts, verbatim
content-model Probes:
  - Rule for L6 and L7 (hardens the S1 readable-values rule): select and multiSelect options in any seed or schema write are a plain string array. The kit's seed check fails on any non-string option before seed apply, and the conversion's verification reads `GET /_emdash/api/manifest` as admin and requires every collection slug from the seed to be present.

verification Probes:
  - `npx emdash seed --validate seed/seed.json`: exit 0 "Seed file is valid". Limit: it accepted a `select` with value-label pair options that later breaks writes (see admin-branding), so validation doesn't prove data or options.
  - `astro dev` then `GET /_emdash/api/setup/dev-bypass?token=1`: 200, admin created, token returned. Collections, blocks, menus, redirects, `site` entry and content applied.
  - `$media` from `http://127.0.0.1:4599/hero.png`: resolved to `null`, no request reached the server. `seed/apply.ts` calls `validateExternalUrl` (SSRF guard) before download. Result: the fallback is binding. The conversion uploads each image with `POST /_emdash/api/media` (multipart `file`), which returned 200 with `contentHash` (sha1), width and height, then writes the media value into the block through `PUT`.
  - `emdash site export --url --output --json` with the dev token: complete, 16 files, `packageDigest` sha256 recorded.
  - New rule from the probe: seed apply writes content without field validation, but REST writes validate. The conversion round-trips every entry once with `PUT` (current `_rev`) before export, so no entry exists that a client can't save.
- S3 gated import, analyze (2026-09-29, operator ran `scratchpad/probe-emdash-gated.ts site import ../probe.emdash --analyze --json` with an API token scoped to `transfer:analyze` and `transfer:execute`, plus the Access service token in `EMDASH_HEADERS`). The CLI verified the package (`sha256:13122b0b…`, 16 files) and reached EmDash through the gate. EmDash answered `TRANSFER_TARGET_NOT_EMPTY`. D1 count: 2 rows in `_emdash_redirects` and nothing else. Setup applied the seed's redirects, and `site-transfer.mdx:80` counts redirects as content, not scaffold. Rule for L6 and L7: the seed used at setup has no redirects and no content. Redirects travel only in the site package. Probe repair: the two rows were deleted in D1 and the count re-read as 0.
  - Rule for L7: always analyze with `--map-principal` to the target admin, and require `principal_unmapped` absent, 0 blockers, then `--confirm` on that exact digest, with the receipt stored as evidence (`verification: verified`, `receiptDigestValid: true`).
  - `published_at` keeps the first publish time (20:45:59Z). Only `updated_at` moves on republish, so evidence uses `updated_at` or the revision row.

media Probes:
  - `$media` can't read local images (SSRF guard, see verification). Conversion uploads through `POST /_emdash/api/media`. The upload ignores an `alt` form field, so alt is set with `PUT /_emdash/api/media/{id}` `{alt}` (200, alt stored). `contentHash` is sha1, so the original-digest comparison computes sha1 of the source file.

admin-branding Probes:
  - `select` with `validation.options` as value-label objects: seed validate and apply accept it, but every later `PUT` of that entry fails `VALIDATION_ERROR day_pair: Invalid input: expected [object Object]`. Result: 2a's default holds. Dropdowns use readable string values only, and value-label pairs are foreclosed.

seo-surfaces Probes:
  - Seed `redirects` applied, including `/old.html`. Served: `/old-about` 301 to `/about`. `/old.html` not redirected by EmDash (302 to `/404`), confirming 2a's Worker table for file-like sources.

content-authority Probes:
  - `GET /_emdash/api/content/pages/{id}`: returns `{item, _rev}`.
  - `PUT .../{id}` with `{data, _rev}` and header `X-EmDash-Request: 1`: 200. It creates a draft revision and leaves the live revision unchanged. Returns a new `_rev`.
  - `POST .../{id}/publish` with `{_rev}`: 200, draft becomes live.

landing-hub Probes:
  - Per-offer collection `offer_a` with `group` and its own block type applied from seed.
  - A block type not in the field's `allowedTypes`: `VALIDATION_ERROR block type "text_section" is not allowed by this field`, so per-offer block isolation holds.

verification S5 (agent-run gated import, 2026-09-30):
  - First `site import ../probe.emdash --analyze --json` exited 1 `TRANSFER_TARGET_NOT_EMPTY`. The fixture seed still carried 2 redirects. `GET /_emdash/api/redirects` listed them, and `DELETE /_emdash/api/redirects/{id}` twice (200) emptied it. The local run hit the same thing on a `content=0` site. This confirms the setup-seed rule: no redirects in the setup seed.
  - Analyze then returned `planned`, `executable: true`, no blockers, and `plan.principals[].id` for the package author. `GET /_emdash/api/admin/users` returned the one role-50 user. Both IDs were read by script, with no operator input.
  - `--analyze --map-principal <package id>=<admin id> --json` returned a new plan digest with the mapping in `plan.decisions.principalMappings`. `--plan <digest> --confirm --json` with `--map-principal` fails `INVALID_ARGUMENT` "Decisions can only be changed with --analyze". Without it, confirm returned `complete`, `verification: verified`, `receiptDigestValid: true`, with counts 3 collections, 5 entries, 5 revisions, 1 media, 3 redirects, 1 menu, 2 menu items, 3 settings.
  - Rule for L7 and L8: `--map-principal` goes only on the analyze call, and confirm takes only `--plan <digest> --confirm`. The import script reads both principal IDs itself.

verification S6 (deployed REST batch, 2026-09-30):
  - Media: `POST /_emdash/api/media` multipart `file` 200 with `contentHash: "sha1:<hex>"`, width, height and `storageKey`. `GET /media/{id}` 200, `PUT /media/{id}` `{alt}` 200, read back.
  - Manifest: `GET /manifest` 200 listed only `offer_a`, not `pages` or `site`. The fixture's `pages.day_pair` select stores options as `{value, label}` objects, and the manifest builder throws on them (`api/handlers/manifest.ts:367`, `value.charAt`) and drops the rest silently. The local run shows the admin then reports "Collection "pages" not found". This confirms the seed-options rule for L6 and L7: plain string options only, and the conversion requires every seed slug in the manifest.

content-model S4 (local, 2026-09-30):
  - Seed entries that have a slug get new ULIDs, so the seed ids are not kept. The slugless `site` entry keeps id `site`. Conversion maps entries by slug.
  - `.emdash/seed.json` takes precedence over `seed/seed.json` and the `package.json` `emdash.seed` path.
  - `dev-bypass?token=1&content=0` makes a site with the schema and no entries, but it still creates the seed's menus and redirects.

media S3 (local, 2026-09-30):
  - Seed `$media` from a 127.0.0.1 URL is blocked by the SSRF check and skipped with no error, leaving the image null. Upload goes through `POST /_emdash/api/media` (201, `contentHash` sha1 equal to `sha1sum`). Deployed upload is proven in verification S6.
  - Import changes each media `storageKey`. The old file URL returns 404 on the target, and the new one 200. Media IDs are kept.

deploy-runtime S6 (local `astro dev`, 2026-09-30):
  - `EMDASH_SITE_URL` from the wrangler vars is live locally. The anonymous admin redirect, invite URL, passkey RP ID, sitemap, robots and `/_image` links all point at the deployed domain, not 127.0.0.1. A symlinked `node_modules` made the admin return 500 (Vite "Denied ID"), and a real copy fixed it.
  - Rule for L6 and L7: local runs that crawl, compare or sign in set the site URL to the local origin for that run, and never read the deployed value. How to override it (for example a `.dev.vars` value or `--var`) is not probed, so L6 proves its chosen way in its own tests.

deploy-runtime S10 and verification S9 (local, 2026-09-30) (A,B):
  - A local-only wrangler config passed as `cloudflare({configPath})` gives the local site URL and local bindings, and leaves the deployed config untouched. A new local binding ID gives an empty D1, KV and R2 in the same project.
  - A local-to-local import on a fresh local ID completed `verified` with `receiptDigestValid: true` and kept entry IDs. The plan removed the target's seeded schema (`seeded_scaffold_removed`). A package filled only by seed apply and `PUT` had `plan.principals: []`, so no mapping was needed.
  - admin-branding S3: the admin labels show in the sidebar, list view, block picker, dropdown and selected value once options are plain strings. A "Get Started" dialog must be dismissed first.

How these apply: `fill-local.ts`, `gate-script-execution.ts`, `crawl-compare.ts`, `export.ts` and the local import target all start through `startLocalEmDash` from `emdash-kit` in the project itself, so no `node_modules` copy is made (S6 symlink failure). The source uses local ID `emdash-src` and the import target `emdash-dst-<run>` (A,B). Because `content=0` still applies the seed's menus and redirects, `fill-local.ts` deletes `.emdash/seed.json` once dev-bypass has applied it. A set-up site never reads the seed again, so the target start then applies only `seed/seed.json` (no menus, redirects or content) (A). Because media `storageKey` changes on import, no project file stores a media file URL. Entries and media are referenced by ID only.

## Excluded binding decisions
- deploy-runtime: the deploy profile, bindings, secrets, Builds and the site URL switch belong to `emdash-deploy-profile` and `emdash-launch`. The conversion never writes or edits the deployed `wrangler.jsonc`. Its local starts write only the gitignored `.emdash/wrangler.local.jsonc` through `emdash-kit`'s `startLocalEmDash` (A,B). Turning off the static review wrapper (2a) is done by `emdash-launch` before it calls `convert`.
- operations: backup, health run and the `upgrade` route belong to `emdash-fleet-backup`, `emdash-health-run` and `emdash-upgrade-route`. This leaf creates the skill that `emdash-upgrade-route` adds a route to.
- landing-fleet: one site per client, Workers Paid and ended-offer handling are launch and offer-join work. The conversion builds one offer collection per `offer_slug` (landing-hub 2a, copied above).
- landing-multi-offer: static offer walking, join mode and the unchanged-output gate belong to the `landing-multi-offer` issue.
- content-authority REST update mode: the fix records, token handling and apply path belong to `emdash-content-fixes`. This leaf owns only the page-to-entry ID map that import records (content-authority 1a) and the `PUT` round trip, which uses the same calls.
- editor-access 1a, 2a, 4a and Q1: the Access gate, OAuth app, acceptance and roles belong to `emdash-access-gate` and `emdash-launch`. This leaf applies only 3a's `cloudflareEmail({ from })` value, by writing it into the config from the sender domain that L4's `resolveEmdashAccount` returns (A).
- Cross-leaf deploy, go-live, setup claim, email and backup probe rules: they bind L4, L8, L11 and L12.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

How each rule applies here:
1. Never mock auth. Local fill, export, e2e and the local-to-local import all authenticate through the real dev-bypass admin and its token. No script or test stubs EmDash auth.
2. Server-side authorization. The scripts call only EmDash's own authenticated APIs. They add no endpoint.
3. State changes are real backend mutations:
   - Seed apply, media upload, alt write, `PUT`, publish, export and import all run against a real local EmDash with local D1 and R2.
   - Evidence of a write is the response `_rev` plus a fresh `GET`.
   - Publish evidence uses `updated_at` or the revision row, never `published_at`.
4. No hardcoded secrets.
   - The dev token lives in memory.
   - The `import.ts` CLI reads `EMDASH_TOKEN` and `EMDASH_HEADERS` from `process.env`. `runSiteImport` passes them to the `emdash` child process env only.
   - The agency variables are read by name.
   - No script prints a value.
5. No vanity tests. Each test pins a probe failure or a shape a later leaf reads.
6. Negative and edge tests are mandatory. Every failure code in the brief has a negative fixture. Markdown fixtures cover multi-line paragraphs, a table, non-ASCII text and a nested list.
7. User-visible flow. The admin labels and branding are user-visible, so done-criterion 7 is a Playwright run (headless Chromium, trace on, no video). The public pages are proven by the crawl compare over real HTTP responses, and `script-execution` runs a browser against the running local site.
8. Cheapest sufficient test.
   - Pure mapping (redirect split, labels, Markdown round trip, normalizer) gets unit tests.
   - Each script step gets one real local run on the fixture, because the probes found that seed validation, media and PUT behave differently from their docs.
   - The live import needs the deployed site and the Access gate, so it runs in `emdash-launch`.
9. Chain trigger.
   - This leaf consumes `emdash-kit` outputs (patterns, `block-map.json`, `checkSeed`, label catalogs) and runs them real.
   - It produces the site package, `entry-ids.json` and `page-entry-map.json`, which `emdash-launch` and `emdash-content-fixes` consume.
   - There is no model stage. The `emdash` CLI and dev server run real in every test.
10. Slow or live run. The first production conversion records `run_seconds` in the receipt (verification 1a revised). A run over 10 minutes is reported to the operator as a new seed issue, not fixed in this leaf.
11. Writer and checker share one rule.
    - `build-seed.ts` calls `checkSeed` from `emdash-kit` and never copies its rules.
    - The block and field shapes come only from `block-map.json`.
    - The redirect split regex `/\.\w{1,10}$/` is one exported constant used by both `build-seed.ts` and its test's expected table, with independent expected results.
    - The sitemap count rule in `verify-sitemap.js --runtime emdash` is tested with the fixture's real entry count (must pass) and with one indexable entry removed from the sitemap (must fail).
12. Leaf work is agent-owned. No human step. The operator only supplies the two agency variables before a production run.
13. Secrets in `.env`. The agency variables sit in the framework `.env`. The import token sits in the client repo `.env`.

## Leaf architecture

### Owned surfaces
All paths are relative to `/home/ivan/Work/infra/tamdoma/framework/`.

New skill `.claude/skills/dev-build-emdash/`:
- `SKILL.md`:
  - Frontmatter follows `meta-create-skill`: `name: dev-build-emdash`, `_schema_version: "3.0.1"`, `context: fork`, `argument-kind: handoff`, `workspace`, `output-type`, `effort`, `inputs`, `kit`, `libraries`, `context_loading` and `routes`.
  - Inputs: `project_path`, `workspace`, `project`, `deploy_config_path` (`.spec/workspaces/<ws>/infrastructure/deploy.yaml`), `composition_maps_path`, `analytics_config_path`, `redirect_map_path` (`/.spec/workspaces/[workspace]/deliverables/development/redirect-continuity/[project]/approved-redirect-map.json`, optional when the blueprint has no migration) and `offer_slug` (landing blueprints only).
  - Routes: `convert`, `import` and `targeted/apply-change`. `targeted/apply-change` reruns `convert` from changed `src/data` before import. After an import receipt exists, it halts with `IMPORTED_USE_UPDATE_MODE`.
- `subroutines/convert.md` and `subroutines/import.md`: each calls the scripts below in order and halts on the first non-zero exit.
- `kit/quickref.md`: the script list and failure codes.
- `verification-gates.json`:
  - Gates that point at `../dev-build-astro/scripts/*.js` with `--dist-dir dist-emdash`: `default-404`, `markdown-leak-dist`, `h1-meta-content`, `page-map`, `archetype-intent`, `nav-closure`, `schema-conformance`, `consent-lifecycle`, `analytics-id-presence`, `data-granularity` and `sitemap-shape` (with `--runtime emdash`).
  - `motion-coverage` on `src/`.
  - `script-execution` through `scripts/gate-script-execution.ts`.
  - `emdash-seed` and `emdash-queries` from `emdash-kit`.
  - `emdash-compare`, which reads the compare report.
  - `architecture-compliance`, `composition-coverage` and `mockup-prefix` are not listed, because they keep their static pass (verification 2a).

Scripts under `.claude/skills/dev-build-emdash/scripts/`:
- `write-profile.ts --project <path> --deploy-config <path> --analytics-config <path>`:
  - It copies the `kit/emdash/` patterns into the project:
    - `astro.config.mjs`, `src/worker.ts`, `src/middleware.ts` and the layout.
    - One home route, one entry route per routable collection, offer routes when `offer_slug` is set, the 404 route and both sitemap routes.
  - It fills the config slots:
    - `siteName` from the base layout's `siteTitle`.
    - `logo` from the `site-chrome.json` `logo.src` under `/images/brand/`.
    - `favicon` from `/images/brand/favicon.*`.
    - `footerLabel` from the env variable named by the account's `emdash.footer_label_env`, read with `readSecret` (A).
    - `from` as `cms@<sender domain>`, the local part used in the S3 email probe. The domain comes from L4's `resolveEmdashAccount(registry, config)` (A).
    - The account is `account_label` from the deploy config, looked up in the deploy accounts registry. Env names come from the registry and are never built from the label (A).
  - It writes `src/emdash/security-headers.json` from `loadAnalyticsHeaders()`. This leaf adds the `export` keyword to that function in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` as a one-line file overlap with L4, the same way L5 edits `cf-rest.ts`. The export is the only change to that file (A,C).
  - It merges `kit/emdash/pattern-package.emdash.json` into `package.json` and runs `bun install`.
  - It rewrites the chrome components (`Header.astro`, the mobile nav and `Footer.astro`) from `src/data/shared/*.json` imports to props passed by the layout.
  - It moves `dist/` to `dist-static/`. `.page-map.json` stays as the frozen route list, since the EmDash config has no page-map writer.
  - It adds `.emdash/`, `dist-static/` and `dist-emdash/` to `.gitignore`.
  - Failure codes: `ENV_MISSING`, `BRAND_FILE_MISSING`, `DATA_IMPORT_REMAINS` and `MIDDLEWARE_EXISTS`.
- `build-seed.ts --project <path> --composition-maps <path> [--redirect-map <path>] [--offer-slug <slug>]`:
  - Collections:
    - `pages` has hero page fields, a `blocks` field whose `allowedTypes` are the page block types, and SEO on.
    - There is one collection per template family, with SEO on.
    - There is one `site` collection that is not routable and has `admin.quickCreate: false`.
    - A blog is added only when the approved IA has one.
    - For a landing project, one collection is named `toSchemaSlug(offer_slug)` from `emdash-kit`, with its own block types and SEO on, inside one sidebar `group`. `urlPattern` keeps the hyphenated `/<offer_slug>` (A,B).
    - Products and categories are never included.
  - It adds one block type per `comp-*` component in the composition maps, named `toSchemaSlug(<collection>_<role>)`. Fields come from that role's `block-map.json` row. Labels come from `kit/emdash/labels/<lang>.json`, where `<lang>` is the base layout's `<html lang>`. Collections, block types and fields are built by `mapSectionsToSchema` in `lib/block-mapping.ts`, the same function `emdash-offer-join` calls (A,B).
  - The `site` entry comes from `site-chrome.json` fields. Menus come from `navigation.json`.
  - Settings get the site name, tagline, social and default SEO. Site URL, Logo and Favicon stay empty.
  - Redirects come from the approved map:
    - `redirect` and `merged` rows with an on-site target and a source not matching `/\.\w{1,10}$/` go to the fill seed `redirects`.
    - File-like sources and off-site targets go to `src/emdash/worker-redirects.json`.
    - `live-route` and `excluded` rows are skipped.
    - Loops, chains and duplicate sources fail.
  - Markdown body fields become Portable Text through `markdownToPortableText` from `emdash/client`. `portableTextToMarkdown` must give the normalized source back, else `LOSSY_MARKDOWN`.
  - Repeater item text stays Markdown in a `text` field.
  - Text after the metadata boundary in `.claude/skills/_shared/constants/metadata-boundary.json` fails `METADATA_IN_CONTENT`.
  - An image over 20 MB fails `IMAGE_TOO_LARGE`. The seed holds no `$media`, and images are listed in `.emdash/media-plan.json` for `fill-local.ts`.
  - Outputs:
    - `seed/seed.json`: setup mode, with collections, block types and settings, and no content, redirects or menus.
    - `.emdash/seed.json`: fill mode, with everything. It wins over `seed/seed.json` locally by EmDash's seed lookup order, and it is never committed.
    - `src/emdash/block-registry.ts` and `src/emdash/static-routes.json`, which lists product and category routes from `.page-map.json`.
  - It runs `checkSeed` on both seeds and `bunx emdash seed --validate` on both.
- `fill-local.ts --project <path>`:
  - It starts `astro dev` with `startLocalEmDash({projectPath, port, localId: "emdash-src"})` on a free port, calls `GET /_emdash/api/setup/dev-bypass?token=1` and keeps the token in memory. It then deletes `.emdash/seed.json` (A).
  - For each planned image it calls `POST /_emdash/api/media` (multipart `file`) and `PUT /_emdash/api/media/{id}` `{alt}`, and checks the returned `contentHash` against the source file's sha1.
  - For each entry it calls `GET /_emdash/api/content/{c}/{id}`, writes image values and `<field>_alt` values with `PUT` (`{data, _rev}`, `X-EmDash-Request: 1`), then `POST .../publish {_rev}`. Every entry gets this round trip even without images.
  - It lists entries per collection with `GET /_emdash/api/content/{c}` and maps seed entries to their new IDs by slug (content-model S4). The `site` entry keeps id `site`.
  - It reads `GET /_emdash/api/manifest` and requires every seed collection slug.
  - Outputs:
    - `src/emdash/entry-ids.json` (`home`, `site`, `offers`). `offers` is keyed by collection slug, `toSchemaSlug(offer_slug)` (A,B).
    - `/.spec/workspaces/<ws>/deliverables/development/emdash/<project>/page-entry-map.json`: `[{ route, data_file, collection, entry_id, blocks: [{ key, section_id }] }]`.
- `crawl-compare.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]`:
  - Without `--base-url` it starts the local site through `startLocalEmDash` and crawls the local origin. With `--base-url` it crawls that site, pinning the IP when `--resolve` is given.
  - It fetches every `.page-map.json` route, `/sitemap.xml`, `/robots.txt`, `/sitemap-<collection>.xml` for every collection slug in `seed/seed.json` (empty collections included) (A,B), every approved redirect source (no follow, with status and `Location` recorded) and one unknown URL.
  - It writes `dist-emdash/` with the same file names as `dist-static/` (`build.format: 'file'`, `trailingSlash: 'never'`), plus `.crawl-manifest.json` and `.build-origin.json`.
  - It normalizes only the local and static origins, mapped media URLs, JSON key order, collapsible whitespace outside `pre` and `code`, documented dev-only nodes, and asset hashes where the assets are verified equal.
  - It requires equal:
    - Status, title, meta description, canonical, robots and JSON-LD.
    - Heading order, ordered section text, and element structure and classes around each section.
    - Image original sha1, alt, rendered dimensions, crop and a per-image size budget.
    - Every link, navigation, forms, and scripts by source.
  - Text is checked in both directions.
  - Capture and compare go through `lib/compare.ts`, the same functions `emdash-offer-join` calls for one offer (A,B).
  - Output: `dist-emdash/.compare-report.json`. Failure codes: `COMPARE_MISMATCH` and `TEXT_NOT_ON_STATIC`.
- `run-gates.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]`: runs `verification-gates.json` with the same runner semantics as `skill-completion.ts` `runVerificationGates` (`${key}` from inputs, `spawnSync(process.execPath)`).
- `gate-script-execution.ts`: starts `astro dev` through `startLocalEmDash`, runs `../dev-build-astro/scripts/verify-script-execution.js --base-url <local>`, then stops the server.
- `export.ts --project <path>`:
  - It runs `bunx emdash site export --url <local> --output .emdash/site-package.emdash --json` with the dev token in the child env.
  - It writes `conversion-receipt.json` under the evidence folder with `packageDigest`, the step list with exit codes, `started_at`, `ended_at`, `run_seconds` and `written_paths` (every committed project path the conversion wrote, for `emdash-launch`'s `commitExactFiles`) (A).
- `import.ts --project <path> --url <site> --package <file>`:
  1. It reads `GET /_emdash/api/redirects` on the target and fails `TARGET_NOT_EMPTY` when any redirect exists. It deletes nothing.
  2. It runs `bunx emdash site import <file> --analyze --json` and reads the package principals from `plan.principals[].id`.
  3. It reads `GET /_emdash/api/admin/users` and requires exactly one role-50 user, whose ID is the target principal.
  4. When `plan.principals` is not empty, it runs `--analyze --map-principal <package id>=<admin id> --json` for each one and requires no `principal_unmapped`, 0 blockers and every mapping in `plan.decisions.principalMappings`. When it is empty, as in a package filled only by seed apply and `PUT` (verification S9), it uses the first plan and records `principals: []` (A).
  5. It runs `--plan <digest> --confirm --json` on the last analyzed digest, with no `--map-principal` (verification S5 rule).
  6. It requires `state: complete`, `verification: verified` and `receiptDigestValid: true`.
  7. It writes `import-receipt.json` to the evidence folder, with the argv of both calls and no token.
  8. It resolves every ID in `entry-ids.json` on the target with `GET /_emdash/api/content/{c}/{id}`.

  The steps live in the exported `runSiteImport({projectRoot, siteUrl, packagePath, token, emdashHeaders}): Promise<ImportReceipt>`, where `emdashHeaders` is an optional string. The CLI reads `EMDASH_TOKEN` (scope `admin`) and optional `EMDASH_HEADERS` from env and calls it. `emdash-launch` calls it in the process that holds the gate credentials and passes `emdashHeadersValue(credentials)` from L5. The function sends the headers on its own REST reads and puts token and headers only in the child env (A). Failure codes: `TARGET_NOT_EMPTY`, `PRINCIPAL_UNMAPPED`, `IMPORT_BLOCKED`, `IMPORT_NOT_VERIFIED` and `ENTRY_ID_MISSING`.
  For the local-to-local test (criterion 9), the target is the same fixture project after `fill-local.ts` removed `.emdash/seed.json`, started through `startLocalEmDash` with a new local ID and filled with `GET /_emdash/api/setup/dev-bypass?token=1&content=0` (verification S9) (A,B).
- `spine.ts` (A,B): the stage runner behind `bun run spine:emdash`, for the stage table in `CHART.md`. Stages are an ordered list of `{name, owner, run}`, where each `run` takes the previous stage output and returns its own. This leaf adds stage 1, conversion (the six convert scripts on the fixture project, all real), and stage 2 as the real local-to-local import above. L8 replaces stage 2 with the gated launch and adds stage 4. L9 adds stage 3. It writes `spine-report.json` with each stage as real or recorded and its source, and exits non-zero on any failed stage.
- `lib/redirect-split.ts`, `lib/labels.ts`, `lib/markdown-roundtrip.ts` and `lib/normalize.ts`: the pure parts.
- `lib/block-mapping.ts` (A,B): `mapSectionsToSchema(input: { collection: string, urlPattern: string | null, group: string | null, sections: readonly SectionSpec[], blockMap: readonly BlockMapRow[], labels: LabelCatalog }): CollectionSchemaPlan`. It is pure. It returns `{ collection: {slug, label, urlPattern, group, supports}, blockTypes: [{slug, label, fields}], fields }` in the REST schema field shape, with every slug from `toSchemaSlug`. `build-seed.ts` writes its result into the seed, and `emdash-offer-join` sends it over the schema API.
- `lib/compare.ts` (A,B):
  - `capturePage(url: URL): Promise<CapturedPage>` fetches one page and the sha1 of each image it references.
  - `comparePages(emdash: CapturedPage, approved: CapturedPage): CompareIssue[]` is pure. It applies the normalizer and equality set above.
  - `crawl-compare.ts` calls both for every route, and `emdash-offer-join` calls both for one offer's preview and variant routes.

Changes to `dev-build-astro` gates:
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js`: `resolveDistDir(argv: string[], projectPath: string): string`, where `dist` is the default.
- `verify-404.js`, `verify-markdown-leak.js`, `verify-h1-meta-content.js`, `verify-page-map.js`, `verify-archetype-intent.js`, `verify-nav-closure.js`, `verify-schema-conformance.js`, `verify-consent-lifecycle.js`, `verify-analytics-id.js`, `verify-astro-data-granularity.js` and `verify-sitemap.js` use `resolveDistDir` in place of `path.join(projectPath, 'dist')`.
- `verify-script-execution.js`: `--base-url` skips `serveDist` and uses the given origin.
- `verify-sitemap.js --runtime emdash`:
  - It skips the finalizer parity and split rules.
  - It requires one flat `urlset`.
  - It requires the count per collection to equal the published indexable entries in `page-entry-map.json` plus `static-routes.json`.
  - It requires every `sitemap-<collection>.xml` in the crawl manifest to be 404.
  - Codes: `SITEMAP_COLLECTION_COUNT_MISMATCH` and `SITEMAP_COLLECTION_ROUTE_SERVED`.

Tests and registration:
- `.claude/skills/dev-build-emdash/test/`: a static fixture client project built by the static kit (two pages, one family with two entries, a gallery image, a form section, a product route, a file-like redirect, Croatian `lang`), a landing fixture with one `offer_slug`, `negative/` fixtures per code, unit tests and `e2e.spec.ts`.
- `package.json`: `test:emdash-conversion` and `test:e2e:emdash-conversion`.
- `workflow/skill-dependencies.yaml`, `hooks/tests/skill-effort-pins.test.ts` and `docs/llm-context.md`: register the skill.
- `workflow/scripts/contracts-verify.ts` `SCRIPT_LANE_SKILLS`: add `dev-build-emdash` if `framework:verify` requires the script lane for it.

### Interfaces other leaves rely on
Accepted promises to `emdash-launch` (L8):
- `scripts/spine.ts` with stages 1 and 2. L8 swaps stage 2 for the gated launch and deletes the local import stage (A,B).
- The `convert` route. `emdash-launch` calls it after turning off the static review wrapper and before the EmDash deploy. The site package lands at `<project>/.emdash/site-package.emdash`. The conversion receipt's `written_paths` lists what the launch commits and pushes (A). The route names `convert` and `import` go in L8's `extension.yaml`.
- The `import` route and `import.ts`, which take the target URL, `EMDASH_TOKEN` and `EMDASH_HEADERS`, map principals on analyze only, confirm on that digest, and write the receipt. `emdash-launch` calls the exported `runSiteImport` in-process against the deployed site, with the Access header value held in memory (A).
- `import-receipt.json` and `conversion-receipt.json` in `/.spec/workspaces/<ws>/deliverables/development/emdash/<project>/`. L8 and L9 read the receipt there.
- `src/emdash/entry-ids.json`. The kit routes and L8 first-boot check 1 read it.
- The seed collection slug list, read from `seed/seed.json`, for L8's manifest check.
- `crawl-compare.ts` and `run-gates.ts` accept `--base-url <url>` and an optional `--resolve <host:443:ip>` pin, for check 2 on workers.dev and on the domain.
- The field fixtures (true and false, omitted date, Unicode, multi-line paragraphs, a table, a nested list, links) in the test fixture, for check 5.
- The setup seed `seed/seed.json` holds no content, redirects or menus, and matches setup with `includeContent: false`.
- The `dev-build-emdash` skill folder and the local EmDash fixture, which L8's `client-acceptance` test and L9's tests start through `startLocalEmDash`.

Accepted promises to `emdash-content-fixes` (L9):
- `scripts/spine.ts`, where L9 adds stage 3 (A,B).
- `page-entry-map.json` (same folder as the receipts), in the shape above.
- The `targeted/apply-change` route, which L9 extends with the post-import REST path in place of the `IMPORTED_USE_UPDATE_MODE` halt.

Accepted promises to `emdash-offer-join` (L10) (A,B):
- `mapSectionsToSchema` from `lib/block-mapping.ts`, with the signature above.
- `capturePage` and `comparePages` from `lib/compare.ts`, with the signatures above.
- `entry-ids.json` `offers` keyed by `toSchemaSlug(offer_slug)`.

Offered to `emdash-upgrade-route` (L13): the skill folder, where it adds `upgrade` to `routes`.

File overlap outside this issue: this leaf owns the one-line `loadAnalyticsHeaders` export in L4's `deploy-core.ts` and changes nothing else in that file (A,C).

### Exclusions
- No deploy, `wrangler.jsonc`, bindings, secrets or Builds (`emdash-deploy-profile`).
- No Access gate, setup claim, live import run, first-boot checks, acceptance or go-live (`emdash-access-gate`, `emdash-launch`).
- No REST update mode for content fixes (`emdash-content-fixes`).
- No product or category data in EmDash (scope 1a).
- No change to static builds: gates without `--dist-dir` behave as today.
- No model stage.

### Dependencies
- `emdash-kit` (blocked-by): the patterns, `block-map.json`, `checkSeed`, label catalogs and `EMDASH_BASELINE`.
- `emdash-deploy-profile` (L4, blocked-by): `resolveEmdashAccount(registry, config)` and the registry field `emdash.footer_label_env` that L4 adds. (A,B,C)
- The EmDash 1.0.1 CLI and dev server as used by the probe fixture.
- redirect-continuity's approved map (`approved-redirect-map-v1`) when present.

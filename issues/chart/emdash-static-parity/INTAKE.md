# Intake: emdash-static-parity

## Scope

A converted EmDash site serves what the approved static build served: slash policy, titles, robots, 404 page, one stylesheet, Tailwind CSS, image bytes, scripts once, seeded collections that fit EmDash limits and the site language, and a compare that reads the production build.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#883
- GitHub: Tamdoma/tamdoma-framework#884
- GitHub: Tamdoma/tamdoma-framework#885
- GitHub: Tamdoma/tamdoma-framework#886
- GitHub: Tamdoma/tamdoma-framework#887
- GitHub: Tamdoma/tamdoma-framework#888
- GitHub: Tamdoma/tamdoma-framework#890
- GitHub: Tamdoma/tamdoma-framework#893
- GitHub: Tamdoma/tamdoma-framework#894
- GitHub: Tamdoma/tamdoma-framework#897
- GitHub: Tamdoma/tamdoma-framework#898
- GitHub: Tamdoma/tamdoma-framework#900
- GitHub: Tamdoma/tamdoma-framework#905
- GitHub: Tamdoma/tamdoma-framework#910
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#883

# EmDash convert drops the static build's trailing-slash policy, the stored-title rule and robots noindex, and sitemap-shape then expects noindex entries

Source: Tamdoma/tamdoma-framework#883
URL: https://github.com/Tamdoma/tamdoma-framework/issues/883

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

On a static site built with trailing slashes (`/about/`), dev-build-emdash convert produced an EmDash site that differs from the approved static build in three ways:
- The kit astro config fixes `trailingSlash: 'never'`, so routes, menus and the 404 page lost the slash policy. The converted pages served slashless canonical URLs and menu links.
- The kit routes append the site title to every stored title. The static build rendered `meta.title` alone, so every page title changed.
- Static pages with `<meta name="robots" content="noindex, follow">` were seeded without `seo.noIndex`. On EmDash they were indexable and listed in the sitemap.

After these were carried over locally, the dev-build-emdash sitemap-shape gate (`verify-sitemap.js` with the EmDash runtime) failed. It expects every page-entry-map entry per collection, including noindex entries and deactivated pages that the static sitemap also leaves out.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:91` (`trailingSlash: 'never'`)
- The kit routes `pattern-emdash-{entry,home,rest,offer,offer-variant}-route.astro` and `pattern-emdash-404.astro:31-33` (menus with `trailingSlash: "never"`)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`, `build-seed.ts`
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
- Release c0a508e25.

## Reproduction

1. Convert a static site whose build record keeps trailing slashes, whose titles equal `meta.title`, and which has at least one noindex page.
2. Crawl-compare, or fetch any page: canonical, menu hrefs and `<title>` differ, and the noindex page is indexable and in the sitemap.

Seen on one consumer site (Linux).

## Expected behavior

The converted site keeps the static build's slash policy, title form and robots value. The sitemap gate expects only indexable, active entries.

## Urgency

Every converted page changes its URL form and title, which affects SEO on go-live. The local workaround is a framework edit that carries the three values in `src/emdash/seo-profile.json`.

## Suspected cause

Suspected: the kit and write-profile use fixed values (slash "never", title plus site name) instead of reading the approved build (`.build-origin.json`, static HTML), and build-seed does not map `meta.robots` to `seo.noIndex`. The sitemap gate was written for the fixed behaviour.
- Agent's view.
- Files read: the files above at release c0a508e25 (installed copies at 9a2b5324, same lines).
- Not inspected: sites without trailing slashes, where the defaults may already match.
- Related reports: none found (879 issues searched for "trailing slash", "noindex", "sitemap-shape", all states).

## Source: Tamdoma/tamdoma-framework#884

# Always-slash sites send EmDash's slashless API paths to the 404 page

Source: Tamdoma/tamdoma-framework#884
URL: https://github.com/Tamdoma/tamdoma-framework/issues/884

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

With Astro `trailingSlash: "always"`, which keeps a static site's `/page/` URLs, EmDash's own API calls at slashless paths (`/_emdash/api/...`) were answered by the 404 page. The admin and the API did not work. Workers static assets answer slashless page paths with a 307 to the slash URL, which the EmDash worker did not do.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs`, `pattern-emdash-worker.ts`, `worker-redirects.ts`
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`
- Release c0a508e25.

## Reproduction

1. Set `trailingSlash: "always"` in a converted EmDash site.
2. Request a slashless `/_emdash/api/...` path: you get the 404 page.

Seen locally on one consumer site.

## Expected behavior

Slash-keeping sites keep `/page/` URLs, EmDash API paths work, and slashless page paths redirect as on the static site.

## Urgency

It blocks keeping the static URL form (see the related report on trailing slashes). The local workaround: always-slash sites run on Astro "ignore", and the worker 307s slashless page paths (relative Location, query kept) after the redirect table and EmDash's redirects.

## Suspected cause

Suspected: Astro's "always" applies to every route, including EmDash's slashless API routes. The kit has no worker-level slash redirect.
- Agent's view.
- Files read: the kit files above. The release worker now runs the cron sweep as an RPC method and has no slash handling.
- Not inspected: whether EmDash core can serve its API under "always".
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#885

# Bucket collection names over EmDash's 63-character slug limit fail applySeed

Source: Tamdoma/tamdoma-framework#885
URL: https://github.com/Tamdoma/tamdoma-framework/issues/885

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

dev-build-emdash names a parent bucket collection `templateType_<parent segments joined by _>`. For a family with deep parent paths, the name exceeded the 63-character collection slug that EmDash accepts, and `applySeed` failed.

## Location

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts:788`
- Release c0a508e25.

## Reproduction

Convert a site with a template family whose parent URL path is long, for example `condition_location` under a long multi-segment parent. The seed apply refuses the collection slug.

Seen on one consumer site.

## Expected behavior

Every bucket collection name fits EmDash's limit, and convert-fit reports any name that cannot fit before seeding.

## Urgency

Convert cannot finish for such sites. The local workaround: names over the limit become `templateType_<last parent segment>`, with a short hash on a clash, and convert-fit reports `COLLECTION_SLUG_TOO_LONG`.

## Suspected cause

Suspected: the name joins all parent segments with no length bound, and convert-fit has no slug-length check.
- Agent's view.
- Files read: `route-families.ts` at release c0a508e25.
- Not inspected: EmDash core's exact validation message.
- Related reports: none found (#620, #402, #221 matched "63" or "slug" and are unrelated).

## Source: Tamdoma/tamdoma-framework#886

# The SEO plan is keyed by the family collection, so bucket pages lose their meta description and noIndex

Source: Tamdoma/tamdoma-framework#886
URL: https://github.com/Tamdoma/tamdoma-framework/issues/886

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

build-seed keys `.emdash/seo-plan.json` by the family plan's collection (for example `pages`, `condition_location`). The entries are stored in bucket collections (for example `pages_about`). fill-local found no SEO row for any bucket entry, and entries with the same slug overwrote each other's row. Bucket pages lost their meta description and noIndex.

## Location

- `.claude/skills/dev-build-emdash/scripts/build-seed.ts:711` (seo-plan write) and `buildPageEntry`
- Release c0a508e25.

## Reproduction

Convert a site with bucketed families and look at the meta description of a bucket page after fill-local: it is empty.

Seen on one consumer site.

## Expected behavior

Each entry's SEO row is keyed by the collection it is stored in.

## Urgency

The meta descriptions of all bucket pages are lost on go-live. The local fix passes the storage collection to `buildPageEntry`.

## Suspected cause

Suspected: the key uses the family collection, which buckets later replace.
- Agent's view.
- Files read: `build-seed.ts`, `lib/offer-content.ts`.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#887

# Layout capture copies Astro's island runtime and hoisted component scripts, so EmDash pages ship them twice

Source: Tamdoma/tamdoma-framework#887
URL: https://github.com/Tamdoma/tamdoma-framework/issues/887

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

write-profile copies every script that is common to all static pages into the converted layout. Two kinds of script were copied that Astro emits again on every EmDash page, so each page carried them twice:
- Astro's island runtime (client directive loaders, `astro-island`).
- Inline module scripts that Astro bundles from project components.

Separately, crawl-compare compared script bodies byte for byte. The production EmDash build prefixes each script with the `@astrojs/cloudflare` rolldown banner, so equal scripts failed.

## Location

- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` (layout capture)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts`
- Release c0a508e25.

## Reproduction

Convert a site that has an island component and a component with a hoisted script. View the source of any page: the runtime and the script appear twice.

Seen on one consumer site.

## Expected behavior

The captured layout keeps only scripts that Astro does not emit itself.

## Urgency

Duplicate JS on every page. Double-run scripts can break behaviour. The local fix skips both kinds in the capture and strips only that exact banner in compare.

## Suspected cause

Suspected: the capture has no rule for Astro-generated scripts.
- Agent's view.
- Files read: the files above.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#888

# crawl-compare crawls astro dev, whose component scripts never match the static build

Source: Tamdoma/tamdoma-framework#888
URL: https://github.com/Tamdoma/tamdoma-framework/issues/888

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Without `--base-url`, crawl-compare starts the project with `startLocalEmDash` (astro dev). astro dev serves component scripts as dev modules, while the static build inlines them, so every page with a page-specific component script showed a script mismatch.

Once the crawl ran against a production build locally, two follow-ons appeared:
- Routes that are a `public/_redirects` source are redirected by the assets layer before any page renders. The approved side still serves the old file, so they cannot be compared.
- The page-map gate then wants a page-map entry for the kit 404 page and a crawl file for each redirected route.

## Location

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts:246`
- `.claude/skills/dev-build-astro/scripts/verify-page-map.js`
- `.claude/skills/dev-build-emdash/verification-gates.json`
- Release c0a508e25.

## Reproduction

Run crawl-compare on a converted site where some page has its own component `<script>`: `COMPARE_MISMATCH` on scripts for that route.

Seen on one consumer site.

## Expected behavior

The compare sees what production serves.

## Urgency

The compare cannot pass on such sites without hand-waiving. The local fix builds with `astro build` and serves `dist/server/wrangler.json` with `wrangler dev --local` over the filled local bindings. It lists `_redirects` sources under "redirected", and page-map with `--runtime emdash` accepts the kit 404 page and redirected routes.

## Suspected cause

Suspected: the dev server's script output differs from production by design. The compare and the gates were tuned to it.
- Agent's view.
- Files read: the files above.
- Not inspected: sites without component scripts.
- Related reports: none found (#675 touches `_redirects` emission, which is different).

## Source: Tamdoma/tamdoma-framework#890

# Bucket collections repeat the family's admin label

Source: Tamdoma/tamdoma-framework#890
URL: https://github.com/Tamdoma/tamdoma-framework/issues/890

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Every bucket collection of a family carries the family's label, so the EmDash admin lists several collections with the same name (for example several "Pages"). Editors cannot tell them apart.

## Location

- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`, `lib/route-families.ts`
- Release c0a508e25.

## Reproduction

Convert a site with bucketed families and open the admin's collection list.

Seen on one consumer site.

## Expected behavior

Each collection label is unique, and build-seed refuses repeated labels.

## Urgency

It confuses client editors. The local fix qualifies labels by the parent's last segment ("Pages: About") and adds `COLLECTION_LABEL_DUPLICATE`.

## Suspected cause

Suspected: bucket labels are copied from the family with no qualifier.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#893

# The EmDash build links two render-blocking stylesheets on every content page

Source: Tamdoma/tamdoma-framework#893
URL: https://github.com/Tamdoma/tamdoma-framework/issues/893

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Every converted content page linked two stylesheets: the layout plus `app.css` (shared with `404.astro`), and the block CSS behind Sections and the block registry. The static build linked one. On one site that was 43,524 B + 7,292 B.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (no CSS chunking)
- Release c0a508e25.

## Reproduction

Convert a site and look at the `<link rel="stylesheet">` tags of a content page vs the 404 page.

Seen on one consumer site.

## Expected behavior

One site stylesheet per public page, as on the static build.

## Urgency

An extra render-blocking request on every page. The local fix puts every stylesheet reachable from `src/` into one "site" chunk (Vite `manualChunks`). Admin CSS stays separate.

## Suspected cause

Suspected: Vite splits CSS by entry graph. The 404 page has no Sections, so the shared CSS splits in two.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#894

# Kit page routes answer unknown URLs with a 9-byte plain-text 404 instead of the 404 page

Source: Tamdoma/tamdoma-framework#894
URL: https://github.com/Tamdoma/tamdoma-framework/issues/894

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

An unknown public URL on a converted EmDash site returned `404` with the body `Not Found` (9 bytes, plain text) instead of the designed 404 page. The kit rest, entry, offer and offer-variant routes return `new Response("Not Found", { status: 404 })`. Astro renders `404.astro` only for a null-body page 404, and a null body did not reroute here either.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-entry-route.astro:59`, and the same line in the rest, offer and offer-variant routes
- Release c0a508e25.

## Reproduction

Open `/no-such-page/` on a converted site.

Seen on one consumer site.

## Expected behavior

Status 404 with the site's 404 page (noindex).

## Urgency

Visitors see a bare text page. The local fix returns `Astro.rewrite("/404")`, and the kit e2e checks the 404 HTML.

## Suspected cause

Suspected: an explicit Response bypasses Astro's 404 page.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#897

# build-seed writes Croatian page kind options on every site

Source: Tamdoma/tamdoma-framework#897
URL: https://github.com/Tamdoma/tamdoma-framework/issues/897

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

build-seed always writes the page `kind` select options `standardna` and `odredišna`. They are stored values, and the admin shows them capitalised as labels. An English site's editors saw "Standardna" and "Odredišna".

## Location

- `.claude/skills/dev-build-emdash/scripts/build-seed.ts:323` and `:405`
- Release c0a508e25.

## Reproduction

Convert an English site and open the Kind field of a page.

Seen on one consumer site.

## Expected behavior

The options follow the site language, like the label catalog.

## Urgency

Client-visible wrong-language labels. Sites already filled keep the stored values, which need a content migration. The local fix uses `detectLang`: hr keeps its words, others get `standard` and `landing`.

## Suspected cause

Suspected: hard-coded values in one language.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#898

# Routed collections are seeded with supports `["seo"]` only: no drafts, no history, every save goes live

Source: Tamdoma/tamdoma-framework#898
URL: https://github.com/Tamdoma/tamdoma-framework/issues/898

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

mapSectionsToSchema gives every routed collection `supports: ["seo"]`. Converted EmDash sites therefore have no drafts, no revisions and no scheduled changes. Every save by a client editor is live at once, with no undo.

## Location

- `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts:253`
- Release c0a508e25.

## Reproduction

Edit a page in the admin of a converted site: there is no draft state and no history panel.

## Expected behavior

Not provided.

## Urgency

Client edits go live unreviewed. The local change gives `["seo","revisions","drafts"]` (the site collection keeps `[]`). Seeds apply only on a fresh site, so filled sites need a separate rollout, and EmDash core then promotes old import revisions on publish (a core issue, not this repo).

## Suspected cause

Suspected: the support list was chosen for import, before editing workflows were considered.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#900

# `staticDistDir` prefers `dist` over `dist-static`, which after conversion is the EmDash build

Source: Tamdoma/tamdoma-framework#900
URL: https://github.com/Tamdoma/tamdoma-framework/issues/900

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

`staticDistDir` returns the first of `dist`, `dist-static`. After conversion `dist` holds the EmDash worker build (`client/`, `server/`, no `.build-origin.json`). The launch preflight fit check then refuses with `STATIC_BUILD_EVIDENCE`, and a standalone build-seed reads the wrong build (wrong slash policy).

## Location

- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts:79-80`
- Release c0a508e25.

## Reproduction

Convert, build the EmDash site (`dist/` appears), then run preflight or build-seed.

Seen on one consumer site.

## Expected behavior

After conversion the static build is read from `dist-static`.

## Urgency

Workaround: remove the ignored `dist/` before these steps.

## Suspected cause

Suspected: the lookup order serves the first run only.
- Agent's view.
- Related reports: none found.

## Source: Tamdoma/tamdoma-framework#905

# Kit `/_image` URLs carry no quality, so EmDash images are about 1.7x the static bytes

Source: Tamdoma/tamdoma-framework#905
URL: https://github.com/Tamdoma/tamdoma-framework/issues/905

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

On a converted site, hero images from `/_image` at the static widths (640 and 1024) were about 1.7 times the bytes of the static quality-75 copies (for example 50,124 B vs 29,996 B at 640). The kit builds `/_image?href=…&w=1920&f=webp` with no `q`, and EmDash's image endpoint defaults to quality 85. With `q=75` the bytes came within 3-10% of the static copies.

The kit middleware also sets `public, max-age=3600` on media, where the static build served `max-age=604800`.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts:185`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:21`
- Release c0a508e25.

## Reproduction

Compare a hero `/_image` response with the static `.w640.webp` of the same image.

Seen on one consumer site.

## Expected behavior

Not provided.

## Urgency

Page weight above the static site. Not a failure.

## Suspected cause

Suspected: the kit relies on the endpoint's default quality.
- Agent's view.
- Not inspected: whether replacing an image in the admin always gives a new media id, which a longer max-age would need.
- Related reports: Tamdoma/tamdoma-framework#264 (closed) introduced `/_image` delivery for CMS uploads.

## Source: Tamdoma/tamdoma-framework#910

# The kit EmDash astro config has no Tailwind Vite plugin, so Tailwind sites render unstyled while HTML-equal checks pass

Source: Tamdoma/tamdoma-framework#910
URL: https://github.com/Tamdoma/tamdoma-framework/issues/910

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

A converted site styled by `@tailwindcss/vite` rendered unstyled on EmDash: the site stylesheet lacked the Tailwind utilities. crawl-compare and the gates passed, because they compare HTML, not CSS. It was found only by looking at the live pages.

The static kit template uses `@tailwindcss/vite`. The EmDash kit config has no such plugin.

## Location

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (no `vite.plugins` Tailwind entry)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` (uses it)
- Release c0a508e25.

## Reproduction

Convert a Tailwind v4 (Vite plugin) site and open any page.

Seen live on one consumer site, 2026-11-24.

## Expected behavior

The converted site has the static site's CSS, and some check notices when it does not.

## Urgency

An unstyled public site. The local fix is in the project's `astro.config.mjs` (next write-profile may overwrite it).

## Suspected cause

Suspected: the EmDash config pattern was written without the Vite plugin, and no gate compares the served CSS.
- Agent's view.
- Related reports: none found.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md (Taken 2b). 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).

Found while charting local-landing-services (2026-11-28, map-B P3): `generate-emdash-block-map.ts` treats the `child-listing` shape role as text-only and drops hrefs, so the new local services-directory section (#936) would lose every link on a converted EmDash site. Agent reading, not yet checked on main.

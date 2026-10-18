# Intake: emdash-speed

## Scope
A launched EmDash site serves most visits from the edge cache and serves CMS images resized through the Images binding, and every admin edit still reaches the live site.

Grouping approved by operator 2026-10-15 ("1a | 2a |", new-seed round).

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Scope unchanged. #274 went to emdash-launch (B, agreed by A in rebuttal R11).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#263
- GitHub: Tamdoma/tamdoma-framework#264
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#263
# EmDash sites cache pages at the edge for only 5 minutes (maxAge 300), so low-traffic sites render most visits from D1 and feel slow

Source: Tamdoma/tamdoma-framework#263
URL: https://github.com/Tamdoma/tamdoma-framework/issues/263

Unverified intake.

## Observation
EmDash sites set up by the framework write `maxAge: 300, swr: 86400` for every route rule in `astro.config.mjs`. The value is hardcoded in `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (lines ~523-545, pages, family collections and `/sitemap.xml`) and `.claude/skills/dev-build-emdash/scripts/lib/offer-routes.ts` (line ~71, offers).

Each Cloudflare location keeps its own copy, so on a low-traffic site most visits find no fresh copy. Uncached pages are rendered per request from D1. On the live site cliniquelaroya.com (D1 in ENAM, operator in Romania served from the OTP colo), measured times were:
- cached page: about 0.1 s
- uncached: `/financing/` 2.06 s, `/` 2.6 s, `/about/` 1.1 s
- `server-timing` on one render: 9 D1 queries, `db.total` about 991 ms

The client noticed the site felt much slower than the static version it replaced, which always served in about 0.1 s.

EmDash already purges the edge cache by tag on every admin save (collection, entry id, and chrome tags for settings, menus, taxonomies and widget areas, see `emdash/dist/chrome-tags-*.mjs`). The short maxAge therefore adds misses but is not what makes edits go live.

## Location
Consumer project Clinique La Roya, website workspace, EmDash worker `clinique-la-roya-website` on cliniquelaroya.com. Framework files: `dev-build-emdash/scripts/write-profile.ts`, `dev-build-emdash/scripts/lib/offer-routes.ts`, and the comment examples in the kit `astro.config.mjs` pattern.

## Reproduction
1. Open any page on a low-traffic EmDash site from a location that has not served it in the last 5 minutes.
2. Check `cf-cache-status` and response time, for example `curl -s -o /dev/null -w "%{time_total}\n" https://cliniquelaroya.com/financing/`.

Seen on every page whose cached copy was older than 5 minutes.

## Expected behavior
Public pages on a converted site stay cached at the edge until an admin save purges them, so visitors get static-like load times.

## Urgency
Medium. Every EmDash site with modest traffic is affected and the client sees it as a regression from the static site. Workaround: raise `maxAge` by hand in the site's `astro.config.mjs` (done on cliniquelaroya.com: 86400, commit 9f5c32a87 in MDConsultingNY/clinique-la-roya). Related but separate: #239 (D1 created in the operator's region instead of the audience's).

## Source: Tamdoma/tamdoma-framework#264
# EmDash kit serves CMS uploads as original files: no resize, compression or WebP for client-uploaded images

Source: Tamdoma/tamdoma-framework#264
URL: https://github.com/Tamdoma/tamdoma-framework/issues/264

Unverified intake.

## Observation
Images uploaded in the EmDash admin are stored in R2 unchanged and rendered unchanged. The kit adapter `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`withAlt`, around line 216) sets every CMS image `src` to `/_emdash/api/media/file/<storageKey>`, which streams the original bytes. Section components render it with a plain `<img src={image.src}>`. A 6 MB phone PNG uploaded by a client is served to every visitor at 6 MB, with no resize, compression or WebP/AVIF conversion.

The site already has what is needed: the `IMAGES` binding in wrangler.jsonc and EmDash's `/_image` endpoint (`@emdash-cms/cloudflare/dist/image-endpoint.mjs`). Tested live: `/_image?href=<media url>&w=800&f=webp` returns WebP at 800px. `w=4000` on a 1914px source returns 1914px (no upscaling). The kit never uses it.

Imported photos from the static build look fine only because they were already optimized before import, so the gap shows up only after clients start uploading.

## Location
Consumer project Clinique La Roya, website workspace, EmDash extension. Kit file `.claude/skills/dev-build-astro/kit/emdash/adapters.ts`, copied verbatim to `website/src/emdash/adapters.ts`. Affects every section component that renders a CMS image.

Local fix applied in the consumer: `withAlt` now builds `/_image?href=<encoded /_emdash/api/media/file/key>&w=1920&f=webp`. Per-component responsive `srcset` was not added.

## Reproduction
1. Upload a large PNG or JPG in the EmDash admin and set it on any section image field.
2. Publish and view the page.
3. The `<img>` src is `/_emdash/api/media/file/<key>` and the response is the original file at its full size and format.

Frequency: every upload.

## Expected behavior
CMS images on the public site are served resized and in a modern format (for example through `/_image`, ideally with a responsive srcset), so client uploads can't make pages heavy.

## Urgency
Page weight and Core Web Vitals degrade as soon as clients upload phone photos, which affects SEO on live client sites. Workaround: route the adapter `src` through `/_image` as described above.

## Source: operator 2026-10-15 new seeds
Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well.

Grouping answer: "1a | 2a |" (#260 into blueprint-walk, #261 and #262 into walk-resume, #265 into check-accuracy, new charts emdash-speed for #263 and #264, video-range for #266 and redirect-inventory for #267; #268 checked with one fresh test run before closing).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md).
- #263 (A,B,C): see [cache lifetime](forks/cache-lifetime.md).
- #264 (A,B,C): the adapter emits the raw file route `/_emdash/api/media/file/<key>` (`dev-build-astro/kit/emdash/adapters.ts:180-197`), and plain string image values pass through unchanged (`:197`, B). This breaks the locked emdash-cms media decision (`emdash-cms/forks/media.md:19`, taken `:25`): EmDash Image with the IMAGES binding, dimensions, sizes, hero priority and lazy loading, a one-hour image cache, and a comparison proving original digests, alt, rendered dimensions, crop and a per-image size budget. No new decision is needed (A,B,C). The image component is the locked contract, and a URL rewrite is acceptable only as an implementation detail that keeps it (B rebuttal R2).
- #264 cause (C, A checked): crawl-compare requires byte-identical served images (`dev-build-emdash/scripts/lib/compare.ts:281-283`), so resized output fails it. Fix: prove imported-original identity separately from transformed delivery, keep the dimension, crop and size-budget checks (`:287-300`), and verify each slot points to its imported image (B rebuttal R1).
- Proof before handoff: one real `/_image` call with the IMAGES binding on workers.dev and on a custom domain (A). Live 2026-09-30 workers.dev proof exists (`emdash-cms/forks/media.md:38-39`).
- File overlap with emdash-convert-fit (`write-profile.ts`, `adapters.ts`) orders nothing (C noted, door rule).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #264 (A,B): the image check treats byte-equal images as success where resizing is intended, a wrong sensor.

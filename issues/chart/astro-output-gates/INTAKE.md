# Intake: astro-output-gates

## Scope

dev-build-astro's built output is gated for raw local raster <img> and for social preview images, and the default card the kit names is produced (#569, #570).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#569
- GitHub: Tamdoma/tamdoma-framework#570
- Operator: door pane t3k 2026-11-08T12:22Z (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#569

# dev-build-astro names verify-astro-architecture.js as the enforcer of "no raw <img>", but the script has no image check, so components rendering raw <img> on public/ PNG/JPG pass every gate

Source: Tamdoma/tamdoma-framework#569
URL: https://github.com/Tamdoma/tamdoma-framework/issues/569

Origin repo: MDConsultingNY/face-med-store

Unverified intake.

## Observation

`.claude/skills/dev-build-astro/SKILL.md` "Prohibited Operations" (line 482, release ef1d6085a) lists "Raw `<img>` where the image component contract applies" with enforcement owner `scripts/verify-astro-architecture.js` and `libraries/prohibitions.md`. The script (1,183 lines) contains no image or `<img>` check: its header lists checks 1-27 (centralized bundles, page tags, JSON imports, md() nesting, truncation, prose classes, plugins, CSS layers, fonts, motion, URL synthesis, head slot, sitemap/site-url pairs) and `grep -ci "img\|image"` on the file returns 0.

On facemedstore.com (Astro storefront built with dev-build-astro in July-August 2026, before #375 brand-raster-webp and #481 lighthouse-floor-delivery landed), every card and promo-banner component rendered raw `<img src=...>` on `public/images/**` PNG/JPG files: 83 rendered local rasters, and a 706 KB promo banner PNG was the home page LCP element (mobile lab LCP 10-16 s). Nothing in the build flagged it.

## Location

Framework skill `dev-build-astro`: `SKILL.md` Prohibited Operations table, `scripts/verify-astro-architecture.js` (run from `subroutines/phases/pre-page-gate.md` lines 80/83 and `verification-gates.json` line 38), `libraries/prohibitions.md` Prohibition 0A, `kit/pattern-optimized-image-template.astro`.

## Reproduction

1. In a dev-build-astro project, add a component rendering `<img src="/images/mockups/x.png" alt="">` with `x.png` a large PNG under `public/images/mockups/`.
2. Run `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js <project-path>`.
3. No finding for the raw `<img>`.

Frequency: every run (the script has no such check). Not re-run on a fresh fixture for this report; based on reading the script.

## Expected behavior

The owner the prohibition table names enforces the prohibition: `verify-astro-architecture.js` reports raw `<img>` on local rasters where the image component contract applies, or the table names the gate that actually does.

## Urgency

Medium. Unoptimized local rasters reach production unflagged, and the table tells readers they are covered. Workaround used on the origin site (2026-11-06, MDConsultingNY/face-med-store PR #19): a project build step that encodes every local PNG/JPG to WebP under an SSIM floor, rewrites built HTML to the WebP, and fails the build on any image file over 200 KB.

## Suspected cause

Supported hypothesis (agent): the prohibition row names an enforcement owner that never implemented the check. The image-weight work that did land (#375 brand-raster-webp in `site-media-map`, #481 lighthouse floor) covers media that flows through the site-media pipeline and the Lighthouse floor at build time, not raw `<img>` on files dropped into `public/` by components or later edits, so the declared static check is the only gate that would catch them and it does not exist.
Whose view: agent, from the reporter's (operator's) observation on the origin site.
Files read: `.claude/skills/dev-build-astro/SKILL.md` (line 482), `scripts/verify-astro-architecture.js` (header and check list), `libraries/prohibitions.md` (Prohibition 0A), `subroutines/phases/pre-page-gate.md` (lines 80/83), `verification-gates.json` (line 38), `kit/pattern-optimized-image-template.astro` (header), `subroutines/phases/site-media-map.md` (line 111). These are the installed copies in the consumer repo at release ef1d6085a, not the framework source checkout.
Not inspected: whether another verifier outside dev-build-astro scans for raw `<img>`; `scripts/verify-first-paint.js` mentions `<img>` but checks first-paint visibility, not the image contract. A fixture run of the script was not done.
Related reports: Tamdoma/tamdoma-framework#375 (closed, delivered by brand-raster-webp: dist image weight for a CSS background PNG, different surface), Tamdoma/tamdoma-framework#481 (closed, photo intake widths and Lighthouse floor). Searched Tamdoma/tamdoma-framework, all states: "verify-astro-architecture img" (limit 10), "raw <img>", "webp", "image optimization", "enforcement owner" (limit 5-8 each), and @me reports since 2026-11-04 (limit 30); none covers this.

## Source: Tamdoma/tamdoma-framework#570

# dev-build-astro has no producer for the default og-image.jpg and no dist gate on og:image/twitter:image, so a storefront shipped 50 pages with no social preview image and 327 with relative .webp/.svg paths

Source: Tamdoma/tamdoma-framework#570
URL: https://github.com/Tamdoma/tamdoma-framework/issues/570

Origin repo: MDConsultingNY/face-med-store

Unverified intake (upgrade request).

## Observation

On facemedstore.com (Astro storefront built with dev-build-astro), a live sweep of all 377 sitemap URLs on 2026-11-06 found: 50 pages with no `og:image` / `twitter:image` at all (home, shop, category hubs, About, wholesale, policy pages, blog index) and 327 pages whose `og:image` was a site-relative path, 271 of them to `.webp` or `.svg` files (e.g. `content="/images/products/.../microcannulas-product-img-1.webp"`). No page had an absolute PNG/JPG preview except one hand-built research page. Shared links showed no picture or one that Facebook/LinkedIn reject. No build or verify step flagged it.

## Location

Framework skill `dev-build-astro`:
- `kit/pattern-layout-template.astro` (lines 26-48, 84-96): defaults `ogImage = '/og-image.jpg'` and makes it absolute with `new URL(ogImage, Astro.site)`.
- `libraries/seo-structured-data.md` ("OpenGraph Images": 1200x630, 1.91:1, JPG or PNG, < 300 KB recommended).
- `kit/emdash/pattern-emdash-layout.astro` (lines 81, 90): emits `og:image` only when `seo.ogImage` is set.
- Verifiers under `scripts/` (e.g. `verify-metadata-boundary.js`, `verify-h1-meta-content.js`): no `og:` / `twitter:` check found.

## Reproduction

1. Build a site whose layout passes a page image that is relative, WebP or SVG, or passes none, to the head meta.
2. Run the dev-build-astro verifiers and post-build gate.
3. Nothing reports missing, relative, non-raster or missing-file social images. Separately, no phase or script produces the `/og-image.jpg` the kit layout defaults to (searched `.claude/skills` for `og-image.jpg`: only the kit layout references it).

Frequency: every build; the gap is structural. Not re-run on a fixture for this report.

## Expected behavior

Not provided by the reporter beyond "framework support". The library already states the format rules (JPG/PNG, 1200x630); nothing produces the default card the kit names or checks built pages against those rules.

## Urgency

Medium. Every page of a client site can ship without a working social preview and no gate notices. Workaround used on the origin site (MDConsultingNY/face-med-store PR #20, 2026-11-06): the shared layout always emits absolute `og:image` and `twitter:image`, accepts only PNG/JPG, and falls back to a 1200x630 JPG site card; a branded card replaces the first photo crop in a follow-up PR.

## Suspected cause

Supported hypothesis (agent): the kit carries the right pattern (absolute URL, default card path) and the library carries the rules, but (1) no phase produces the default `/og-image.jpg` the kit points at, so a site whose layout drifts from the kit, or whose pages pass their own images, has no card to fall back to, and (2) no dist-level verifier checks that every built page has an absolute, existing, PNG/JPG `og:image` matching `twitter:image` at a usable size. Contributing on the origin site: its layout emitted the tags only when an image was passed and used the page image path as-is, unlike the kit pattern; whether that layout came from an older kit or was edited during the build is not established. The EmDash layout has the same conditional emission.
Whose view: agent, from the operator's request to check framework support.
Files read: the files listed under Location, in the consumer repo's installed copy at release ef1d6085a (not the framework source checkout); `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` (emits `ogImage: null` for some routes).
Not inspected: framework git history of `pattern-layout-template.astro` (to date when the absolute-URL default landed versus the origin site's build in July-August 2026); a fixture build.
Related reports: Tamdoma/tamdoma-framework#375 (closed, dist image weight, different surface), #503 (closed, satellite head templates, different surface), #569 (open, raw `<img>` enforcement gap filed today, different check). Searched Tamdoma/tamdoma-framework, all states: "og:image", "og image", "open graph", "social preview", "twitter:image", "og-image.jpg" (limit 5-8 each), and @me reports since 2026-11-04 (limit 40); none covers this.

## Source: operator door pane t3k 2026-11-08T12:22Z

Check the new pulled issues. Use slot b (codex) consultant, consolidate all of them, find systemic problems together, and then chart it out. Full autopilot mode (signposts autopilot, too). w-framework herdr tab is the watcher so nudge it when you're done. Do all the charts.

## Agent findings

Shared opening map with A/B attribution: issues/chart/ended-child-launches/slots/map-merged.md (section astro-output-gates, and Systemic classes).

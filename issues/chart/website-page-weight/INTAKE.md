# Intake: website-page-weight

## Scope

framework, autopilot pass of 2026-10-29 over the 26 open reports, split at the opening map (A's pick 1a). This chart: #481 #482.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#481
- GitHub: Tamdoma/tamdoma-framework#482
- Operator: door pane wA:pMT, 2026-10-29T07:14Z

## Source: Tamdoma/tamdoma-framework#481

# Website photo intake emits one 1920 px WebP per photo with no smaller width, so a 427 KB hero reaches phones on national-brand-website and / scores 85 at the Lighthouse floor (LCP 4.3 s); no phase before page-assembly-finalize measures image weight

Source: Tamdoma/tamdoma-framework#481
URL: https://github.com/Tamdoma/tamdoma-framework/issues/481

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, workspace `website`, project `klobuk`, framework release 7427df8, Linux. The homepage hero is a generated photo `.spec/shared/business/media/photos/generated/forest-sun-hero.png` (1536x1024, 3.4 MB). Photo intake produced exactly one derivative, a 437,350-byte WebP (`forest-sun-hero-13a9fa31.webp`, VP8 lossy, quality 80, 1536 px). That one file is served to every viewport.

`SectionHeroImage.astro` renders it twice as plain `<img src width="1536" height="1024">`: a base layer with `fetchpriority="high"` and a clip-path "trunks" layer without it. No `srcset`, `sizes` or `<picture>` is emitted anywhere in the kit output, and no AVIF exists.

Measured on the final production build of `/`:
- Bytes in flight before the hero can paint: HTML 50 KB + CSS 68 KB + three preloaded fonts 83 KB + hero 427 KB = 640 KB. On the Lighthouse mobile preset (1.6 Mbps simulated) that is 3.1 s of transfer alone.
- Served through a brotli-compressing loopback server on a quiet machine, two runs: performance 85 and 85, LCP 4.28 s and 4.35 s, FCP 1.36 s, TBT 0, CLS 0. The `verify-lighthouse-floor.js` gate itself reported 52, 71 and 81 on the same build across rounds (see the separate report on that gate).
- The LCP element is the hero `<img>`. `mainthread-work-breakdown` is 0.6 s, `render-blocking-resources` saves 152 ms, `unused-css-rules` 0. The hero bytes are the dominant term.

Throwaway experiment, both `<img>` tags wrapped in `<picture>` with a `<source media="(max-width: 639px)">` phone variant, same server, same machine:
- 1280 px WebP q75 (262 KB): score 90, LCP 3.5 s.
- 1024 px WebP q80 (216 KB): score 91, LCP 3.2 s.
- 1024 px AVIF q55 (122 KB): score 95, LCP 2.8 s.
- A full-size 1536 px AVIF q60 (283 KB) was slower than the shipped WebP (LCP 6.5 s vs 4.9 s uncompressed), consistent with AVIF decode cost under the 4x CPU slowdown.
Rendered hero section at 412 px / 2.625 dpr compared pixel-for-pixel with the shipped build: 37.3 dB PSNR for the 1024 px WebP, 36.8 dB for the AVIF, max channel difference 50/255. The hero CSS (`.photo-box { width: max(100cqw, 150cqh) }`, `object-fit: fill`, a 45% scrim and two gradients) already upscales the 1536 px source on phones and crops two thirds of its width.

No phase before `development-page-assembly-finalize` (phase 36 of 48) measured image weight: media intake, mockups, the impeccable audits and composition maps all passed with this hero.

## Location

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`: `applyPhotoWebpEncode` (line 150) encodes `webp({ quality: 80 })` once; the photo pool pipeline (lines 273-280) does `resize({ width: 1920, withoutEnlargement: true })` and writes one `output_path` per source into the photo map.
- `dev-build-astro` kit output: `website/src/components/heroes-banners/SectionHeroImage.astro` plain `<img>` x2; `website/dist/site-media-map.json` carries one URL per photo.
- Blueprint `.claude/workspaces/website/blueprints/national-brand-website.md`: no image-weight or page-speed gate before `development-page-assembly-finalize` (`lighthouse-floor` is its first speed check).

## Reproduction

Run `national-brand-website` with a 1536x1024 (or larger) hero photo in the generated pool, a full-bleed photo hero section, and the Lighthouse floor at 85. Build, serve `website/dist` and run Lighthouse mobile on `/`. Seen once on this project, reproducible on every build of it.

## Expected behavior

Not provided by the reporter beyond: a phone-width viewport should not receive the desktop-size hero file, and a hero far over the Lighthouse floor should be flagged before the build phase, not at phase 36.

## Urgency

The site cannot clear the floor with margin; `/` sits exactly at 85 on a quiet compressed run and fails under the gate's own conditions. Workaround in use: generate a 1024 px q80 WebP once by hand and wrap both hero `<img>` tags in `<picture>` with a `(max-width: 639px)` source, outside the media pipeline, so the file is not tracked by the photo map or `site-media-map.json`.

## Suspected cause

The photo pool pipeline in `photo-intake-optimizer.ts` is a single-derivative design: one `resize({ width: 1920 })` + `webp({ quality: 80 })` per source, one `output_path` in the photo map, and the site media map and `<img>`-emitting components consume that single URL. Nothing downstream can pick a smaller candidate because none exists, and the blueprint has no weight budget until the Lighthouse gate at finalize, so a heavy hero is only discovered after all design and content phases closed. Contributing: the hero component renders the photo twice, so any per-component fix must cover both tags.
Whose view: both.
Files read: `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (installed framework copy in the consumer repo, release 7427df8; destination source not inspected), `website/src/components/heroes-banners/SectionHeroImage.astro`, `website/src/styles/variant.css` (hero rules, lines 102-111), `website/dist/index.html`, `website/dist/site-media-map.json`, `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`, `.claude/workspaces/website/blueprints/national-brand-website.md`.
Not inspected: the callers `mockup-bundle.ts`, `image-slot-assignment.ts` and `resolve-assets.md` beyond confirming they import the optimizer; whether any kit component already supports `srcset` would disprove the "nothing downstream can pick" part.
Related reports: Tamdoma/tamdoma-framework#375 (closed; raw PNG shipped, fixed by introducing this WebP converter, which is the single-derivative path reported here), #385 (closed; minimum resolution at intake, not maximum weight), #423 and #417 (closed; the same no-srcset hero pattern on `dev-render-satellite`, fixed there with 640w/1024w derivatives, a different surface from the website kit). Searched Tamdoma/tamdoma-framework, states all, "photo intake webp" limit 8 and author @me created:>=2026-10-26 limit 30.

## Source: Tamdoma/tamdoma-framework#482

# verify-lighthouse-floor serves dist uncompressed and ignores machine load, so the same build scored 52, 71 and 81 in the gate against 85 on a brotli loopback server on a quiet machine

Source: Tamdoma/tamdoma-framework#482
URL: https://github.com/Tamdoma/tamdoma-framework/issues/482

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-page-assembly-finalize`, framework release 7427df8, Linux. The `lighthouse-floor` gate (`verify-lighthouse-floor.js`, floor 85, mobile preset, simulated throttling) reported these scores for `/` on builds whose hero, fonts and CSS did not change between runs in a way that explains the spread:
- r4 log: 71 (two runs), FCP 2.9 s, LCP 7.1 s.
- r5 log: 52, LCP 4.9 s, with machine load average 12 to 20 from other work; TBT observed 450 to 2050 ms across runs.
- Same final build, same Lighthouse CLI and Chrome, `nice -n 10`, machine load 5.6 to 10, served by the gate's own uncompressed static server: 81, TBT 0, LCP 4.9 s.
- Same build served by a loopback server that sends `content-encoding: br` for html/css/js/svg/json/xml, two runs: 85 and 85, FCP 1.36 s, LCP 4.28 s and 4.35 s, TBT 0.

The gate's server `.claude/skills/_shared/libraries/static-http.mjs` sets `content-type` and handles ranges but never negotiates `accept-encoding`, so every text asset is counted at raw size. On this page that is `index.html` 50,327 bytes (8,690 brotli) and the single stylesheet 68,409 bytes (14,158 brotli): about 96 KB more on the critical path than the Cloudflare-served site, 0.5 s at the preset's 1.6 Mbps.

The gate has no guard or warning for machine load, and TBT (30% of the score) is the metric that load inflates.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (gate; spawns `lighthouse --only-categories=performance` against `static-http.mjs`).
- `.claude/skills/_shared/libraries/static-http.mjs` (loopback server, no content-encoding).
- Gate log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-28-klobuk-page-assembly-finalize-r5.md`.

## Reproduction

Run the gate on a build whose critical path is mostly text assets, on a machine with load above the core count. Compare with Lighthouse on the same dist behind a compressing server when idle. Seen on every finalize round of this project (r4, r5).

## Expected behavior

Not provided beyond: the gate should measure what the deployed site delivers (compressed text assets) and should not report a verdict distorted by unrelated machine load without saying so.

## Urgency

The gate blocked the phase (`LOG_RESULT_FAILED`) with a 52 that the deployed site will not show. Workaround in use: rerun on a quiet machine and compare against a brotli loopback server by hand; the gate result itself cannot be trusted for the pass/fail decision near the floor.

## Suspected cause

`static-http.mjs` serves raw bytes with no `content-encoding`, so Lighthouse's lantern simulation charges full transfer size for text assets that the production edge compresses; and the gate runs Lighthouse in-process with no load check, so TBT absorbs whatever else the machine is doing. Both conditions push the score down relative to the deployed site, and together they move a page that sits near the floor from pass to fail.
Whose view: both.
Files read: `verify-lighthouse-floor.js` (lines 1-45, 95-180), `static-http.mjs` (installed copy in consumer repo, release 7427df8; not the destination source), the r4 and r5 gate logs, Lighthouse JSON reports from the by-hand runs (`network-requests`, `largest-contentful-paint-element`, `mainthread-work-breakdown`).
Not inspected: whether Lighthouse's `--throttling-method` or a `precomputedLanternData` option is set anywhere by the gate; a Cloudflare-side header difference for fonts or images would narrow the compressed-vs-raw gap.
Related reports: Tamdoma/tamdoma-framework#377 (closed; introduced the page-speed check, a different defect), #371 (closed; satellite floor failure from a heavy hero, not the gate's measurement), #481 (open; the hero weight on this same site, which this gate's distortion compounds). Searched Tamdoma/tamdoma-framework, states all, "lighthouse floor gate" limit 6 and author @me created:>=2026-10-26 limit 30.

## Source: operator 2026-10-29T07:14Z

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

## Agent findings

Shared opening map (A, B, C, 2026-10-29, HEAD 4561e7959c): issues/chart/hook-budget/slots/map-merged.md, with map-A.md, map-B.md, map-C.md and the rebuttals map-rebuttal-B.md, map-rebuttal-C.md beside it.

Loop: measurement differs from delivery (uncompressed loopback server, loaded host) and the single 1920 px derivative is first measured at phase 36 of 48; the satellite lane already has 640/1024 derivatives (f2c4863b75), the website lane is a second pipeline without them. Kit OptimizedImage cannot take the /media strings this pipeline publishes (B).

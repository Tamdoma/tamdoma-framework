# page-weight, slot A notes (written before reading B or C)

## Q1 widths source
- Pick: the publisher derives 640 and 1024 WebP q80 candidates (below the photo's width) from the managed 1920 derivative it already verifies, writes them beside the main file under public/media, lists them in `files`, and the map entry carries the candidate list. Reason: no photo-map schema or RECIPE_VERSION change, so no pool revision change and no re-bind of reviewed `derivative_hash` assignments on in-flight projects; the publisher already encodes brand rasters with `applyPhotoWebpEncode`, so it is already a media producer and gains no new role. Cost: a second lossy encode (decode q80 WebP, downscale, re-encode); downscaling averages most artifacts, unmeasured here.
- Rejected: intake writes candidates into photo-map.json (one producer, but `runPhotoIntake` retires unlisted files, mockup-bundle and image-slot-assignment bind hashes per entry, and a recipe bump changes every pool revision); astro:assets (replaces the publisher's hashed /media contract, large); AVIF (second format, decode cost under 4x CPU slowdown per reporter's 1536 run); 1280 (Lighthouse mobile is 412 px at DPR 1.75 = 721 px, so 1024 is the candidate the gate measures; 1280 only helps tablets); sharing the width constant with the satellite lane (one line, couples a frozen-render lane).
- Evidence: better-than-training, photo-intake-optimizer.ts `runPhotoIntake` and `applyPhotoWebpEncode`, site-media-publisher.ts brand lane encode, site-dist.ts `SRCSET_WIDTHS`, read 2026-10-29.
- Pitfalls: candidate wider than source (filter `w < width`, as satellite does); width rounding (satellite passes proportional height); preload of the hero without `imagesrcset` downloads twice (checklist rule).
- Extra question: does the publisher's `check` mode verify candidate hashes too.

## Q2 emission and guard
- Pick: `SectionImage` gains `srcset` (ready attribute string) plus `width`/`height`; image-prop-wiring copies them from the map entry; component-build requires `srcset={image.srcset}` with a painted-width `sizes` on every `<img>` of a SectionImage (both hero layers). Guard: the existing floor gate prints Lighthouse's own `uses-responsive-images` items (URL and wasted bytes) beside `LIGHTHOUSE_FLOOR`, as it prints render-blocking items, so a below-floor page names the oversized image. No new check.
- Rejected: post-build rewrite (cannot know `sizes`, must also rewrite preloads); a third OptimizedImage form (multi-mode component); instructions alone without the gate diagnostic.
- Evidence: kit/contracts.md SectionImage, performance-checklist.md painted-width rule, verify-lighthouse-floor.js `evaluatePage`.
- Pitfall: model-written components omit srcset; the floor gate's diagnostic catches it at the only point weight matters.

## Q3 early check
- Pick: none. Q1/Q2 remove the cause; a byte budget at intake or mockup is a second gate on the same property.

## Q4 compression
- Pick: the shared `serveStatic` negotiates `br` then `gzip` for text types (html, css, js, mjs, json, svg, xml, txt) when the request's `accept-encoding` allows it, always, no option. Mirrors real hosts as the Range handling already does; browsers decode transparently; Node `http.get` sends no accept-encoding and keeps exact bytes. Cost: `site-capture.ts` `transferSize` drops to compressed size for text (closer to delivery).
- Rejected: gate-only option (a flag, two behaviors); gate's own server (a third server; verify-first-paint already has a duplicate).
- Evidence: Cloudflare compression docs (https://developers.cloudflare.com/speed/optimization/content/compression/, read 2026-10-29): text/html, text/css, application/javascript, application/json, image/svg+xml compressed per accept-encoding; Free plan zstd, Pro/Business brotli. Workers static assets not named there.
- Pitfall: range requests on compressed types (serve identity when Range present); `content-length`.

## Q5 load
- Measured 2026-10-29 on this host (32 cores, load average 25.3): Lighthouse 12.8.2 `environment.benchmarkIndex` 4913.5, no slow-host warning (threshold 1000). The built-in signal does not fire at the load the reporter saw, so it cannot be the guard.
- Pick: rerun each below-floor page up to two more times and judge its best score; print load average and benchmark index per run. Noise from other processes only adds time (Python `timeit.Timer.repeat` docstring: the min is the only number to trust); Lighthouse variability doc (https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md, read 2026-10-29) names local contention and recommends several runs. Still below after three runs: `LIGHTHOUSE_FLOOR` with the per-run evidence.
- Rejected: benchmark-index verdict (does not fire, measured); load-average threshold (magic number); median of 5 on every page (5x runtime on passing pages).
- Pitfall: best-of masks a real regression only if a quiet run passes, which is the property the floor measures.

## Q6 split
- One issue `website-page-weight`, two parallel leaves: `photo-width-candidates` (#481) and `lighthouse-floor-delivery` (#482). Both carry both sources (one completion owner).

# page-weight, merged notes (A from page-weight-A.md, B from page-weight-B.md, C from page-weight-C.md)

## Q1 widths source
- Publisher derives 640/1024 WebP q80 candidates (strictly below the photo's width) from the verified largest bytes it already holds, for published photos only; candidates get a width-suffixed name, own internal identity, entry in `files`, and a candidate list on the map entry; `entries[].url` unchanged (A,C). Reason: no photo-map schema or RECIPE_VERSION change, no pool revision change, no mockup-bundle/validate-photo-intake/image-slot-assignment change; publisher already encodes brand rasters with `applyPhotoWebpEncode`; encodes only shipped photos. Cost: second-generation encode; C measured 36.2 dB (640) and 39.2 dB (1024) PSNR between from-source and from-derivative candidates on a screenshot fixture, 12-25 ms per encode (directional, not a photo).
- Intake writes candidates into photo-map.json, recipe bump, bundle carries candidate groups, publisher stays copier (B). Reason: one photo encoder, mockups get candidates. Cost: intake retirement sweep, `readFreshMap`, `validate-photo-intake.ts`, bundle staging and publisher bundle lane all learn candidate groups; encodes unused pool photos; pre-existing reviewed bundles lack candidates (B Q7).
- Rejected by all: astro:assets (A,B,C); AVIF (A,B,C); 1280 (A,B,C; Lighthouse mobile 412 px at DPR 1.75 = 721 px, A); shared width constant with satellite (A,B,C; site-dist bundles into frozen renderers, C).
- Pitfalls: candidate identity collision in `publishMedia`/`entries` → suffixed internal identity and a byte-difference test (C); `SITE_MEDIA_NAME_COLLISION` → width suffix (C); bundle photos lack width in provenance → sharp metadata on verified bytes (C); offer-scoped `mediaRoot` inherited (C); equal-width re-encode → strict `w < width` (A,B,C); hero preload without `imagesrcset` double-fetches (A,B,C).
- Open: video posters get candidates? (C says no for this chart.)

## Q2 emission and guard
- `SectionImage` gains the candidate list (and dimensions), copied by image-prop-wiring from the map entry; `src` stays the largest URL; old data stays valid (A,B,C).
- Kit OptimizedImage gains a local `/media` string form with candidates rendering plain `<img src srcset sizes width height>`; today that string throws and the template marks `/media` as BAD; component-build requires every SectionImage to render through it, caller owns `sizes` (B,C). A preferred a ready `srcset` string spread by hand and called a third form multi-mode; B,C: one image owner, the new form only accepts inputs that throw today.
- Guard: `verify-first-paint.js` reads every `<img>` per route and refuses a candidate-bearing `/media` photo (from dist site-media-map) with no `srcset` (or no `sizes`, B); checks presence only, never `currentSrc` small, because a correct cover hero can need the largest (B,C). Same edit deletes first-paint's private MIME table, resolver and server (~90 lines) in favor of `serveStatic` (B,C). A proposed printing Lighthouse `uses-responsive-images` items beside `LIGHTHOUSE_FLOOR` instead (fires only below floor).
- Rejected by all: instructions only, post-build rewrite (A,B,C); data-only check (B,C).
- Cover-hero gap (C, B R5/O8): the reported hero paints at `max(100cqw, 150cqh)`, about 1234 CSS px on 412x823; at DPR 1.75 the browser needs about 2160 px and picks 1920 under an honest painted-width `sizes`. The reporter's 91 came from forcing a 1024 phone source (upscaled under a 45% scrim, 37.3 dB). Without a decision, #481's own hero is not helped by srcset.
- Pitfalls: preload must use the candidate list or not exist (A,B,C); CSS background photos uncovered by an `<img>` check, named (C); scoped CSS to child component via `:global()` (B); first-paint `loadRoute` and 404 behavior on the shared server tested (B).

## Q3 early check
- None; Q1/Q2 remove the single-size cause and only the placed role knows the budget (A,C).
- Mockup review records above-fold image `currentSrc`/bytes in the existing review-variants pass, measurement only, and remove the contradictory generic hero budget row (`performance-checklist.md` 150 KB mobile max vs 200 KB generic) (B).
- Rejected by all: intake byte budget, Lighthouse on mockups (A,B,C).

## Q4 compression
- Shared `serveStatic` negotiates br then gzip for compressible text types on 200 responses, always, no option; Range stays identity; transform before compression; `vary: accept-encoding`; skip bodies under 50 B; brotli quality 4-5 (C measured q11 about 40x slower than q5) (A,C). Reason: one behavior mirroring the edge; capture consumers' `transferSize` becomes the delivered number. Cost: recorded transfer-size baselines shift; capture suites rerun.
- Opt-in option only the gate passes, default identity (B). Reason: header promises exact bytes; capture evidence meaning would change outside #482.
- Evidence: Cloudflare content compression doc (updated 2026-04-17, read 2026-10-29) lists html/css/js/json/xml/svg/plain with accept-encoding negotiation (A,B,C); Pages serving doc names gzip/brotli (B); real request 2026-10-29 to developers.cloudflare.com returned `content-encoding: br` (C); real request 2026-10-29T11:25Z to a framework-deployed Workers site `clinique-la-roya-website.authoritly.workers.dev` (HTML, status 404) returned `content-encoding: br`, `server: cloudflare` (A).
- Extra: gate asserts the document arrived encoded, fail closed (C); a third private server in `migrate-to-baseline.js` (C).

## Q5 load
- Environment verdict from Lighthouse's own slow-host signal (`benchmarkIndex <= 1000`, B by ICU message id, C by the numeric field), distinct code, no floor verdict, recovery text in `post-build-gate.md` (B,C). B R12/Q11: the original runs' benchmark values are unknown; reopen if a loaded probe stays above 1000.
- A measured 2026-10-29 on this host (32 cores, load average 25.3): `benchmarkIndex` 4913.5, no warning; committed fixtures show 3983.5 and 4077 (C). At load average 11-18 on this host, `/proc/pressure/cpu` some avg10 0.33 %. The slow-host signal does not fire under the load the report describes, so it does not catch #482's case (A).
- Best-of-3 for below-floor pages only, evidence (benchmark, load) per run, still-below stays `LIGHTHOUSE_FLOOR` with evidence (A). Reason: noise from other processes only adds time (Python `timeit` repeat docstring), Lighthouse variability doc names contention and multiple runs; costs nothing on passing pages. Rejected by B,C as median/repetition that cannot remove sustained load.
- Rejected by all: load-average threshold (A,B,C).
- Open: bounded rerun count before the operator (C).

## Q6 split
- One issue, two parallel leaves, no dependency: #481 photo widths end to end; #482 gate measures delivery (A,B,C). Leaf 1 owns first-paint dedup (B,C).

## Where slots differ
1. Q1 producer: publisher (A,C) vs intake (B).
2. Q2 component: OptimizedImage local form (B,C) vs hand spread (A); guard first-paint (B,C) vs Lighthouse diagnostic (A).
3. Q2 cover hero: no slot proposed an answer; C asks for one.
4. Q3: none (A,C) vs mockup measurement plus budget-row removal (B).
5. Q4: always-on (A,C) vs opt-in (B).
6. Q5: slow-host verdict (B,C) vs best-of-3 (A, with measurement that the slow-host signal does not fire).

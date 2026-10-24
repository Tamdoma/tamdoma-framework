# Intake: website-speed

## Scope

Destination: website builds are measured for speed before they ship, and the SEO audit ranks the speed data it already collected.

- #375 dev-build-astro shipped a 1 MB client texture
- #376 technical-seo audit reports pagespeed as a data gap when only the ranked file is missing
- #377 the local-business website blueprint has no measured speed gate

## Provenance

- GitHub: Tamdoma/tamdoma-framework#375
- GitHub: Tamdoma/tamdoma-framework#376
- GitHub: Tamdoma/tamdoma-framework#377
- Operator: 2026-10-22 door message

## Source: Tamdoma/tamdoma-framework#375

# dev-build-astro shipped a 1 MB client texture PNG to every page as a CSS background, and no build gate checks image format or byte weight in dist

Source: Tamdoma/tamdoma-framework#375
URL: https://github.com/Tamdoma/tamdoma-framework/issues/375

Origin repo: MDConsultingNY/archival-aesthetics

Unverified intake.

## Observation

On Linux, blueprint `local-business-website`, workspace `website`, the site was built on 2026-09-28. The framework has since been updated to release 620d7d54.

- The header and footer texture the client sent, `header-footer-bg.png`, shipped unchanged to `website/public/images/`. It is 1,071,582 bytes, an opaque 1732x405 PNG.
- It loads on every page as a CSS `background-image` in `website/src/styles/app.css`, in `@utility bg-surface-limewash` at about line 160. That is about 30 times the weight of everything else on a page.
- PageSpeed mobile LCP was about 10.5 s on 13 of 14 pages. The Lighthouse `image-delivery-insight` audit estimated about 4,000 ms of savings.
- The same texture encodes to about 20 KB as WebP at quality 80 with the project's installed sharp (0.35.4).
- At build time the 54 content photos were also mirrored raw into `public/images/` as JPEG and rendered with plain `<img>`. They were fixed in the project by moving them to `src/assets/` and serving them through Astro `<Picture>` as AVIF and WebP.
- The `photo-intake-optimizer` added in the 2026-10-12 release now converts the business photo pool to WebP, so the photo part looks fixed upstream.
- No phase flagged the PNG: design, build, verification gates or technical SEO audit. It was found by a manual PageSpeed and Lighthouse investigation.

## Location

- Project Archival Aesthetics, `dev-build-astro` static build (not EmDash, not satellite).
- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/_shared/scripts/mockup-bundle.ts`
- `website/src/styles/app.css`

## Reproduction

Not reproduced on the current release. Steps in this project:
1. Build the site with a client-supplied PNG texture referenced from CSS `url()` under `public/images/`.
2. Run the dev-build-astro verification gates. They all pass.
3. Run PageSpeed on mobile. LCP is about 10 s, and the image delivery audit names the PNG.

## Expected behavior

Every raster image in dist is AVIF or WebP, except og-image and favicons. Otherwise a build gate fails or warns with the file path and byte size when an image is over a budget.

## Urgency

Mobile LCP of about 10 s on every page of a live client site, which hurts Core Web Vitals and SEO. Workaround: convert the file by hand to WebP and repoint the CSS url, which brings it from 1,071 KB to 20 KB.

## Suspected cause

- Main condition: none of the 17 gates in `.claude/skills/dev-build-astro/verification-gates.json` checks image format or byte weight in dist. The gate ids are default-404, composition-coverage, data-granularity, architecture-compliance, markdown-leak-dist, h1-meta-content, motion-coverage, sitemap-shape, page-map, archetype-intent, nav-closure, href-gate, consent-lifecycle, analytics-id-presence, schema-conformance, script-execution and first-paint. A heavy PNG or JPEG can reach dist through CSS `url()`, `public/` or the mockup bundle without any check.
- Contributing condition (suspected): `.claude/skills/_shared/scripts/mockup-bundle.ts`, in the header comment at lines 9-11 and the `stageMockupBundle` doc at lines 278-282, stages files already under `assets/` as kind `'asset'` with their original bytes. A texture or other image that is not in `media/photos/` would then bypass `photo-intake-optimizer.ts`, whose source is `.spec/shared/business/media/photos` only.
- At build time the texture was mirrored by `prep/media-asset-preparation`. That subroutine no longer exists in the current release.
- Whose view: agent, agreed by reporter.
- Files read: `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/_shared/scripts/mockup-bundle.ts` (lines 1-16 and 274-290), `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (lines 1-20), `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md`, and `website/src/styles/app.css` (lines 150-166). These are the vendored framework copies in the consumer repo at release 620d7d54, not the destination source.
- Not inspected: whether a current-release run would route a client texture through the photo pool, which would convert it, or through the bundle `assets/` passthrough. A current-release run where the texture lands in dist as WebP would disprove the contributing condition, but not the missing gate.
- Related reports:
  - Tamdoma/tamdoma-framework#264 covers EmDash CMS uploads served as originals. It is a different surface, and the issue is closed.
  - Tamdoma/tamdoma-framework#371 is about the satellite renderer's hero photo as a late-loading full-size CSS background. It is a different renderer, and the issue is open.
  - Tamdoma/tamdoma-framework#162 covers duplicate public photo folders and raw originals mirrored into `public/`. It is closed and does not cover gates.
  - Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-20` (limit 30), "verification-gates image" (limit 10), "mockup-bundle asset" (limit 10), plus earlier searches for AVIF, WebP, public/images, background-image and site-media-publish.

## Source: Tamdoma/tamdoma-framework#376

# Technical SEO audit reports PageSpeed as a data gap and calls the site healthy although pagespeed.json holds a measured 18 s mobile LCP, because pagespeed-ranked.json was never written

Source: Tamdoma/tamdoma-framework#376
URL: https://github.com/Tamdoma/tamdoma-framework/issues/376

Origin repo: MDConsultingNY/archival-aesthetics

Unverified intake.

## Observation

On the archivalaesthetics.com technical SEO audit (crawl `seo/archivalaesthetics-com/crawls/2026-10-22T09-46-15Z-be6381ed/`), `pagespeed.json` exists with full lab coverage: `counts.lab.mobile` 14/14 and `counts.lab.desktop` 14/14 measured, `processed: true`, `full_lab_coverage: true`. The home page's mobile result is score 0.64 with LCP 18,155 ms.

`pagespeed-ranked.json` was never written to that folder. The analysis route's completeness preflight (`check-ingest-input-completeness.ts`) returned `{"complete":true}`, ingest emitted `data_not_available` for `pagespeed` (finding SF-0090), and the remediation plan lists page speed only under Data Gaps. The analysis log summary says "The site is healthy." No performance finding reached the remediation plan or the technical-seo-fix blueprint.

The operator found the problem later by running PageSpeed by hand. Mobile LCP was 6–10 s on most pages, caused by a 1 MB PNG (#375), the render-blocking Adobe Fonts stylesheet and the site CSS. Each needed a separate prompt to fix.

## Location

seo workspace, `technical-seo-audit` blueprint, `test-audit-technical-seo` crawl route step C3 and analysis route ingest.

## Reproduction

1. Run the crawl route through C3 `bun run integration pagespeed collect` but do not run `rank-pagespeed.ts`, or dispatch the analysis route directly on that crawl folder.
2. Run the analysis route on the manifest.
3. The preflight passes and the plan lists PageSpeed as a data gap even though `pagespeed.json` holds measured lab results.

Seen once on this project.

## Expected behavior

When `pagespeed.json` exists, the audit ranks it, or the preflight fails, so measured Core Web Vitals reach findings and triage. A "data gap" should mean no data was collected.

## Urgency

High for site quality. A slow site passes the audit as healthy and goes to indexing. The workaround is running `bun .claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts <run folder>` by hand before analysis.

## Suspected cause

Agent view. Ranking is a second command written as prose in `subroutines/phases/whole-skill-crawl.md:62` (C3), separate from collection. The analysis route reads only `pagespeed-ranked.json` (`subroutines/validation/spider-findings-ingest.md:175`, "emit `data_not_available` when the file is absent") and never runs the rank step itself. The completeness preflight treats an absent ranked file as complete by design: `test/seo-findings-ingest.test.ts:249` asserts "absent pagespeed-ranked.json never appears in the incomplete set". It does not check for a `pagespeed.json` sitting unranked beside it. So one skipped prose step drops all measured performance data silently.

Files read: the four paths above, `scripts/rank-pagespeed.ts`, the analysis handoff `.spec/orchestrator/handoffs/seo-audit-analysis-archivalaesthetics.json` and the run log. Not inspected: the integration `pagespeed collect` source, or why C3's rank command was skipped in this run (no crawl-route log was found for it).

Related reports: #219 (closed; it added PageSpeed collection, and this is the gap between collection and ingest). Searched Tamdoma/tamdoma-framework, all states, "rank-pagespeed" (limit 10) and own reports since 2026-10-20 (limit 20).

## Source: Tamdoma/tamdoma-framework#377

# local-business-website blueprint has no page-speed check before launch, so render-blocking third-party fonts, external site CSS and heavy assets ship unmeasured (mobile LCP 6–10 s)

Source: Tamdoma/tamdoma-framework#377
URL: https://github.com/Tamdoma/tamdoma-framework/issues/377

Origin repo: MDConsultingNY/archival-aesthetics

Unverified intake.

## Observation

Archival Aesthetics was built and launched with the `local-business-website` blueprint, and every phase passed. Mobile PageSpeed after launch was score 60–70 with LCP 6–10 s on most pages. Each fix below needed a separate operator prompt after launch:

- C4: a 1 MB header/footer PNG loaded on every page (filed as #375).
- C5: the Adobe Fonts kit stylesheet (`use.typekit.net/wgt2nie.css` plus `p.typekit.net/p.css`) was a plain render-blocking `<link>`, about 750 ms. Loading it non-blocking took the home page from 68 to 89 (LCP 6.1 → 3.4 s).
- C6: the site CSS was an external render-blocking file (100 KB raw, 35 KB gzip) because `build.inlineStylesheets: 'auto'` does not inline a file that size. Inlining it cut mobile FCP by about 0.7 s.
- Open: GTM plus gtag (about 340 KB of script) load before first paint and now dominate lab LCP.

`libraries/performance-checklist.md` in dev-build-astro already names each of these: minimize render-blocking resources, `font-display: swap`, third-party scripts async/defer, and `inlineStylesheets`. Nothing in the build checks them.

## Location

`.claude/workspaces/website/blueprints/local-business-website.md` and the `dev-build-astro` post-build gates (`verification-gates.json`, `subroutines/phases/post-build-gate.md`).

## Reproduction

Build a local-business-website site that uses an Adobe Fonts kit and GTM, with site CSS over the inline threshold. All gates pass, and PageSpeed mobile on the deployed site reports render-blocking resources and poor LCP. Seen on this project.

## Expected behavior

Before launch, the blueprint measures page speed (or at least render-blocking resources) on the built or preview site, including third-party requests, and the build fails or warns with the blocking URLs and LCP.

## Urgency

High. Every website built with this blueprint can ship with poor Core Web Vitals and nobody is told. The workaround is running PageSpeed by hand after deploy and prompting fixes one by one.

## Suspected cause

Agent view.

- `local-business-website.md` has no performance, speed or Core Web Vitals phase: grep for "performance|speed|vitals" finds nothing.
- The shared `validation/page-speed` subroutine is used only by `landing-pages/blueprints/advertising-landing-page.md` (lines 929, 1400).
- The dev-build-astro `first-paint` gate checks visibility at first paint, but it aborts "every request to a host other than the local static server" (`verification-gates.json:163`), so third-party fonts and tags never affect it, and it does not measure timing.
- The performance checklist is reference text for build phases, not a gate.
- The satellite audit already has Lighthouse floors (`test-audit-satellite-network` `check-lighthouse.md`, `lighthouse-floors.schema.json`); the website blueprint has no equivalent.

Files read: the paths above. Not inspected: whether the dev-cf-workers-deploy go-live route runs any speed check. Its SKILL description names none.

Related reports: #375 (image format and weight gate, one cause of the same symptom), #376 (the audit dropped the measured PageSpeed data that would have shown this), #371 and #372 (satellite Lighthouse floor failures, a different surface), #219 (closed, PageSpeed collection for audits). Searched Tamdoma/tamdoma-framework, all states, "render-blocking typekit" and "performance budget website" (limit 10 each; both returned nothing) and own reports since 2026-10-20.

## Source: operator 2026-10-22 door message

/chart-issues Look at the newly pulled issues. Use slot B as a consultant, categorize them, consolidate them and find the best, most elegant solutions that don't bloat the code. Elegance, simplicity and scalability. I give you full permissions to work on autopilot.

## Agent findings

Base: main `6a8e5a85b`. Maps and rebuttal: `issues/chart/hook-evidence-integrity/slots/map-merged.md`, `map-B.md`, `map-rebuttal-B.md`.

- #376 is independent of #375 and #377. The analysis boundary should always recompute the ranked projection from raw `pagespeed.json` through `test-audit-technical-seo/scripts/rank-pagespeed.ts:75-94`, never trusting file age. Keep the partial, no_data and failure statuses that `subroutines/validation/spider-findings-ingest.md:175` requires. `check-ingest-input-completeness.ts:16-18,96` and `seo-findings-ingest.test.ts:249` are involved. (A,B after rebuttal B7, B8, B10)
- #377 and #375: a measured Lighthouse gate on the built Astro dist, reusing the local runner in `test-audit-satellite-network/scripts/audit-core.ts:1681-1700` (no API key) moved to `_shared`, with floors and third-party requests allowed. `first-paint` stays a separate check (`verification-gates.json:150-164`, which aborts external requests). The shared `validation/page-speed.md` uses browser timing against a preview deploy and only the advertising-landing-page blueprint uses it. (A,B)
- The `lighthouse` CLI is not installed in the framework repo (`package.json` has `sharp` at line 239 and no `lighthouse`). (A)
- #375 cause: raster non-photo assets such as textures pass through raw (`_shared/scripts/mockup-bundle.ts:285`, `:383`; `site-media-publisher.ts:380-400`). Share the optimizer encode logic while each surface keeps its source ownership, derivative identity and provenance. (A,B after rebuttal B11)

## Source: operator 2026-10-23 door message

yes, fix the mechanism first, then test it, and then continue charting until we're done with all the issues. Full autopilot. Use slot b as the consultant all the time.

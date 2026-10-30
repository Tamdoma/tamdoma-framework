# Blind notes, slot C: page-weight

Evidence tiers used below: T1 = live source read in this repo, 2026-10-29. T2 = committed test or fixture in this repo. T3 = external documentation or real request, fetched 2026-10-29. T4 = my scratch measurement, 2026-10-29, files deleted after. T5 = reporter intake (#481/#482), unverified.

Operator values applied: simplicity, function over form, removing over adding, systems thinking, speed and price.

## Q1. Where do smaller photo widths come from?

### Pick

The site media publisher derives them at publish time, for published photos only. In `site-media-publisher.ts`, when a planned item has `kind: 'photo'` (pool lane and reviewed-bundle lane), derive WebP q80 candidates at 640 and 1024 px for each width below the photo's own width, from the verified largest bytes the publisher already holds. Name them like the satellite lane (`<stem>-640w.webp`, `<stem>-1024w.webp`), add them to `files[]`, and record them on the map entry as a candidate list (url + width), with the largest included last. `entries[].url` stays the largest URL, unchanged.

Reason: the publisher is the one place that knows the used set (its reference closure already keeps unreferenced pool photos out of the site). Deriving there encodes only photos that ship. It is also the proven pattern: the satellite lane derives candidates at placement in `copyPhotosToAssets`, not at intake. The publisher already encodes images (brand lane via `applyPhotoWebpEncode`), already imports sharp, and already does deterministic plan-then-publish with hash verification, so candidates get provenance for free. No photo-map schema change, no recipe bump, no change to intake, mockup bundles, or frozen satellite renderers.

Cost: two extra WebP encodes per published photo at map time and again at publish (the plan is recomputed; the brand lane already pays this pattern). A second-generation encode: candidates come from the q80 1920 derivative, not the original. My scratch check (T4, caveat under Evidence) put the difference between from-source and from-derivative candidates at 36 to 39 dB PSNR, which is below visual relevance at these sizes. Mockup bundles keep serving the single 1920 file; mockups are not Lighthouse-gated.

Tests that prove it: extend `.claude/hooks/tests/site-media-publisher.test.ts` (map determinism, publish-copies-once, stale-map halt, check-proves-planned-url cases are the existing shapes to extend with candidate cases: a >1024 px pool photo and a bundle photo each gain both candidates, a <640 px photo gains none, logos and video posters gain none, tampered source still fails `SITE_MEDIA_DERIVATIVE_MISSING` before any candidate is written). Unchanged suites that must still pass, proving no upstream break: `.claude/hooks/tests/photo-intake-optimizer.test.ts`, `.claude/hooks/tests/validate-photo-intake.test.ts`, `.claude/hooks/tests/mockup-bundle.test.ts`, `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts`. Carries note: `cheap` runs none of these; the leaf must name them as its own run list.

Consumers affected: `site-media-map.json` gains data, so committed maps in built sites go stale and the next publish halts `SITE_MEDIA_MAP_STALE` until the map command reruns. That is the existing intended flow, not a break. Readers of `entries[].url` (image-prop-wiring, data rewrites in `rewriteDataFiles`, the Gate 1 `check` command, offer-scoped maps) are untouched because `url` is unchanged. Photo-map readers (`mockup-bundle.ts`, `validate-photo-intake.ts`, `image-slot-assignment.ts`, video poster resolution via `resolveMappedOutput`) are untouched. Frozen satellite renderers are untouched because nothing in `dev-render-satellite/` changes.

Duplicate code this pick can delete: none directly. It deliberately keeps one 2-number literal (`[640, 1024]`) duplicated with `site-dist.ts`. Sharing that constant would couple the website lane to a file that gets bundled into frozen renderers; two literals are cheaper than that coupling.

### Rejected

- Photo intake writes the widths into the photo map. Rejected: encodes candidates for every pool photo, including photos no page uses; forces a photo-map schema change and a `RECIPE_VERSION` bump; the same currency logic is mirrored in three places (`runPhotoIntake` retirement sweep, `mockup-bundle.ts` `readFreshMap`, `validate-photo-intake.ts`) and all three must learn candidates or every pool reads stale; `mockup-bundle` stages the whole pool, so every bundle and Lens upload grows; the publisher's bundle lane then needs group-by-parent logic on provenance entries anyway. Most code touched for the same shipped result.
- Move website photos into `astro:assets`. Rejected: replaces the whole provenance chain (photo map, bundle, publisher, hash-bound assignments, offer scoping) to solve a widths problem. Photos live under `.spec/`, not `src/`; build-time re-encode runs on every build. Largest change, slowest builds.
- AVIF as an added format. Rejected: doubles candidate files and needs `<picture>` selection; the reporter's own numbers (T5) show a full-size AVIF slower than the shipped WebP under 4x CPU slowdown, and the 1024 AVIF score (95) vs 1024 WebP (91) both clear the floor, so AVIF buys margin the gate does not require at real decode and encode cost.
- Add 1280 (or other) widths. Rejected: no measured need. The reporter's 1024 WebP already reached 91 (T5); each extra width is one more encode and file per photo for every site.
- Share one width list with the satellite lane. Rejected: `site-dist.ts` is bundled into frozen `renderers/<version>/render.js`; an import from shared code changes frozen-bundle inputs and couples two lanes that release separately. Carries already states a shared list must not change frozen renderer output.

### Evidence

- T1, `photo-intake-optimizer.ts`, 2026-10-29: one `resize({ width: 1920, withoutEnlargement: true })` + `applyPhotoWebpEncode` per photo; `PhotoEntry` carries one `output_path`; retirement sweep lists only `output_path`.
- T1, `site-media-publisher.ts`, 2026-10-29: publisher already encodes brand rasters to WebP (`encodeBrandRaster`, `applyPhotoWebpEncode` imported from the optimizer), already plans deterministically, hash-verifies staged bytes at publish, and keeps unreferenced pool files out by reference closure. It is already a media producer; the "second producer" objection describes current state, not a new one.
- T1, `site-dist.ts` `copyPhotosToAssets`, 2026-10-29: satellite lane derives `[640, 1024]` WebP q80 candidates at placement for placed photos only, source stays last, widths not below source width are skipped, decode failure keeps source-only.
- T1, `mockup-bundle.ts`, 2026-10-29: `stageMockupBundle` stages every photo-map entry; `readFreshMap` refuses maps whose managed tree holds unlisted files. Any intake-side candidate files must be mirrored here and in `validate-photo-intake.ts`.
- T4, scratch measurement, 2026-10-29: sharp on a real 1440x800 screenshot PNG from committed fixtures (not a photo; directional only). 640w candidate from source 6,366 B vs from the q80 largest WebP 6,186 B, PSNR between the two candidates 36.2 dB; 1024w 12,800 B vs 11,576 B, 39.2 dB; encode from derivative 12 to 25 ms. Second-generation loss is small, encode is cheap.
- T5, INTAKE #481: 1024 WebP q80 phone variant scored 91, LCP 3.2 s; 1024 AVIF q55 scored 95; 1536 AVIF slower than shipped WebP.

### Pitfalls

- Candidate planned items need a distinct internal identity. `publishMedia` finds bytes by `plan.items.find(i => i.identity === file.identity)` and `entries` is keyed by identity; a candidate reusing the parent identity would copy the wrong bytes or overwrite the entry. Removed by: candidate items carry a suffixed internal identity that never becomes an `entries` key, and a publisher test asserting candidate file bytes differ from the largest.
- Destination collision: `resolveDestinations` throws `SITE_MEDIA_NAME_COLLISION` when two different byte sets claim one `.webp` destination. Removed by: width suffix in the candidate name (satellite pattern), plus the existing dedup-bytes rule so two sources with equal bytes share candidates.
- Bundle-lane photos have no width in provenance. Removed by: sharp metadata on the verified bytes at plan time (publisher already sharp-probes brand rasters), skipping widths at or above the photo width and photos the decoder rejects (satellite's source-only rule).
- Offer-scoped publishes (`/offers/<slug>/media/`) go through the same `collect`/`planMedia`; candidate destinations must inherit `mediaRoot`, not a hardcoded `media/`. Removed by: building candidate `rawUrlPath` from the parent item's planned path; existing offer tests in `site-media-publisher.test.ts` extended with a photo case.
- A photo at exactly 1024 or 640 px must not gain a same-width re-encode. Removed by: strict `w < photo.width` filter, same as satellite.

### Question the fork does not ask

Should video posters (bundle lane, kind `video`) get candidates too? A poster is often the LCP element on video-hero pages, and it is a photo in everything but map kind. My pick says no for this chart; nobody has measured a heavy poster. Worth one operator line so the exclusion is a decision, not an accident.

## Q2. How do pages put candidates on the `<img>`, and what catches a page that does not?

### Pick

Three linked moves.

1. `SectionImage` gains the candidate list. `image-prop-wiring` copies `candidates` (url + width) from the site-media entry next to `src`, which stays the largest URL. Old data without `candidates` stays valid.
2. The kit `OptimizedImage` template gains a third form: a local `/media/...` string `src` with a `candidates` prop renders a plain `<img src srcset sizes width height>` with the same `loading`/`fetchpriority` rules. Today that form throws ("remote src must be an absolute URL"), and the template's usage notes literally mark `/media/...` as BAD, which pushes build agents to hand-write plain `<img>`. `component-build` Step 5 and its validation list gain one rule: every `SectionImage` renders through this component; `sizes` is required when candidates exist, per the painted-width rule already in `performance-checklist.md`.
3. The catch goes into `verify-first-paint.js`, extended to also read every `<img>` on each route (not only first-viewport candidates) and fail when an img whose `src` is a candidate-bearing `/media` photo URL from dist `site-media-map.json` has no `srcset`. New code line, e.g. `MEDIA_SRCSET_MISSING:<route>:<selector>`. While that file is open, delete its private static server (`MIME_TYPES`, `resolveFile`, `serveDist`, about 90 lines) and serve through the shared `serveStatic`, so first-paint measures the same responses as everything else (ranges, 404 page, and compression after Q4).

Reason: emission by construction (one component) plus one mechanical catch on the real DOM. The browser pass already loads every route at phone and desktop sizes; reuse beats a new gate script and a new registry entry.

Cost: component-build output changes shape for image components; first-paint runs a wider DOM read (cheap, same page loads); sites already built keep working because `src` is unchanged, they just gain nothing until rebuilt.

Tests that prove it: `test:remote-image` (`dev-build-astro/test/remote-image/run.js` builds the real kit template and asserts dist HTML; add a `/media` + candidates fixture page asserting srcset/sizes emission, and confirm the ImageMetadata and remote forms are byte-unchanged). `test:image-prop-wiring` (`verify-image-prop-wiring-fixtures.js`; add one fixture where the map entry carries candidates and the wired `SectionImage` carries them through, `image` alias included). `test:sb-hero-first-paint` (`dev-build-astro/test/hero-first-paint/run.js`; add a case with a candidate-bearing photo rendered as a plain img expecting the new failure, and confirm existing hero cases still pass on the shared server, including the off-host request guard).

Consumers affected: existing `OptimizedImage` callers (ImageMetadata imports, Shopify/remote URLs) keep their forms; the new form only accepts strings that throw today, so no working caller breaks. Components reading `image.src` (CSS backgrounds, JS `assetUrl()` uses, already-built consumer sites) are unchanged. First-paint behavior changes with the shared server: 404 subresources return the site's `404.html` body, media gets ranges; `loadRoute` only checks the document response status, which is unchanged.

Duplicate code this pick deletes: `verify-first-paint.js`'s private MIME table, file resolver and HTTP server (a drifted copy of `static-http.mjs`); the template's "BAD: /media string" instruction block; and, once the component accepts `/media` strings, the per-site hand-written plain-`<img>` pattern the report shows (SectionHeroImage rendered the same photo twice by hand).

### Rejected

- Instructions only. Rejected: already the state since the photo-display-size chart put the `sizes` rule in the checklist, and the reported build still shipped two plain `<img>` tags. Agent-written components do not reliably follow prose.
- Deterministic post-build HTML rewrite. Rejected: the rewrite cannot know `sizes` (painted width needs real layout), must also rewrite preloads to match, cannot fix CSS background images at all, and hides bad components behind a second emission path that must be kept in agreement with the first forever.
- Catch in image-prop-wiring's verifier only. Rejected: it verifies data shape before components exist; it cannot see a component that ignores the data, which is the actual failure.
- Catch as a static dist-HTML scan in a new gate. Rejected: new script plus registry entry plus runner wiring to learn what the first-paint browser already has loaded; also misses JS-emitted imgs that the DOM read sees. Function over form: the DOM check validates what the browser got, not markup formatting.
- Drive `/media` images through Astro `<Image>` as remote sources. Rejected: needs the host authorized and downloads at build (the template's own notes warn against exactly this); re-encodes what the publisher already produced.

### Evidence

- T1, `pattern-optimized-image-template.astro`, 2026-10-29: string `src` must parse as an absolute URL or it throws; usage notes show `<OptimizedImage src="/media/photos/hero.jpg">` as BAD.
- T1, `kit/contracts.md` SectionImage normalization, 2026-10-29: `src` only; `entry.image` derives from `images[0]` when single.
- T1, `image-prop-wiring.md`, 2026-10-29: resolves identities to the map entry's `url`; lookup only, never copies files. Adding `candidates` is the same lookup.
- T1, `verify-first-paint.js`, 2026-10-29: loads every built route at 412x823 and 1440x900, reads candidate elements including IMG, and carries its own MIME table and server with no range or 404.html handling.
- T1, `performance-checklist.md`, 2026-10-29: painted-width `sizes` rule for cover images and the `imagesrcset`/`imagesizes` preload form already written; "sizes above 1920 is ineffective" already noted against the 1920 cap.
- T1, `component-build.md` Step 5, 2026-10-29: image-variant handling says nothing about which component renders a SectionImage. That silence is the hole.

### Pitfalls

- Cover heroes can defeat srcset honestly. The reported hero paints at `max(100cqw, 150cqh)`; on a 412x823 phone that is about 1234 CSS px wide, so a checklist-true `sizes` makes the browser pick the largest candidate and nothing is saved. The reporter's 91 came from an art-directed phone source that accepts upscaling under a scrim. Removed by: nothing mechanical; named as the open question below. The srcset catch must therefore check only that `srcset` exists, never that `currentSrc` is small, or it false-fires on correct cover heroes.
- Hero preloads: a `<link rel="preload" as="image" href={src}>` preloads the largest file and cancels the saving. Removed by: the checklist's existing rule (preload only with matching `imagesrcset`/`imagesizes`, else use `fetchpriority`); component-build validation names `/media` preloads must come from the candidate list or not exist.
- Duplicate render of one photo (base layer plus clip layer in the report) doubles decode work even when bytes cache. Removed by: nothing in this pick; both tags going through the component at least makes both cheap and visible to the catch.
- CSS `background-image` photos cannot take srcset and will keep fetching `src`. Removed by: scoping the catch to `<img>` only, and naming background heroes as a known uncovered class rather than pretending coverage.
- Older wired data without `candidates` must not fail the new catch. Removed by: the catch keying off the dist site-media map (photos that have candidates), not off data files; a pre-change dist has no candidates and passes as before.

### Question the fork does not ask

For full-bleed cover heroes, do we accept a viewport-capped phone candidate (media-selected source, deliberate upscaling under scrims and gradients) as a sanctioned pattern? Honest painted-width `sizes` will keep sending the largest file to high-DPR phones for exactly the hero class in #481. If the answer is no, #481's example hero stays at the mercy of the floor gate even after Q1 and Q2 land, and everyone should know that before the leaf is sized.

## Q3. Does anything measure image weight before page-assembly-finalize?

### Pick

Add nothing. No new check, phase, or budget.

Reason: after Q1 and Q2, phone weight drops by construction for every contained photo; there is no remaining single-size cause for an early proxy to detect. The data an early check would judge already exists (photo map records `bytes` and `width` per photo at intake) and it still does not answer the real question, because weight harm depends on role (LCP hero vs gallery thumb), painted size, and the rest of the critical path, none of which intake or the mockup knows. The checklist's own byte budgets are per-role ("Hero image (mobile) ≤100 KB target, 150 KB max"), which proves the judgment unit is the placed hero, not the pool photo. The floor gate at finalize is the first place with all inputs; after Q4 and Q5 it is also trustworthy.

Cost: a genuinely heavy desktop hero, or the cover-hero case from Q2, is still first caught at finalize. The fix loop there is now short (candidate or `sizes` change, rebuild, rerun a gate that measures delivery) instead of a redesign loop.

Tests that prove it: none new by design. The proof obligation lands on Q1/Q2/Q4 tests; the existing gates (`verify-first-paint.js`, `verify-lighthouse-floor.js`) remain the only speed checks in `national-brand-website.md`, so blueprint evidence stays one line to audit.

Consumers affected: none.

Duplicate code: prevents a second, worse-informed copy of the floor gate (byte budgets re-derived at intake or mockup) from existing at all.

### Rejected

- Byte budget at photo intake. Rejected: intake cannot tell a hero from a gallery zoom; the same 427 KB is a defect in one slot and fine in another. It would repeat the undersized-photo hold pattern (operator triage per photo) for false alarms, and a photo under any such budget can still fail the floor through fonts and CSS.
- Byte budget at assignment or media-map time. Rejected: closer to role knowledge, still no painted size, no compression, no other critical assets; it duplicates the floor with worse inputs and a second set of thresholds to keep in agreement with the 85 floor.
- Lighthouse on the mockup. Rejected: measures the wrong artifact (mockup HTML on Lens, different fonts/CSS/JS from dist), costs a full Lighthouse run per mockup round, and its verdicts would not transfer to the built site. Price and time spent to learn a number nobody can act on directly.

### Evidence

- T1, `photo-intake-optimizer.ts`, 2026-10-29: photo map already records `bytes`, `width`, `height` per entry at intake. Measurement exists; judgment inputs do not.
- T1, `performance-checklist.md` Rule 3, 2026-10-29: LCP byte budgets are stated per role (mobile hero, desktop hero, fonts), not per file.
- T1, `national-brand-website.md`, 2026-10-29: photo intake runs in the business/media step, mockups at phase 4b, `development-page-assembly-finalize` is where `lighthouse-floor` runs via `post-build-gate.md`; no speed check sits earlier.
- T5, INTAKE #481: the harm was phone bytes from one fixed size, i.e. the Q1 cause; the "flag before phase 36" ask is a proxy for "do not waste the design phases on an unfixable-by-then hero", which Q1/Q2 address at the cause.

### Pitfalls

- The cover-hero case (Q2) is the one place late discovery still hurts, because the remedy may be a design decision (accept upscaling, re-crop, different photo). Removed by: the Q2 open question being answered in this chart, not by an early gate; an early gate would flag the same hero without settling that decision either.
- "No new check" can read as ignoring the reporter. Removed by: the leaf for #481 stating plainly in its done criteria that phone candidate bytes are proven by publisher tests, which is the early evidence the reporter actually needs.

### Question the fork does not ask

None beyond Q2's cover-hero question, which is where this concern now lives.

## Q4. How does the floor gate serve compressed text the way the deploy target does?

### Pick

`static-http.mjs` negotiates compression for everyone, always on, mirroring the edge. On a 200 response whose content type is compressible (text types, `application/json`, `application/javascript`, `image/svg+xml`, `text/vtt`, `application/xml` style types from the existing MIME table; not fonts woff/woff2 beyond what Cloudflare lists, not images or video), honor `accept-encoding`: prefer `br` via Node `zlib` brotli at a moderate quality (4 to 5), else `gzip`; set `content-encoding` and `vary: accept-encoding`. Range (206) responses stay uncompressed, exactly as today. The HTML `transform` runs first, compression applies to its output. Update the file header: "Exact bytes when transform is null" becomes a statement that text negotiates br/gzip like the deployed edge.

Reason: one behavior for every consumer, matching delivery. The header already justifies Range support as "matching real static hosts"; compression is the same argument. A per-caller option keeps two measurement truths alive and leaves the finished-site-review capture (which records `transferSize`) reporting undeployed byte counts forever.

Cost: per-request compress CPU on loopback (small; see T4 below, and quality must stay moderate because brotli q11 was ~40x slower than q5 in my scratch check). Capture consumers that record transfer sizes see smaller, truer numbers; any recorded baselines built on raw sizes shift.

Tests that prove it: `.claude/skills/_shared/libraries/static-http.test.ts` (add: br negotiated when offered and decodes to the exact bytes; gzip fallback; no encoding offered means identity; a `.png`/`.mp4` and a range request stay identity; transform output is what gets compressed). Consumer suites that must still pass unchanged: `page-measure.test.ts`, `page-measure-lifecycle.test.ts`, `page-measure-full-id.test.ts`, `satellite-site-capture.test.ts`, `test-verify/test/file-format-capture.test.ts`, `dev-render-satellite/test/menu-photo-release.test.ts` and `package-menu.test.ts`, impeccable `playback-probe.test.ts` and `motion-probe-visibility.test.ts`, and `test:lighthouse-floor` (its two real runs now measure compressed text; the committed fixture reports were captured uncompressed via `capture-fixture.mjs`, which uses the same server, so the fixture provenance note must say scores may shift on recapture).

Consumers affected (every `serveStatic` caller): production: `verify-lighthouse-floor.js`, `finished-site-review/site-capture.ts` (records `transferSize`, numbers change), `satellite-site-capture.ts`, `page-measure.mjs` and its callers, `test-audit-design-impeccable` kit (`review-variants.mjs`, playback/motion probes), `test-audit-satellite-network/scripts/audit-core.ts`, `test-verify/scripts/measure-text-contrast.ts`. Test-only: the suites listed above. Browsers decode transparently; no caller reads socket bytes directly except tests using `fetch`, which also decodes. The one behavioral risk is a consumer comparing `content-length` (the server sets none on 200 today) or asserting raw byte counts in a recording; that is what the rerun of the suites above is for.

Duplicate code this pick can delete: none inside `static-http.mjs` itself. Paired with Q2's deletion of `verify-first-paint.js`'s private server, it leaves exactly one loopback server in the website lane. A third private copy exists in `dev-build-astro/scripts/migrate-to-baseline.js` (`serveStatic` at its line 947); I would not fold it into this chart, but it should be named so nobody believes the dedup is complete.

### Rejected

- Compression option only the gate passes. Rejected: a mode flag on a shared server, two measurement truths, and every other browser consumer (finished-site review above all) keeps measuring an undeployed site. The next "gate disagrees with review" report is the predictable result.
- The gate keeps its own small compressing server. Rejected: a fourth static server copy, and `capture-fixture.mjs` (which mirrors the gate's server to capture fixtures) drifts from the gate.
- Gzip only. Rejected: Chrome offers br and the edge answers br; gzip-only still overstates text by roughly the br/gzip gap. But it is the acceptable fallback if brotli quality tuning proves flaky in tests; the size gap is tens of ms at the mobile preset, not the floor-deciding term.
- Pre-compressing dist files on disk (`.br` siblings). Rejected: writes into consumer dist trees, new lifecycle (staleness) for zero benefit over on-the-fly at these file sizes.

### Evidence

- T1, `static-http.mjs`, 2026-10-29: never reads `accept-encoding`; header states "Exact bytes when transform is null" and justifies Range as matching real hosts. MIME table imported from `integrations/lens/mockup-types.ts` (html, css, js/mjs as `application/javascript`, json, svg, vtt, fonts, images, mp4).
- T1, `finished-site-review/site-capture.ts` line 369, 2026-10-29: records `e.transferSize || e.encodedBodySize` per resource, i.e. it reports transfer weight measured off the uncompressed loopback today.
- T3, Cloudflare documentation, "Content compression", https://developers.cloudflare.com/speed/optimization/content/brotli/ , page states "Last updated Apr 17, 2026", fetched 2026-10-29: Cloudflare returns gzip, brotli or zstandard by the visitor's `accept-encoding` for a listed type set including `text/html`, `text/css`, `text/plain`, `application/javascript`, `text/javascript`, `application/json`, `application/xml`, `text/xml`, `image/svg+xml`, `font/ttf`, `font/otf`; minimum sizes 48 B (gzip) and 50 B (brotli/zstandard); only status 200 (plus 403/404 errors) compresses.
- T3, real request, 2026-10-29: `curl -sI -H 'Accept-Encoding: br, gzip' https://developers.cloudflare.com/workers/static-assets/` returned `content-encoding: br`, `vary: accept-encoding`, `server: cloudflare`. This proves the edge behavior generally; it is not a tamdoma `workers.dev` site. I also fetched the Workers static-assets doc (`/workers/static-assets/index.md`, 2026-10-29) and found no compression statement in it. So the workers.dev-specific claim rests on the platform-wide compression doc plus this request. The #482 leaf should include one real request to an actual deployed tamdoma `workers.dev` or Pages site in its evidence to close that gap.
- T4, scratch measurement, 2026-10-29: Node zlib on ~60 KB of repeated source text (ratio unrepresentative, timing directional): brotli q11 14.1 ms, q5 0.3 ms, q4 0.1 ms, gzip 0.2 ms. Quality choice matters more than format choice for loopback CPU.
- T5, INTAKE #482: 50,327 B HTML (8,690 brotli) and 68,409 B CSS (14,158 brotli) on the measured page; compressed quiet runs scored 85/85 vs 81 uncompressed quiet.

### Pitfalls

- Compress-then-range corruption. Removed by: range handling returns before any compression, and a test pins 206 identity. (Content-encoding over byte ranges of the identity body is a classic server bug; the edge can do what it likes, this server stays simple.)
- Brotli q11 CPU on the same host Lighthouse is benchmarking could worsen Q5 distortion. Removed by: quality 4 to 5, and the Q5 environment verdict catching what remains.
- Double-compression of the 404 body or tiny files wasting bytes. Removed by: compress 200s only and skip bodies under ~50 B, mirroring the documented edge minimums.
- `transferSize`-based recordings in finished-site-review fixtures shifting underfoot. Removed by: rerunning the capture suites listed above in the leaf and recapturing any fixture whose recorded sizes are asserted, rather than loosening assertions.
- Zstandard: the doc says the edge may answer zstd to supporting browsers. Chrome does support it in recent versions. Removed by: measuring with br is close enough (both are far from identity); adding a zstd path to a loopback test server is cost without a decision it could change. Named here so it is a decision.

### Question the fork does not ask

Should the gate assert, once per run, that it actually received `content-encoding` on the document (fail closed if the server regresses to identity)? A one-line check on the existing report's network records would stop #482's exact failure from silently returning. My view: yes, it belongs in the leaf, it is function not form, but the fork never raises who guards the measurement setup itself.

## Q5. What does the gate do when the machine is loaded?

### Pick

Use Lighthouse's own numeric signal. In `evaluatePage`, read `report.environment.benchmarkIndex`. Print it on every route line (`benchmark=<n>`). When a page scores below the floor and `benchmarkIndex <= 1000`, emit a distinct environment verdict instead of a floor verdict, e.g. `LIGHTHOUSE_ENV_SLOW_HOST:<route>:benchmark_index=<n>:score=<n>`, stop at that page (do not run the remaining pages into the same load), and exit non-zero. A passing score under a slow benchmark still passes: load only deflates scores, so a pass is conservative. `post-build-gate.md` gains the remedy row: environment verdict means rerun the gate on a quiet machine; it is not a page defect and no site edit follows from it; repeated environment verdicts on a quiet machine go to the operator (the host is below the gate's baseline class).

Reason: the signal is measured by the same browser run that produced the score, needs no OS load reading, no extra runs, and uses the vendor's own threshold for "this CPU can negatively affect your performance score".

Cost: one more verdict type for phase agents to route; the gate can never produce a floor verdict on a permanently slow host (correct: it also cannot produce a trustworthy one there).

Tests that prove it: `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` below-runner cases on the exported `evaluatePage` (the suite already allows synthetic reports below the runner): below-floor report with `benchmarkIndex` 800 yields the environment verdict and no `LIGHTHOUSE_FLOOR` line; below-floor with 4000 (the committed fixtures sit at 3983.5 and 4077, T2) still yields the floor line; passing score with 800 still passes; route line carries `benchmark=`. The suite's two-real-launches budget is untouched because all new cases are below the runner. The route-line regex in that suite must be updated for the new field. Run via `test:lighthouse-floor`.

Consumers affected: `post-build-gate.md` (verdict list, checklist line, remedy table) is the only reader of these codes outside the gate and its test; exit code stays non-zero so no automation that treats non-zero as "phase not done" changes behavior, only the reason string changes. The separate satellite audit (`test-audit-satellite-network/scripts/check-lighthouse.ts`, own `LIGHTHOUSE_FLOOR_FAILED` codes) is a different gate and untouched; whether it wants the same signal is its own chart.

Duplicate code this pick deletes: none; it prevents a home-grown load-average prober from being written. It does let the gate stop early, deleting wasted Lighthouse runs under load.

### Rejected

- Match the `runWarnings` slow-host string. Rejected: the warning is a localized ICU-formatted sentence; matching prose is function-over-form backwards. The numeric `environment.benchmarkIndex` is in the same report, in the type (`lhr.d.ts`: "The benchmark index number that indicates rough device class"), and the gate already reads `report.environment.hostUserAgent` from that object.
- Median of several runs. Rejected: 3 to 5x time and price across up to 5 pages per gate invocation, on a loaded machine that is slow already; under sustained load the median of distorted runs is still distorted. Lighthouse's variability guidance says to run multiple times before drawing conclusions about a change; it does not say medians remove client resource contention, which its table rates high impact and only partially mitigated by simulated throttling.
- Host load-average threshold. Rejected: not portable across core counts and containers, reads load at gate start rather than during the run, and duplicates a signal the browser run already measures directly.
- Record load evidence only, keep the floor verdict. Rejected: #482's harm is precisely that a 52 blocked the phase as a site defect. Evidence nobody routes on does not fix that.
- Auto-retry inside the gate until benchmark recovers. Rejected: unbounded waiting dressed as a gate; under sustained load it burns the same CPU it is waiting for. The phase reruns the whole gate when the machine is quiet, which is one line of remedy text.

### Evidence

- T1/T2, installed `node_modules/lighthouse` 12.8.2 (pinned in `package.json`), `core/gather/driver/environment.js`, read 2026-10-29: `SLOW_CPU_BENCHMARK_INDEX_THRESHOLD = 1000`; `getSlowHostCpuWarning` fires when `BenchmarkIndex` is at or below it; the warning text says a slower CPU "can negatively affect your performance score". Conditions on the warning: `channel === 'cli'`, throttling method `simulate` or `devtools`, and the default CPU slowdown multiplier. The gate runs the CLI with defaults today, so these hold.
- T2, same package, `core/runner.js` and `types/lhr/lhr.d.ts`: every report carries `environment.benchmarkIndex: number` and `runWarnings: string[]` regardless of warning conditions.
- T2, committed gate fixtures captured 2026-10-24 (`test/lighthouse-floor/pass-index.json`, `below-floor-index.json`): `benchmarkIndex` 3983.5 and 4077 on this machine class, so the 1000 threshold means roughly 4x slower than the machine the gate was tuned on.
- T1, `verify-lighthouse-floor.js`, 2026-10-29: `evaluatePage` reads score, LCP and render-blocking items only; `main` returns 1 on any below-floor page and prints `LIGHTHOUSE_FLOOR:...` as the defect line.
- T3, Lighthouse variability doc, https://github.com/GoogleChrome/lighthouse/blob/main/docs/variability.md , fetched 2026-10-29: "Run Lighthouse multiple times and beware of variability before drawing conclusions"; client resource contention rated high impact; simulated throttling only partially mitigates it.
- T5, INTAKE #482: same build 52/71/81 under gate conditions (load 12 to 20, TBT 450 to 2050 ms) vs 85 quiet and compressed.

### Pitfalls

- The threshold signals a slow device class, not proven transient load. A genuinely slow host gets environment verdicts forever. Removed by: the remedy row routing repeated quiet-machine environment verdicts to the operator, instead of an in-gate escape hatch that would re-admit untrusted scores.
- The benchmark runs before page load; a load spike that starts after it could still distort one run's TBT past the floor. Removed by: nothing fully; the benchmark is per-page (up to 5 samples per gate run), which narrows the window. Named honestly rather than papered over with loadavg.
- If the gate ever sets custom throttling (non-default CPU multiplier), Lighthouse stops emitting the warning and the 1000 threshold's meaning shifts, while `benchmarkIndex` keeps reporting. Removed by: a comment at the check tying the threshold to default throttling, mirroring `getSlowHostCpuWarning`'s own conditions; the test for the route line already pins `throttling=simulate`.
- Score-missing reports must keep their current verdict precedence. Removed by: environment check runs only in the below-floor branch, after the score-missing branch.

### Question the fork does not ask

What does the phase do on the second consecutive environment verdict: is there a bounded number of quiet-machine reruns before a human is asked, and who owns that count (blueprint, post-build-gate, or the operator's standing rules)? Without that number, an agent can loop reruns on a slow host indefinitely, which is the load problem wearing a different hat.

## Q6. How does this chart split into leaves?

### Pick

Two leaves, one per report, no dependency between them.

- Leaf 1 (#481, photo widths end to end): publisher candidates and map shape, `SectionImage.candidates` through image-prop-wiring and contracts, `OptimizedImage` local-string form, component-build rule, first-paint srcset catch plus its server dedup. Test list: `site-media-publisher.test.ts`, `test:image-prop-wiring`, `test:remote-image`, `test:sb-hero-first-paint`, plus unchanged `photo-intake-optimizer.test.ts`, `validate-photo-intake.test.ts`, `mockup-bundle.test.ts`, `site-dist-photos.test.ts` as no-break proof.
- Leaf 2 (#482, gate measures delivery): `static-http.mjs` compression, gate environment verdict and route-line benchmark, `post-build-gate.md` remedy rows. Test list: `static-http.test.ts`, the capture/measure suites named in Q4, `test:lighthouse-floor`.

Reason: each leaf is the smallest unit with an end-to-end proof. Candidates without emission and a catch prove nothing a user can feel; emission without candidates has nothing to emit. Compression and the environment verdict live in the same two files and one test suite; splitting them doubles gate-test churn. The two reports share no file after this split except none: leaf 1 touches `verify-first-paint.js`, leaf 2 touches `verify-lighthouse-floor.js` and `static-http.mjs`. First-paint only benefits from leaf 2's compression passively, whenever it lands.

Cost: leaf 1 is the bigger diff (5 surfaces). It stays reviewable because each surface change is small and the data flows in one direction: publisher → map → wiring → component → gate catch.

### Rejected

- One leaf for both reports. Rejected: two unrelated failure classes (bytes exist vs measurement lies) in one review; a problem in the gate work would hold the photo work hostage and vice versa.
- Four leaves (map widths / component emission / gate compression / gate environment). Rejected: the first two have no standalone done-criteria (a map with candidates nothing renders; a component form nothing feeds), and the last two edit the same `evaluatePage`/route-line/test files back to back. More leaves, more integration states, no extra proof.
- Sequencing leaf 1 after leaf 2 ("trust the gate first"). Rejected: leaf 1's proofs are publisher/first-paint tests, not floor scores; it does not need a trustworthy floor to land. They can run in parallel; the only shared neighbor is `static-http.mjs` via first-paint's new import in leaf 1, which is an import line, not an edit to the server.

### Evidence

- T1, INTAKE and fork Question, 2026-10-29: #481 and #482 name disjoint primary files except the gate area; fork Q6 itself expects no dependency.
- T1, file census from my reads above: leaf 1 set = `site-media-publisher.ts`, `image-prop-wiring.md`, `kit/contracts.md`, `pattern-optimized-image-template.astro`, `component-build.md`, `verify-first-paint.js`. Leaf 2 set = `static-http.mjs` (+ its `.d.mts` header if needed), `verify-lighthouse-floor.js`, `post-build-gate.md`. Empty intersection.
- T2, Carries: done-criteria are proven by leaf-own tests; `cheap` runs no hook or render-satellite tests, so each leaf's run list above is the proof, including the hooks tests under `.claude/hooks/tests/`.

### Pitfalls

- If leaf 1 lands first, first-paint serves through `serveStatic` before compression exists. Removed by: nothing needed; first-paint checks visibility, not bytes, and gains ranges/404 handling immediately.
- Two leaves both editing `post-build-gate.md` (leaf 1 only if first-paint's new code line is documented there). Removed by: leaf 1 documents `MEDIA_SRCSET_MISSING` wherever first-paint codes already live in that file in one line; a rebase collision there is a one-line merge, named here so it is not discovered mid-merge.
- The x5 map position (C, invalid-environment verdict) is inside leaf 2, not a third leaf. Removed by: keeping it there; splitting it out would strand the "gate measures delivery" story.

### Question the fork does not ask

Does the satellite network audit's separate Lighthouse gate (`test-audit-satellite-network`) get the same compression benefit automatically (it imports the same `serveStatic`, so yes for serving) and should its below-floor verdicts gain the same environment distinction in this chart or its own? Leaf 2 changes its measured numbers either way through the shared server; that side effect should be recorded in the leaf, not discovered by the next satellite run.

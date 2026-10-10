# Brief 5: spine stage 6 — B-F5 real built-output proof (leaf site-media-publisher, check.fix)

## 1. Goal

Repair B-F5 from `review-B.md`: extend the stage-6 test and fixture site to prove the brief's criteria 2 and 6 in real `dist` output, and make stage 6 pass under the new reference-closure semantics (B-F3 landed in `acc61b3a2` — bundle files only enter the map when a bundle text file references them, a video group binds them, an assignment declares them, or they carry a chrome/SEO basename `logo*|favicon*|og*`).

## 2. Acceptance criteria

1. `describe('stage 6: site media publish')` in `.claude/hooks/tests/media-intake-spine.test.ts` drives `map`, `publish`, `check`, and a real `astro build` — and the `dist` output proves:
   a. **criterion 2**: an image referenced **only** from the site's CSS (`url('/media/photos/…')` in a stylesheet the page imports) exists as bytes in `dist/` at the mapped url path and appears in the built CSS bundle.
   b. **criterion 6 (video)**: a `<video>` element with `poster` and `<track kind="captions">` renders mapped `/media/videos/<use_id>-<hash8>/` urls into `dist/index.html`, and the `.mp4`, `.webp` poster and `.vtt` caption files exist in `dist/` (assert byte-identity against the staged bundle members).
   c. **criterion 6 (offer)**: an offer-scoped run (`--offer-slug promo` on the same fixture) publishes under `public/offers/promo/media/` with `/offers/promo/media/…` urls, the offer data file under `src/offers/promo/data/` gets rewritten, `check --offer-slug promo` exits 0, and a built offer page (`src/pages/offers/promo/index.astro` fixture, rendered `dist/offers/promo/index.html`) contains an `/offers/promo/media/` url.
   d. **unreferenced exclusion (B-F3)**: one pool photo staged into the bundle but named by no page/CSS stays absent from `public/` and `dist/` (e.g. seed `fixtures/mockup-video`'s media tree, whose `bathroom-renovation` is referenced by pages — add one extra unreferenced pool entry to prove absence, or reference-check against the recorded pages).
2. The bundle must contain referencing surfaces: copy the delivery `pages/*.html` into `bundleDir` (the stage-5 test at `media-intake-spine.test.ts:1020-1090` shows the exact pattern) so `bundleReferences` sees them.
3. Use `fixtures/mockup-video/delivery/media/` as the spec-root media tree (it already carries `photo-map.json`, `video-map.json`, `video-uses.json`, managed photos+videos — the stage-5 `connected replay` test shows the seeding idiom: `copyDirContents(VIDEO_DELIVERY/media, specRoot/.spec/shared/business/media/)` then pre-place `assets/` files minus `provenance.recorded.json`, then `stageMockupBundle`).
4. `site-src` fixture site (`fixtures/media-intake/stage-6-site/`) gains: `src/styles/site.css` (imported from the page, carrying a `url('/media/photos/<…>')` for the CSS-only image), a `<video>` block bound to one video group's mapped urls, offer files (`src/offers/promo/data/pages/landing.json` with an identity value + `src/pages/offers/promo/index.astro` rendering it). Data-rewrite assertions must cover the new JSON values.
5. Assert dist **bytes**, not only HTML strings: read back `dist/media/videos/…/*.mp4`, the CSS bundle under `dist/_astro/`, and the offer page HTML; compare video bytes to the bundle member bytes.
6. The red-step test (`check goes red…`) must keep passing — its `runPublisher` may need `--offer-slug` handling or the restored-page flow updated for the new fixture.
7. All other stage-6 assertions stay meaningful; map-shape checks updated only where the closure changed outcomes.
8. `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` green end-to-end.

## 3. Read-first list

- `.claude/hooks/tests/media-intake-spine.test.ts` — stage-5 `connected replay` (:1018-1090) seeding idiom; stage-6 block (:1092-); `stageRecordedDelivery` (:756); `copyDirContents`/`copyInto` helpers; `VIDEO_DELIVERY`/`MOCKUP_DELIVERY` consts.
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `bundleReferences`, `CHROME_SEO_NAME`, `publishMedia`, `mapPathOf` offer default (`public/offers/<slug>/site-media-map.json`), `checkEmittedUrls` offer scoping.
- `.claude/hooks/tests/fixtures/media-intake/stage-6-site/` — current fixture (3 data/component files + astro.config.mjs + manifest.yaml).
- `.claude/hooks/tests/fixtures/mockup-video/delivery/` — media tree, assets, pages (they reference every video member + 3 photos + logo.svg).
- `.claude/hooks/tests/site-media-publisher.test.ts` — offer/lane test patterns, `makeBundle` `unreferenced` arg.

## 4. Interfaces

- Video delivery `video-map.json` uses are `bg-loop` (background), `intro-clip` (content, en captions), `silent-tour` (content, text_alternative). Pick `intro-clip` for the site `<video>` (has poster + captions).
- CSS-only image: reference it **only** from `src/styles/site.css`; to keep it in closure the bundle must reference it via a staged CSS file. Stage `assets/css/site.css` in the bundle (write a CSS file into `bundleDir/assets/css/` AFTER `stageMockupBundle` runs but it must be in provenance — instead, check `stageMockupBundle`'s recorded fixture handling: the stage-4 test computes asset entries for non-pool `assets/` files already on disk; read `mockup-bundle.ts` staging to see if arbitrary `assets/` files are carried into provenance. If it only stages pool files, put the CSS-only photo's reference inside a bundle page's inline `<style>` or `<link>` — simplest: an `<link href="assets/photos/x.webp">` inside a page head still counts as "referenced by bundle" while the site keeps it CSS-only. Decide by reading `stageMockupBundle` first; document the choice.)
- Offer lane: `--offer-slug promo` makes map default `public/offers/promo/site-media-map.json` and check scan `src/offers/promo/` only.

## 5. Do-not

- Do not edit `site-media-publisher.ts` or `mockup-bundle.ts` — mismatch-return if blocked.
- Do not weaken existing stage-6 assertions; extend them.
- Do not commit `public/` or `dist/` under the fixture — everything runs in tmpdirs.
- Reasons restated: the publisher is frozen repair output; committed build outputs pollute diffs.

## 6. Ordered steps

1. Read `stageMockupBundle` staging rules; decide the CSS-only reference mechanism (§4).
2. Extend `fixtures/media-intake/stage-6-site/` (site.css, video markup, offer page + offer data).
3. Rewrite stage-6 `describe` block: seed video media tree, stage bundle, copy pages, run map/publish/check + offer run + astro build + dist byte asserts + unreferenced-absence assert.
4. Run `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` until green.

Advisory size: ~4 files, under 60 turns.

## 7. Commands

`AKROGON_BASE=93951b58933ee704b2cac3b52a10f48e8ba7d1c4` then:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Targeted: `bun test ./.claude/hooks/tests/media-intake-spine.test.ts`

## 8. Done-when, evidence and report

- Spine file green including stage 6 with dist byte assertions.
- Report the closure mechanism chosen for the CSS-only image, files touched, test output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# BF5 — stage 6 real built-output proof (u5)

Commit: 2a255ad78 on detached HEAD (base acc61b3a2).

## CSS-only closure mechanism chosen

Per brief §4: staged `assets/css/site.css` inside the bundle **before**
`stageMockupBundle` runs. Staging binds arbitrary pre-existing `assets/`
files into provenance as `kind: 'asset'` (the same lane as logo.svg), so the
file is adapter-verified and, since `.css` is in `REF_SCAN_EXTS`, its
`url("../photos/home/hero-texture-58cbc651.webp")` resolves via
`bundleReferences`' relative-token scan and keeps the derivative in
closure. The site itself references the photo only from
`src/styles/site.css` (imported by index.astro). Rejected alternative (a
`<link>` inside a bundle page) because a page-carried ref would make the
image page-referenced, weakening criterion 2a's "CSS-only" claim.

## Extra pool entries

Added in the seeded tmpdir specRoot only (committed fixture media tree
untouched — stage 5 pins exact provenance against
`assets/provenance.recorded.json`). Sources reuse committed
`van-exterior.jpg` bytes so `outputRelPath` gives deterministic names;
`hero-texture` output is sharp-derived distinct bytes (1600px) so it can't
dedup onto the page-referenced van derivative; `dispatch-desk` reuses the
same webp bytes (it's filtered before dedup, so no collision matters).
`photo-map.json` entries pass `readFreshMap` currency. The pinned name is
guarded by an expect inside `stage6Bundle`.

## Changed files and reasons

- `.claude/hooks/tests/media-intake-spine.test.ts` — stage-6 describe
  rewritten: `stage6Bundle` helper (video media tree + 2 pool entries +
  assets + bundle css + pages), `runPublisher` gained optional offerSlug,
  red test reseeded, new assertions for css-only/video/offer/unreferenced.
- `fixtures/media-intake/stage-6-site/src/styles/site.css` — new; the
  CSS-only `url('/media/photos/home/hero-texture-58cbc651.webp')` literal.
- `.../src/pages/index.astro` — imports site.css, renders intro-clip video
  (poster/src/track) from rewritten data values.
- `.../src/data/pages/home.json` — added tourVideo/tourPoster/tourCaptions
  identity values (rewrite assertions now cover video members).
- `.../src/pages/offers/promo/index.astro` + `.../src/offers/promo/data/pages/landing.json`
  + `.../src/offers/promo/components/OfferHero.astro` — new offer lane:
  page renders the rewritten identity + offer-scoped `/offers/promo/media/brand/logo.svg`
  literal (proven only by `check --offer-slug promo`; base check skips
  `src/offers/`).
- `.../astro.config.mjs` — `build.inlineStylesheets: 'never'` so the
  imported css lands as a `dist/_astro/*.css` file instead of being inlined.

## Tests run

- `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` — 19 pass, 0 fail, 422 expects.
- `bun run hooks:typecheck` — clean.
- `bun install --frozen-lockfile` + `hooks:parity` + `contracts:verify` — ok
  (pre-existing warnings on test-audit-backlink-portfolio only).

## Known limitations

- intro-clip's poster is byte-identical to bg-loop's poster in the fixture,
  so the mapped poster url resolves to the bg-loop directory
  (`/media/videos/bg-loop-275504dd/bg-loop-0e4eb514.webp`). Assertions take
  member urls from the map and byte-check dist against staged bytes; the
  `<use_id>-<hash8>` dir shape is asserted on mp4/vtt.
- The offer page proves an `/offers/promo/media/` url in dist only via the
  rewritten data value + component literal; the offer page file itself is
  not scanned by `check --offer-slug` (it lives under src/pages, not
  src/offers — publisher semantics, frozen).
- The css-only fixture pin (hero-texture-58cbc651) would break loudly if the
  committed van-exterior.jpg bytes change; the guard expect explains why.

## Unverified criteria

None. Criteria 2a/2b/2c/1d are asserted against real dist bytes in one green
run: css bundle contains the url + photo bytes exist and equal staged bytes;
video poster/src/track render and member files match bundle bytes; offer
map/publish/check are offer-scoped and dist offer html carries the urls;
dispatch-desk is absent from map, public/, dist/, and dist html.

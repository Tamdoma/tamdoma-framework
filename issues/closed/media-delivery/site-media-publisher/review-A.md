# Review A — site-media-publisher (check.review)

Base: `93951b589` | Reviewed head: `e8177f14c` | Verdict: **fix**

## Evidence

- Reproduction runs (tmpdir sites, real CLI):
  - `check` on a site whose only extra is `url('/fonts/heading.woff2')` in `src/styles/app.css` → `SITE_MEDIA_URL_UNPROVEN:src/styles/app.css:/fonts/heading.woff2`, exit 1.
  - `map --offer-slug offer-a` writes `public/site-media-map.json` at the project root (not offer-scoped).
  - `check --offer-slug offer-a` on a site containing `<img src="/offers/offer-a/media/photos/bogus.webp">` in `src/offers/offer-a/components/Hero.astro` → exit 0, `[]`.
- `bun run hooks:selftest` at HEAD — 3481/3481 pass (full suite, includes spine stage 6).
- `bun run hooks:parity` 23/23; `bun run contracts:verify` ok; offer-scoping fixtures all pass.

## Fixes

### F1 — `check` flags non-media owned roots; every real site build fails Gate 1

- **Source**: a real `dev-build-astro` build. `phases/font-setup.md` emits `src: url('/fonts/…')` into `src/styles/app.css` (:112) and `<link rel="preload" href="/fonts/…">` (:148). `kit/pattern-layout-template.astro` carries the pre-existing `ogImage = '/og-image.jpg'` default (:38), copied into `src/layouts/` during component-build.
- **Consequence today**: any site with local fonts (the standard font-setup lane) fails the new Gate 1 URL check with `SITE_MEDIA_URL_UNPROVEN` — reproduced above on a real run. Every `require`/default build using fonts halts.
- **Criterion/gap**: criterion 9 (Gate 1 URL check) — the check is scoped to "local asset URL absent from the media map" but treats *all* site roots as media-owned; the publisher only owns `media/` (+ `offers/<slug>/media/`). Unproven classification must apply to literals in the media lanes (`/media/`, `media/`, `assets/`, `/images/`, offer-scoped `/offers/<slug>/media/`) and skip literals under other owned roots (`/fonts/`, `/og-image.*`, other `public/` lanes).

### F2 — offer-scoped `map` writes the shared `public/site-media-map.json` by default

- **Source**: a real two-offer build. `mapPathOf` ignores `input.offerSlug`; `map --offer-slug offer-a` lands at `public/site-media-map.json` — reproduced above. `site-media-map.md` says destinations scope but the map default is project-root.
- **Consequence today**: offer B's `map` overwrites offer A's committed map; the resulting file carries only `/offers/offer-b/` urls, so a shared-root `check` then fails offer A's pages. Offer isolation (`outside` assertion class in `run-fixtures.ts`) is violated by the default; the offer-scoping fixture had to emulate an offer-scoped path that the real default contradicts.
- **Criterion/gap**: criterion 3/offer scoping — default should be `public/offers/<slug>/site-media-map.json` when `offerSlug` is set.

### F3 — `check` under `--offer-slug` scans nothing that carries offer media urls

- **Source**: same offer build. `checkEmittedUrls` skips `rel.startsWith('src/offers/')` unconditionally — reproduced: bogus `/offers/offer-a/media/photos/bogus.webp` passes.
- **Consequence today**: Gate 1 for an offer build cannot catch an unproven offer media literal — the exact outcome criterion 9 names — because offer components live under `src/offers/<slug>/`.
- **Criterion/gap**: criterion 9 — with `offerSlug` bound, `check` must scan `src/offers/<slug>/` (and the offer map's urls), not skip offer sources entirely.

## Nits

- N1 `--map-path` non-default is exercised nowhere (unit tests cover the flag's absence only). Deferred: no failing path shown; promotion evidence = a failing alternate-map-path run.
- N2 Kit `ogImage` default `/og-image.jpg` post-contract points at a file nobody provisions; harmless only while F1 scopes it out of check. Deferred: promotion evidence = a real site emitting the default `<meta property="og:image">` at a 404.
- N3 Stage-6 red-step mutates a page literal, not a `src/data` JSON value (data values can't fail `check` since its scan surface is code files). Deviation documented in test; promotion evidence = a scenario needing data-rewrite red proof.
- N4 `video_groups` `use_id` sanitization could merge distinct use_ids into one folder stem; collision resolution at destination level covers bytes, so no consequence today.

## Doc surfaces checked

- `media-asset-integration.md`, `image-prop-wiring.md`, `fidelity-gate.md`, `site-media-map.md`, `site-media-publish.md`, `resolve-assets.md`, `media-manifest.md`, `input-resolution.md`, `skill-dependencies.yaml`, blueprints — claims match implementation (satellite `public/images/` wording is the documented lane split, kept).
- `ponytail:` ceiling comment — `site-media-publisher.ts` carries none; `check`'s literal-scan heuristic is documented in the report and test; acceptable under the module's stated contract.
- `learnings/LESSONS.md` — untouched; no lesson claims to verify.

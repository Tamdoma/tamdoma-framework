# Plan: photo-width-candidates

Synthesis from brief + locked design (Q1=1a publisher-derived candidates, Q2=2a kit component + first-paint guard, Q3=3a no new check, corrections C F1/F2/F3/F5). No debate. Serial-vs-parallel: three units with disjoint owned paths, no shared test resource, no ordering — one wave of three.

## Read-first

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `PlannedItem`, `collect`, `planMedia`, `publishMedia`, `resolveDestinations`, `SiteMediaEntry`/`SiteMediaFile`/`SiteMediaMap` shapes
- `.claude/hooks/tests/site-media-publisher.test.ts` — fixture helpers (`makeSpecRoot`, `makeBundle`, `makeManifest`), publish/copy assertions
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `applyPhotoWebpEncode` (q80/alphaQuality100), `rasterEncodeGate`, `MANAGED_PHOTOS_REL`, `PHOTO_MAP_REL`, `PhotoMap`
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (~L406–650) — the existing 640/1024 satellite candidate precedent (widths strictly below source, source stays last)
- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — remote/local forms to mirror for the `/media` form
- `.claude/skills/dev-build-astro/test/remote-image/{run.js,site/src/pages/index.astro}` — fixture page + dist-HTML assertion style
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — `READ_CANDIDATES`/`selectorFor`, `serveDist`, `MIME_TYPES`, `resolveFile` (all deleted/replaced), `loadRoute` non-2xx refusal
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, transform)` → `{ origin, port, requests, close }`; `resolveStaticFile`; 404→`404.html` status 404 (matches `loadRoute`'s non-2xx refusal); imports `integrations/lens/mockup-types.ts`
- `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` (~L20–30, 183) — precedent for `pathToFileURL` + dynamic import of `static-http.mjs` inside a CJS gate
- `.claude/skills/dev-build-astro/test/hero-first-paint/{run.js,site/}` — `makeDist`/`runGate` case pattern, fixture Astro site (astro 7.3.3)
- `.claude/skills/dev-build-astro/subroutines/phases/{image-prop-wiring,component-build,site-media-map,site-media-publish,post-build-gate}.md`, `kit/contracts.md`, `libraries/performance-checklist.md` — doc surfaces per criterion
- `.claude/skills/dev-build-astro/verification-gates.json` — `first-paint` gate entry (description line gets the new refusal)
- `learnings/LESSONS.md` — 2026-10-24 Test-Change single-line trailer; 2026-09-13 `bun test` needs `./` prefix

## Decisions

- **D1 — Candidates are PlannedItems that never become `entries` keys.** `PlannedItem` gains `candidateOf?: string` (the parent photo identity). After byte verification inside `collect` (bundle lane after the `hash !== file.derivative_hash` throw; pool lane after the recorded-hash throw; brand-lane assignments reuse their resolved item), each `kind === 'photo'` item probes `sharp(bytes).metadata()`, swaps width/height when `meta.orientation` is 5–8, and pushes a `candidateOf` item per `w ∈ [640, 1024]` with `w < photoWidth`: `rawUrlPath = <parent rawUrlPath stem>-<w>w.webp`, `ext = '.webp'`, `bytes = sharp(bytes).rotate().resize({ width: w })` then `applyPhotoWebpEncode` `.toBuffer()`, `hash`/`sourceHash` = sha256 of the encoded bytes, `identity = <parentIdentity>#<w>w`, same `source`/`revision`. `planMedia` skips `candidateOf` items in the `entries` loop and sets `entries[id].width`/`height` and `entries[id].candidates = urlOf-resolved `{ url, width }[]` sorted ascending (largest last), `candidates` omitted when empty. `resolveDestinations`, `files`, dedup, sweep and copy loops already handle them as ordinary items. A `.webp` candidate destination colliding with a different-bytes destination already fails `SITE_MEDIA_NAME_COLLISION` by the existing rule.
- **D2 — Photo probe failures are hard, one code.** Any `metadata()` or encode throw for a `kind === 'photo'` item throws `SITE_MEDIA_PHOTO_UNREADABLE:<identity> <detail>` during `collect` (so `map`, `publish` and the stale-map recompute all fail naming the identity). Brand/declared-logo encode keeps its existing `encodeBrandRaster` null-return (`catch → null`, byte cargo) — unchanged.
- **D3 — New map fields on `SiteMediaEntry`.** `width?: number`, `height?: number`, `candidates?: { url: string; width: number }[]` — optional so satellite-style consumers and old committed maps still typecheck/read. `SiteMediaFile` unchanged (`identity` carries the `#<w>w` suffix). `entries[].url` is the largest file, unchanged. Candidates are derived per winning destination item; an identity deduping onto another photo's destination inherits that destination's candidate list (byte-identical photos produce byte-identical lists).
- **D4 — `OptimizedImage` `/media` string form.** New props: `candidates?: { url: string; width: number }[]` and `phoneSrc?: string`. For a non-absolute string `src` (a URL parse throwing on `new URL(src)` — i.e. `/media/...` or `/offers/<slug>/media/...`), require `width`, `height` and `sizes` when `candidates` is present; emit `<img src={src} srcset={candidates.map(c => `${c.url} ${c.width}w`).join(', ')} sizes={sizes} width height alt loading fetchpriority decoding="async" class>` with the existing `loading`/`fetchpriority` rules. `phoneSrc` present → wrap that identical `<img>` in `<picture><source media="(max-width: 767px)" srcset={phoneSrc} /></picture>`; validate `phoneSrc` names one of `candidates[].url` else throw. `candidates` absent on a local string → plain `<img>` with the same attrs. Remote absolute-URL and ImageMetadata branches are untouched (same emitted HTML as base).
- **D5 — First-paint guard.** `verify-first-paint.js` serves dist via `serveStatic(distRoot, null)` imported dynamically from `_shared/libraries/static-http.mjs` (lighthouse-floor pattern, after the Playwright checks); `MIME_TYPES`, `resolveFile`, `serveDist`, `http` import are deleted. `serverHost` = `127.0.0.1:${server.port}`; `server.close()` → `await server.close()`. Map inventory: walk `distRoot` for `site-media-map.json` files (covers root and `offers/*/`), collect `entries` values where `kind === 'photo'` and `candidates` non-empty; an unparseable map is skipped (it is not a photo offer). `READ_CANDIDATES` additionally returns `imgs`: every `<img>` with `selector` (existing `selectorFor`), authored `src`, its `srcset` URLs, and enclosing `<picture>` `<source>` `srcset` URLs. After each `passB` first read: for every img whose `src` equals an entry's `url` (authored value, or its `pathname` when absolute), when none of `src`/`srcset`/picture-source URLs equal any `candidates[].url`, emit `FIRST_PAINT_CANDIDATE_MISSING:<route>:<viewport>:<selector>:<img src>` — dedup by `route|selector|src`. `currentSrc` and `sizes` are never read. `loadRoute` non-2xx refusal is preserved by `serveStatic`'s 404 status (no change needed — verified: `serveDist` served 404 for misses, `loadRoute` throws on `!response.ok()`; `serveStatic` serves `404.html` with status 404, same refusal).
- **D6 — Doc surfaces.** `image-prop-wiring.md` Step 5: SectionImage gains `width`, `height`, `candidates` copied verbatim from the resolved `site-media-map.json` entry (website/offer lanes only; satellite `image-manifest-v1` `/images/` staged paths keep the current shape). `kit/contracts.md` SectionImage type gains the three optional fields with the same copy rule, and the `image` alias carries them. `component-build.md` gains: every site-media-map-resolved SectionImage renders through the kit OptimizedImage `/media` form (both layers of a doubled hero included); `phoneSrc` only for full-bleed cover heroes under a scrim/gradient/overlay, chosen by the section component; no hero `<link rel="preload" as="image">` for such an image — `priority`/`fetchpriority` instead. `performance-checklist.md`: the `(max-width: 767px)` phone source is named the one exception to the painted-width `sizes` rule; the generic `Optimize hero image size (< 200KB for JPEG/WebP)` checklist row and `Images (hero) | < 200KB` budget row are deleted, leaving Rule 3 the one hero byte budget. `site-media-map.md`/`site-media-publish.md` state the candidate derivation, `<stem>-<w>w.webp` naming, `files`/`candidates`/`width`/`height` shape, and `SITE_MEDIA_PHOTO_UNREADABLE`. `post-build-gate.md` first-paint line gains `FIRST_PAINT_CANDIDATE_MISSING`. `verification-gates.json` first-paint `description` gains the same code.
- **D7 — No env, grants, model or live calls.** `akrogon status` `Missing:` lines: none; no credential named by the design.

## Criterion → proof map

**Criterion 1** — observation: after `publish`, `public/media/photos/` holds `<stem>-640w.webp`/`-1024w.webp` decodable at those widths, `entries[id]` carries `width`/`height`/`candidates` (largest last, `url` unchanged), `files` rows exist, no `#` identities in `entries`, width-boundary photos get subsets, reviewed-bundle and offer-scoped photos get candidates under their own roots, a tampered output fails before candidates write, undecodable bytes fail naming the identity. Command: `akrogon run-check --name smp -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`. Size: minutes. Rerun trigger: any edit to the publisher or its helpers; no model/outside stage.

**Criterion 2** — observation: `image-prop-wiring.md` Step 5 and `contracts.md` SectionImage state the copied `candidates`/`width`/`height` and the satellite exclusion. Proof: the doc text itself (read in implementation) plus criterion 4's `media-plain` refusal — a built page that drops the candidate list is refused; dropped dimensions are not gate-checked (the gate never reads `width`/`height` off the DOM). Command: doc read + criterion 4's command. Size: seconds (doc) / minutes (gate).

**Criterion 3** — observation: built `dist/index.html` of the remote-image fixture shows the `/media` `<img>` with `srcset` of every candidate + caller `sizes`, and the `phoneSrc` case a `<picture><source media="(max-width: 767px)">` around the same `<img>`; existing Shopify/Unsplash/local assertions unchanged (base-output equality). Command: `akrogon run-check --name remote-image -- bun run test:remote-image`. Size: minutes (real Astro build, proxied). Rerun trigger: component or fixture edit.

**Criterion 4** — observation: `FIRST_PAINT_CANDIDATE_MISSING:/media-plain:...` and `/offers/promo` failures; `/media-wired`, `/media-picture` pass; no-map dist passes; existing hidden/sentinel/external/zero-route cases keep verdicts; `verify-first-paint.js` no longer contains `node:http`/`MIME_TYPES`. Command: `akrogon run-check --name hero-first-paint -- bun run test:sb-hero-first-paint`. Size: minutes (fixture build + ~15 browser runs). Rerun trigger: gate or fixture edit.

**Criterion 5** — observation: `component-build.md` and `performance-checklist.md` state the rules in D6; exactly one hero byte budget row remains (Rule 3). Proof: doc text read in implementation; no runner exists for doc text (matches design's standing interpretation).

## Condition trace (decision → checkable condition)

| Criterion condition | Decision | Case or traced reason |
|---|---|---|
| C1: candidates only below photo width | D1 | `at1024`/`at640`/`small` case asserts exact candidate sets (red on base: no `candidates` field) |
| C1: tampered source fails before candidates | D1 | `tampered pool output` case asserts DERIVATIVE_MISSING with a candidate-bearing map committed (red on base via `candidates` assertion) |
| C1: undecodable verified bytes fail naming identity | D2 | `garbage` case expects `SITE_MEDIA_PHOTO_UNREADABLE:<identity>` (red on base: DERIVATIVE_MISSING only fires on hash mismatch, not garbage bytes) |
| C1: largest-last ordering + `url` unchanged | D1/D3 | `candidates` arrays asserted ordered `{640,1024}` and `entry.url` equals pre-change form (red on base) |
| C1: identity never an `entries` key | D1 | `key.includes('#')` loop (red on base via whole-case failure) |
| C1: offer root | D1 | offer-slug case asserts `/offers/promo/...` candidate urls + written files (red on base) |
| C1: logos/posters get none | D1 | `logo.svg`/`poster.webp`/`clip.mp4` `candidates === undefined` (red on base — fields never exist yet; absence pinned, case fails on the positive assertions beside it) |
| C3: every candidate + caller `sizes` | D4 | srcset string equality `640w, 1024w` + `sizes` assertion (red: build throws on `/media` string) |
| C3: picture exception | D4 | `MediaPhone` `<picture>` + `(max-width: 767px)` + one-candidate `srcset` (red: same build failure) |
| C3: existing forms unchanged | D4 | all pre-existing `check*` assertions rerun (green on base, pin the output contract) |
| C4: fail naming route+selector | D5 | `media-plain`/`media-offer-plain` marker assertions (red: gate exits 0) |
| C4: pass with component output | D5 | `media-wired`/`media-picture` cases (green on base — pass-side; their red evidence is the `media-plain` refusal of the same photo) |
| C4: no-map dist passes | D5 | `media-no-map` case (green on base — pass-side pin) |
| C4: never judges `sizes` | D5 | `media-plain` img carries `sizes` yet must still fail — `sizes` cannot satisfy "offered" (red: exits 0) |
| C4: existing cases keep verdicts | D5 | unchanged existing `cases` list + new serveStatic source check (red: `node:http`/`MIME_TYPES` still present) |

Deliberate-break evidence at implementation: D1's tamper-before-candidates ordering (move derivation before the hash check → tamper case red), D4's phoneSrc wrap (drop the `<source>` → `MediaPhone` red), D5's candidate check (skip evaluation → `media-plain` goes green).

## Waves

**Wave 1** (3 units, disjoint paths, no shared resources, no ordering):

- **U1 — Publisher + tests.** Owns: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`, `.claude/hooks/tests/site-media-publisher.test.ts`, `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`, `site-media-publish.md`. Criteria: 1. Verify: `bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`, plus `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` (consumer suite whose inputs are touched — publisher map/files shape).
- **U2 — Component + wiring/perf docs.** Owns: `kit/pattern-optimized-image-template.astro`, `test/remote-image/` (site page + run.js), `subroutines/phases/image-prop-wiring.md`, `subroutines/phases/component-build.md`, `kit/contracts.md`, `libraries/performance-checklist.md`. Criteria: 2, 3, 5 (component/checklist parts). Verify: `bun run test:remote-image`, `bun run test:image-prop-wiring` (fixture runner stays green — prepared-data boundary unchanged).
- **U3 — First-paint gate.** Owns: `scripts/verify-first-paint.js`, `test/hero-first-paint/` (fixture pages, public map/media files, run.js), `subroutines/phases/post-build-gate.md`, `.claude/skills/dev-build-astro/verification-gates.json`. Criteria: 4 (and criterion-5's one gate line). Verify: `bun run test:sb-hero-first-paint`.

## Docs affected

One line each, all inside the units above: `subroutines/phases/image-prop-wiring.md`, `kit/contracts.md`, `subroutines/phases/component-build.md`, `libraries/performance-checklist.md`, `subroutines/phases/site-media-map.md`, `subroutines/phases/site-media-publish.md`, `subroutines/phases/post-build-gate.md`, `verification-gates.json` (first-paint description). No agent doc (`.claude/agents/`) or other human doc is affected.

## Red output at planning

- `akrogon run-check --name smp-candidates-2 -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts` → `check smp-candidates-2: 1` at `implementation/check-smp-candidates-2-1793276787360-1689412.log`: 40 pass / 5 fail — the five new criterion-1 tests fail on `entry.width`/`candidates` absent and `computeMediaMap` resolving instead of throwing `SITE_MEDIA_PHOTO_UNREADABLE`.
- `akrogon run-check --name remote-image -- bun run test:remote-image` → `check remote-image: 1` at `implementation/check-remote-image-1793276508174-1538607.log`: fixture `astro build` fails with `OptimizedImage: remote src must be an absolute URL, got "/media/photos/hero.webp"` — the `/media` string form does not exist.
- `akrogon run-check --name hero-first-paint-2 -- bun run test:sb-hero-first-paint` → `check hero-first-paint-2: 1` at `implementation/check-hero-first-paint-2-1793276660313-1595706.log`: `[FAIL] gate case media-plain` and `media-offer-plain` (gate exits 0 — no candidate check) and `gate serves through static-http serveStatic` (gate still owns `node:http`/`MIME_TYPES`); all other cases including `media-wired`, `media-picture`, `media-no-map` and every pre-existing case pass.

Condition-case notes: `logos/posters get none` and `sizes never judged` ride inside cases that already fail on the positive assertions beside them (candidate fields never exist on base); `media-wired`/`media-picture`/`media-no-map` are pass-side pins, green on base by design — their red evidence is `media-plain`'s refusal of the same photo.

## Implementation notes

- 2026-10-29 (check.fix): `candidates` lists the derived renditions followed by the published file itself at its width — the complete responsive list, largest last, matching the satellite `site-dist.ts` srcset precedent (check.review B-F1). `entries[].url` unchanged; a photo with no smaller rendition keeps `candidates` omitted. The first-paint refusal still requires a strictly smaller candidate url (the largest member equals `entries[].url`, already in `img.src`, so it cannot satisfy the check).

## Open limitations (preserved)

- A photo between 641 and 1024 px gets only the 640w candidate — fine-grained widths were rejected in Q1.
- Dropped `width`/`height` on the wired SectionImage is not gate-checked (design F-correction scope).
- `media-intake-spine.test.ts` must stay green with candidate files present; it asserts `map.files`/`copied` by `toContain`, so no edit is expected — a failure there is a U1 defect to fix, not an allowance to weaken it.

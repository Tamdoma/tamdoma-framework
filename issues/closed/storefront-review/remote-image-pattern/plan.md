# Plan: remote-image-pattern

Slot A synthesis. Debate off (`debate: "no"`); built directly from brief and locked design.

## Baseline evidence

- Local image, unchanged component, real Astro 7.3.3 build (scratch, 38985e4 template): one 1600px webp rendition, **no srcset**, for both `priority` and lazy uses. Criterion 4's conditional resolves to "ships one size" → the local change proceeds.
- Remote string `src` through `<Image>` today: emitted as a bare `<img src>` passthrough (no srcset, no fetch, no error). `<Image>` cannot inject Shopify `?width=` candidates, so it is not the remote vehicle.
- Bun 1.4.3 fetch honors `HTTP_PROXY`/`HTTPS_PROXY`: a recording proxy saw `CONNECT cdn.shopify.com:443` for a real request. Build-time request instrumentation works.
- `widths` prop verified: `widths=[400,800,1200,1600]` on a 1600px source emits `400w 800w 1200w 1600w` descriptors with real per-width assets in dist.
- image-coverage reads only literal `<img src>` (image-slot-coverage INDEX.md:25,94); added `srcset`/`sizes` do not change its result. The remote form keeps a literal `src`, so it is judged under its own allowlist exactly like a raw `<img>`. No other repo reader parses `<img>` attributes (scan-helpers reads component-library image props, not emitted srcset).

## Decisions

- D1 — Shopify detection: `new URL(src)` parses; Shopify CDN iff `hostname === 'cdn.shopify.com'` OR `pathname.startsWith('/cdn/shop/')` (store-domain CDN form, e.g. `<store>/cdn/shop/files/`). Non-absolute strings throw a descriptive build error.
- D2 — Remote form emits a literal `<img>` computed in the component (src, srcset, sizes, width, height, loading, fetchpriority, decoding). Astro `<Image>` is kept for local sources only; authorizing a domain would make the build fetch, violating criterion 5.
- D3 — Remote candidate widths: fixed list `[400, 800, 1200, 1600, 2048]` (all within Shopify's 5760 ceiling; Shopify caps upscale at original size). `src` = the original URL with `width=` set to the caller's rendered `width`, so src-only browsers get the sized rendition.
- D4 — Candidate URLs: copy the source URL, `searchParams.set('width', candidate)`. Other params kept, existing `width` replaced, never two width params (design B).
- D5 — Placement props unchanged: `priority` → `loading="eager"` + `fetchpriority="high"`; otherwise `loading="lazy"`, no fetchpriority. `sizes` optional, emitted verbatim when given; remote emits no `sizes` attribute when absent (no fabricated accuracy). Caller `width`/`height` are required for remote (brief: explicit dimensions).
- D6 — Local candidates via explicit `widths` (not `layout`): `widths = dedupe(sort([400, 800, 1200, imageWidth, imageWidth*2].filter(w => w <= src.width)))` where `imageWidth = width ?? src.width`. `layout="constrained"` rejected: it adds `data-astro-image*` attributes, computes its own `sizes`, and defaults `fit`/`position`. `sizes` prop behavior unchanged.
- D7 — Props: `src: ImageMetadata | string`; `alt` required; `width`, `height` optional for local (default to source), required for remote.
- D8 — Criterion 5 instrumentation: the fixture build runs with `HTTP(S)_PROXY` → a local recording proxy that logs `CONNECT`/request lines and refuses with 502; zero log entries required. `ASTRO_TELEMETRY_DISABLED=1` keeps the zero-attempt assertion deterministic. Not "unreachable host": attempts are recorded, so a failed fetch cannot hide.
- D9 — Criterion 3 live request lives in the same `run.js`, gated by `REMOTE_IMAGE_LIVE=1` (package script `test:remote-image:live`), so `framework:verify` never depends on the network. Requests a real emitted `400w` candidate anonymously; measures with the fixture's pinned `sharp@0.35.5`; prints {url, status, contentType, measured}.
- D10 — Criterion 6 asserted in `run.js` against the fixture copy of performance-checklist.md: remote-images section uses `<OptimizedImage>` with a URL `src` and contains no raw remote `<img>`.
- D11 — `test:remote-image` registered in package.json and appended to `framework:verify:rest-b` (after `test:lead-trigger`, before `test:version-migration`); `test:remote-image:live` stays out of verify chains.
- D12 — Shopify test URL is the proven anonymous `cdn.shopify.com/mock-shop-production-media/…` demo-store URL (readiness.yaml proof), so the live step fetches an emitted candidate for real.

## Interfaces

- `OptimizedImage` props (unchanged callers keep working): `src: ImageMetadata | string`, `alt: string`, `priority?: boolean`, `sizes?: string`, `class?: string`, `width?: number`, `height?: number`.
- Emitted remote `<img>`: `src` (original URL, width=rendered), `srcset` (width candidates for Shopify URLs only), `sizes`, `width`, `height`, `loading`, `fetchpriority`, `decoding="async"`, `class`.
- Fixture page `test/remote-image/site/src/pages/index.astro` exercises: Shopify plain / Shopify with `v`+`format` params / Shopify pre-carrying `width` / Shopify priority / non-CDN remote / local imported image.
- `run.js` env: `FIXTURE_INSTALL_HELPER` (meta-run override, mpa pattern), `REMOTE_IMAGE_LIVE=1`.

## File checklist

- `kit/pattern-optimized-image-template.astro` — remote branch + local widths + doc comment (U1).
- `libraries/performance-checklist.md` — replace raw remote `<img>` example (~line 322) with the remote form incl. Shopify srcset example (U2).
- `kit/README.md` — optimized-image section gains remote form + prop note (U2).
- `test/remote-image/` + `package.json` scripts — committed test-first (done, commit 0491dd9c6).

### Waves

Every unit lands in disjoint paths but U2's checklist assertion only passes once U1 exists, and both are small single-file edits — the run is **serial-solo**: A implements the plan itself, no workers.

1. U1: `kit/pattern-optimized-image-template.astro` — `bun run test:remote-image` green except checklist assertions.
2. U2: `libraries/performance-checklist.md` + `kit/README.md` — `bun run test:remote-image` fully green; `bun run test:remote-image:live` green with live record printed.

### Docs

Affected human docs: `kit/README.md` (remote form), `libraries/performance-checklist.md` (remote example), component doc comment (usage notes 1/6). No agent doc (`SKILL.md`, `contracts.md`, `quickref.md`) mentions OptimizedImage src rules — verified by grep; no agent doc affected.

## Verification

| criterion | observation proving it | boundary | before → after | failure caught | command | size | rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 | `Shopify*` imgs in dist: srcset `width=` params equal each `w` descriptor, other params kept, pre-existing `width` replaced once, sizes/width/height/loading/fetchpriority asserted | built HTML | 11 FAIL → PASS | Shopify images shipping full-size on phones | `bun run test:remote-image` | minutes | component or fixture change |
| 2 | `Unsplash` img: bare original `src`, no srcset, width/height | built HTML | PASS→PASS (kept green) | blind `?width=` append to arbitrary hosts | `bun run test:remote-image` | minutes | component change |
| 3 | live fetch of emitted `400w` candidate: 200, `image/*`, measured 400px wide | real anonymous HTTPS request | exits before fetch (no candidate) → PASS with JSON record | emitted URLs the CDN rejects | `bun run test:remote-image:live` | minutes | after U1 lands, before finish |
| 4 | `Local` img: ≥2 `w` descriptors, every candidate file exists in dist | built HTML + dist files | FAIL (no srcset) → PASS | local images stuck at one size | `bun run test:remote-image` | minutes | component change |
| 5 | proxy log empty during build | OS socket boundary | PASS→PASS under instrumented run | build-time image download sneaking in | `bun run test:remote-image` | minutes | component change |
| 6 | checklist section assertions in run.js | doc text | 2 FAIL → PASS | raw `<img>` guidance surviving | `bun run test:remote-image` | seconds | doc change |

`checks.cheap` also runs (`bun run framework:verify:cheap`); merge_checks are owned by the merge gate, not this leaf.

## Red evidence recorded (commit 0491dd9c6)

`akrogon run-check --name remote-image-red -- node .claude/skills/dev-build-astro/test/remote-image/run.js` → 14 failures, cited log `implementation/check-remote-image-red-1792167701135-3484350.log`:
`Shopify: srcset emitted`, `Shopify: src width equals rendered width 800`, `ShopifyWithParams: srcset emitted`, `ShopifyWithParams: src width equals rendered width 600`, `ShopifyPreWidth: srcset emitted`, `ShopifyPreWidth: src width equals rendered width 500 (got 900)`, `ShopifyLcp: srcset emitted`, `ShopifyLcp: src width equals rendered width 1200`, `Local: srcset with >=2 w descriptors`, `checklist: remote example uses OptimizedImage`, `checklist: no raw remote <img> example remains`, plus the per-case `src carries exactly one width param` failures. All 25 non-srcset assertions (sizes, dims, loading, priority, unsplash, local src, zero proxy log) already pass — the harness isolates the missing behavior.

`akrogon run-check --name remote-image-live-red -- env REMOTE_IMAGE_LIVE=1 node ...` → exits at the same 14 assertions before the live fetch (no candidate emitted yet), cited log `implementation/check-remote-image-live-red-1792167706026-3484784.log`. Criterion 3's proof machinery exists; it is red only because the product is.

## Notes for review

- Brief says "no provider registry" — D1's two-rule host/path check is the whole provider table, kept inline per design.
- `image.domains` stays unset in `pattern-astro-config-template.mjs` (design: authorizing one would make the build fetch).
- EmDash wrapper untouched; image-coverage scope untouched.

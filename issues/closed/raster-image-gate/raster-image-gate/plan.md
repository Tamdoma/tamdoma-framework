# Plan: raster-image-gate

Pass A synthesis, 2026-11-08. Design D1–D4 stand; the brief adds no conflict. Open-plan items resolved under D5–D7 below.

## Read-first paths

- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — call site (blocking set, Check 28 ends the list today), `--self-test-*` entry table, per-check `{ok, files|findings, message}` convention.
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `parseDistRoot`/`assertDistRoot`; `.build-origin.json` is the map for `base`.
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` — `walkFilesCached` for `dist/**/*.html`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` — `checkFontDeliveryEvidence(projectPath, distRoot, {offerSlug})`, the bound-run signature precedent.
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — `listSiteMediaMaps(distRoot)` + `readMediaPhotos(distRoot)` precedent: shipped maps read from dist, `srcset` split on `,` then whitespace, `closest('picture')`.
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `site-media-map-v1`: `entries[].url`, `entries[].candidates[].url`; offer slug writes `public/offers/<slug>/site-media-map.json` + `offers/<slug>/media/` destinations.
- `.claude/skills/dev-build-astro/scripts/fixtures/font-delivery/` + `runFontDeliverySelfTest` — fixture shape: `.build-published.json` + `dist/.build-origin.json`, tmp-copy at runtime, kit `.cjs` helpers copied in.
- `.claude/skills/dev-build-astro/test/helper-loading-fixtures/current/astro.config.mjs` — the all-green config (satisfies checks 26–28 when the four kit `.cjs` files are copied).
- `.claude/skills/dev-build-astro/SKILL.md` (Prohibited Operations table ~L482), `libraries/prohibitions.md` (Prohibition 0), `verification-gates.json` (`architecture-compliance`).
- `node_modules/node-html-parser` — already a dependency; `verify-sitemap.js` requires it (answers open question 1).

## Decisions

- D1 (owner): new module `scripts/lib/architecture/raster-image-check.js` exporting `checkRasterImages(projectPath, distRoot, { offerSlug }) -> { ok, files, message }`, called as blocking Check 29 at the end of `main()`; runs unconditionally — no flag gates it (c4). Summary failure line added with the other checks.
- D2 (rule, verbatim from design): every `<img src>`, `<img srcset>`, `<picture><source srcset>` URL in `dist/**/*.html`, resolved below, that ends in png/jpg/jpeg/webp/avif/gif passes only when (a) it is a `url` or `candidates[].url` of a published `site-media-map.json` in the bound map set, or (b) a build-emitted file: exists in dist, no file at the same path under `<project>/public/`, format webp/avif. SVG and non-same-site URLs are outside the check. Each finding carries page, URL and the fix (render through OptimizedImage/Astro Image or the site-media pipeline); the two branches get distinct codes so the reason is legible: `RASTER_IMAGE_PUBLIC_UNMAPPED` vs `RASTER_IMAGE_EMITTED_UNMAPPED`.
- D3 (docs): SKILL.md Prohibited Operations row, `libraries/prohibitions.md` Prohibition 0 and the `architecture-compliance` description in `verification-gates.json` reworded to the D2 output rule; "without explicit width/height" wording dropped; no width/height check claimed anywhere.
- D4 (proof): `runRasterGateSelfTest` wired as `--self-test-raster-gate` like `runFontDeliverySelfTest`; `test:sb-arch-raster-gate` package script inside `test:sb-arch-selftests`. Real CLI via `spawnSync(process.execPath)` on tmp copies of `scripts/fixtures/raster-gate/` (committed, f41b6c555c).
- D5 (open-question answers):
  - Parser: `node-html-parser` (already required by `verify-sitemap.js`); `root.querySelectorAll('img')` for `src`/`srcset`, `root.querySelectorAll('picture source')` for `<source srcset>`. `srcset` candidates split on `,` then first whitespace token (same as `verify-first-paint.js`); `closest('picture')` not needed with the `picture source` selector.
  - Bound offer map path: `dist/offers/<slug>/site-media-map.json` (the built copy of `public/offers/<slug>/site-media-map.json`). Map set = `dist/site-media-map.json` always, plus the bound offer map when `offerSlug` is set. Root + bound offer union covers real offer builds whose shared brand assets stay in the root map. Sibling-offer maps are never read.
  - `base`: `origin.base` from `dist/.build-origin.json`; normalize to leading+trailing `/`; URLs and map paths both match with the base stripped when present and without it (bare `/media/…` refs under a non-root base still resolve against the map).
  - Same-site test: `new URL(ref, 'http://g'+routePath)`; `url.host === 'g'` same-site, else skipped. Root-relative and route-relative refs covered; `//host` scheme-relative goes remote.
- D6 (finding shape): `{file: <dist-rel html>, line, detail: "RASTER_IMAGE_<code>: <page route> <url> — <reason>. Fix: render through OptimizedImage/Astro Image or the site-media pipeline"}` appended to `check.files` so the existing per-violation printer names page, URL and fix without a new report path.
- D7 (fail-closed edges): a `site-media-map.json` that exists in the bound set but cannot be parsed yields `ok:false` with a `RASTER_MAP_UNREADABLE` finding (a shipped-unreadable map is worse than a missing one); a missing bound-offer map is an empty offer inventory, not an error — offer rasters then fail as unmapped, which is the desired verdict.

## Interfaces

- `checkRasterImages(projectPath, distRoot, { offerSlug } = {})` → `{ ok: boolean, files: {file,line,detail}[], message: string }` (files doubles as findings; message `[PASS]`/`[FAIL]`-safe summary).
- Consumes: `dist/**/*.html`, `dist/site-media-map.json`, `dist/offers/<offerSlug>/site-media-map.json`, `dist/.build-origin.json` (`base`), `<project>/public/**` (existence probe only).
- Called from `verify-astro-architecture.js` `main()` with the already-asserted `distRoot` and parsed `offerSlug`.
- `--self-test-raster-gate` → `runRasterGateSelfTest()` in the self-test table; `test:sb-arch-raster-gate` package script inside `test:sb-arch-selftests` (committed).

## Waves

Every wave holds exactly one unit — serial-solo: A implements the plan itself, no workers.

- Wave 1 / U1: the check module, its Check 29 call + summary line + `--self-test-raster-gate` wiring in `verify-astro-architecture.js`, the three doc edits. Owns: `scripts/lib/architecture/raster-image-check.js` (new), `scripts/verify-astro-architecture.js`, `SKILL.md`, `libraries/prohibitions.md`, `verification-gates.json`. Fixtures + `package.json` already committed as the test pass.

Doc checklist (affected agent/human docs): `.claude/skills/dev-build-astro/SKILL.md` Prohibited Operations row; `.claude/skills/dev-build-astro/libraries/prohibitions.md` Prohibition 0; `.claude/skills/dev-build-astro/verification-gates.json` architecture-compliance description; `scripts/verify-astro-architecture.js` header check-list comment. No other doc affected.

## Done-criterion proofs

Test command for all criteria: `akrogon run-check --name raster-gate-selftest -- bun run test:sb-arch-raster-gate` (≈seconds). Intended-red recorded: `check raster-gate-selftest: 1 .../check-raster-gate-selftest-1794157854007-2479489.log` — `DIST_ROOT_MISSING` because `--self-test-raster-gate` is unregistered before the module lands; every case below is a self-test `[FAIL]` before product code.

Rerun trigger for all: a change to the check module, the verifier call site, `dist-dir.js`, the map schema, or `node-html-parser` (model-facing inputs: none — no paid/live stage; recording: the run-check capture log; consumers replay: `test:sb-arch-selftests` inside `framework:verify:rest-c`).

- C1 (six fail shapes, each naming page/URL/fix): `project` fixture + runtime-written `dist/violations/index.html`; spawn `node verify-astro-architecture.js <tmp> --dist-root <tmp>/dist` → exit≠0 and all six URLs present in Check 29 output while no clean URL appears. Cases: `public` PNG in `<img src>` (`/images/hero.png`); PNG in `<img srcset>` (`/images/responsive.png` sibling to a map webp candidate — catches "any-good-candidate" shortcuts); `public` PNG in `<picture><source srcset>` (`/images/legacy.png`); PNG under `public/_astro/` (`/_astro/legacy.png`); emitted unprocessed `/_astro/responsive.jpg` and `/_astro/card.png`; unmapped wrapper string `/images/unmapped.webp` (public webp, no map entry). Boundary: real CLI over real fixture dist. Product failure it catches: raw public rasters and unprocessed /_astro imports shipping. Red evidence: same run, exit 1 pre-product (DIST_ROOT_MISSING).
- C2 (pass shapes): same `project` fixture unchanged → exit 0 in normal mode. Cases: emitted `/_astro/card.webp`; map-kept `/media/brand/logo.png` (public copy exists — proves map wins over the public test, i.e. order: map → emitted → public fails); map webp candidates `hero-640w/1024w.webp`; map URL carrying query (`/images/og-banner.png?v=2`); map URL under non-root base (runtime patch: `dist/.build-origin.json` `base:'/shop/'` + page src `/shop/media/brand/logo.png` → still exit 0; the same src without the patch fails, proving the strip is load-bearing); SVG; remote Shopify jpg. Deliberate-break clause: dropping the map lookup turns the map-logo case red.
- C3 (bound/unbound): `offer-bound` fixture — spawn with `--offer-slug offer-a` → exit 0 (root-map logo + offer-map raster); spawn same tree without the flag → exit≠0 finding `/offers/offer-a/media/photos/offer-hero.webp`. Proves the bound offer map is honored only in bound runs.
- C4 (fails in normal and strict, no skip flag): the C1 violating run is executed three ways — normal, `--strict`, and `--skip-render-report-check` — all must exit≠0 with the finding; C2's clean run under `--strict` exits 0 (proving the finding, not mode, decides).
- C5 (docs): `runRasterGateSelfTest` asserts token claims against the three live files (precedent: `runMarkdownFieldSelfTest` reads `content-rendering-helpers.md`): SKILL.md contains `built HTML` + `site-media-map.json`; `prohibitions.md` Prohibition 0 contains `site-media-map.json` and does not contain `without explicit width/height`; `verification-gates.json` architecture-compliance description contains `raster` and `site-media-map`. None asserts a width/height check.

## Condition trace (decision → criterion conditions)

- Map-vs-public order (D2a vs the public test): a `public` raster present in the map must pass (logo); a `public` raster absent must fail — both exercised in one run, so a branch swap is caught. Case: C2 logo + C1 hero.png in the same fixture run.
- Emitted triple condition (exists-in-dist ∧ no-public-copy ∧ webp|avif): `/images/unmapped.webp` violates "no public copy" and fails despite webp — a missing public probe cannot pass it; `/_astro/card.png` violates the format clause — a format-blind emitted branch fails it. Traced: a referenced `/_astro/*.webp` absent from dist would silently fail rather than pass — acceptable, the emitted clause is meant to hold for real emitted files.
- srcset scanning: PNG-in-srcset (C1) is the only case that reaches `<img srcset>` and `<source srcset>`; an impl reading `src` only is caught.
- Strip order: query stripped before base and extension tests (`og-banner.png?v=2`); base stripped before map matching (`/shop/` variant). A URL outside base prefix is checked as-authored (traced: no criterion requires base-rejection).
- Map set scope: bound run reads root ∪ `dist/offers/<slug>`; unbound reads root only. `svg`/`remote` excluded upstream of raster classification (extension test happens only on the same-site stripped path).
- srcset candidate dedup: identical URL appearing twice reports once per page (implementation dedups page+url); no criterion requires dedup, it only bounds noise.
- Credentials: design names none; `akrogon status raster-image-gate` shows no `Missing:` lines.

## Red proof recorded

- `bun run test:sb-arch-raster-gate` → exit 1, `DIST_ROOT_MISSING: no --dist-root supplied` — flag unregistered, i.e. the whole check+self-test absent. Log: `implementation/check-raster-gate-selftest-1794157854007-2479489.log` (run-check `raster-gate-selftest: 1`).
- Per-criterion red inside the self-test is structural: every asserted case is `[FAIL]` until Check 29 exists; the C2/C3 pass assertions (`status === 0`) fail even against a Check 29 that flags nothing, because the clean run requires a working map read + emitted branch (deliberate-break sensitivity: dropping the map lookup re-reddens the logo case).

## Implementation notes

- 2026-11-08 check.repair: resolve percent-encoded filenames to published map/filesystem paths (A-F1) and identify same-site absolute URLs using the recorded build site (B-F1), as required by brief What and design D2's rule covering every URL resolving to a same-site raster file.

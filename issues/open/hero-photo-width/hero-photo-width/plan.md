# Plan: hero-photo-width

Slot A plan.synthesis. Bound satellite photo display to the source size: every
`photoImg` `<img>` carries `max-width: min(100%, <W>px); max-height: <H>px`
inline and `sizes` states the same bound; ships as frozen renderer 1.18.1.

## Conflicts and limits

- No brief/design disagreement found; the locked Q1 scope stands.
- Stated costs kept verbatim from the design: `object-fit: cover` on a tall box
  can still enlarge a smaller srcset candidate (box bound is on the element,
  the file bound is recorded via `currentSrc`); `min-width` or `!important`
  design CSS defeats the inline declaration; 2x-DPR softness and narrow-slot
  over-download stay; section-background photos and the 1600 intake cap are
  out of scope.
- Existing `bun test` runner semantics kept: `./`-prefixed paths, `--timeout`.

## Decisions

- D1 (design, locked): `photoImg` (`scripts/render-page.ts:225`) emits
  ` style="max-width: min(100%, <W>px); max-height: <H>px"` on every photo
  `<img>` (hero-image, hero-background, inline), `<W>`/``<H>` from
  `photo.width`/`photo.height`, for every `photo.srcset` state including none.
- D2 (design, locked): `sizes` stays emitted only where `srcset` exists and
  becomes eager `(min-width: <W>px) <W>px, 100vw`, lazy
  `auto, (min-width: <W>px) <W>px, 100vw`.
- D3 (open question, decided): `RENDERER_VERSION` bumps to `1.18.1`. The
  emission-tweak precedent is patch (srcset shipped as 1.12.1, menu/photo
  changes as 1.13.1); freeze runs `scripts/freeze-renderer.ts`, which writes
  `renderers/1.18.1/` and records
  `test/fixtures/renderer-expectations/1.18.1.json`.
- D4 (open question, decided): the criterion-1 fixture is the committed
  `homepage-chain/site-packages/site-1` copied per test into the seeded
  site-1's `05-design-system/site-design` (the `site-dist-photos.test.ts` /
  `menu-photo-release.test.ts` pattern), with the stretch rules appended to
  its `site.css` copy — the committed package is untouched. Appended:
  `.photo-hero { height: 1200px }` and
  `.photo-hero img { width: 100%; height: 100%; object-fit: cover }`.
  Photo: committed `test/fixtures/photos/large-1600.jpg` (1599x1066) as
  `placement: hero-image, target: hero`.
- D5: criterion-2 property reading — a tag's `sizes` holds its bound when the
  largest px-valued slot (media conditions stripped) equals the tag's `width`
  attribute; lazy tags additionally start `sizes="auto,`. Implemented in
  `site-dist-photos.test.ts` on the rendered `<img>` strings.
- D6: the brief/design `photoImg` line refs (225-253) land inside the current
  file at `scripts/render-page.ts:225-253` — line numbers confirmed.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `photoImg`,
  `bodyWithPhotos`.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:385-391` —
  `heroFigures` wraps `photoImg` in `<figure class="photo-hero">`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts:821-995` —
  `SRCSET_WIDTHS`, derivative build, `srcset` on `PlacedPhoto`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:91` —
  `RENDERER_VERSION`.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze,
  closure, expectations recording; halts on an existing `render.js`.
- `.claude/skills/dev-render-satellite/templates/styles.ts:129` — base
  `img { max-width: 100%; height: auto }` the inline `min(100%, …)` keeps.
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts`,
  `test/photo-display-bound.test.ts`, `test/package-freeze.test.ts`,
  `test/record-expectations.ts`, `test/fixture-ctx.ts`,
  `test/fixtures/photos/large-1600.jpg`.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs`
  (`launchTestBrowser`), `.claude/skills/_shared/libraries/static-http.mjs`
  (`serveStatic`).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/`.
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` —
  `Test-Change` trailers: one line per touched test/fixture path.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test`
  needs `./`-prefixed paths.

## Needed interfaces

Unchanged signatures: `photoImg(photo: PlacedPhoto, extraClass)` consumes
`photo.width`, `photo.height`, `photo.loading`, `photo.srcset`.
Consumed: `renderSiteDist`, `RENDERER_VERSION`, `fixture-ctx`
(`makeRunRoot`, `linkOrSandboxClaude`, `buildFixtureSites`, `siteRootOf`,
`copyTree`, `readJson`, `writeJson`, `sha256`, `writeHomeDisplay`,
`fixtureSiteUrl`), `launchTestBrowser(chromium)`, `serveStatic(distDir, null)`,
`freeze-renderer.ts` CLI, `git diff --stat <base> -- renderers/`.

## Waves

Every wave holds one unit (dependency chain) → serial-solo: A implements the
plan itself, no workers.

- W1 U1 — tests. Owns `test/photo-display-bound.test.ts` (new) and the
  `sizes` pin rewrite + docstring in `test/site-dist-photos.test.ts`.
  Shared test resource: site-1 fixture seed, committed package copy,
  `launchTestBrowser` Chromium. Landed prerequisites: none.
  Done: committed on the leaf branch before product code with `Test-Change`
  trailers (commit e699071ffd).
- W2 U2 — emission. Owns `scripts/render-page.ts` `photoImg` only (D1, D2).
  Prerequisites: U1 (tests exist to prove it). Product-change unit.
- W3 U3 — release. Owns `RENDERER_VERSION` in `scripts/render-sites.ts`,
  `renderers/1.18.1/` + `test/fixtures/renderer-expectations/1.18.1.json`
  (both produced by `scripts/freeze-renderer.ts`), and the `New sites use`
  line in `SKILL.md`. Prerequisites: U2 landed (the bundle must carry the
  bound emission; freeze halts while `RENDERER_VERSION` is unbumped).

Doc line: `.claude/skills/dev-render-satellite/SKILL.md` — `New sites use`
1.18.0 → 1.18.1 (the only md matching `New sites use|1.18.0`). No agent doc
or other doc is affected.

## Criterion proofs

### Criterion 1 — photo box bounded by the source

- Observation: `.photo-hero img` `getBoundingClientRect()` in Chromium vs the
  emitted `width`/`height` attributes (the original in CSS px) at 1920x1000
  and vs the viewport at 360x800; the selected file's `currentSrc` URL, its
  real intrinsic size (fresh `Image()` — `img.naturalWidth` is
  density-corrected under srcset) and the rect are printed.
- Product failure caught: the design stretches the hero to the container
  (1824px box from a 1599px source, the #632 softness), plus the tall-box
  height stretch.
- Test: `test/photo-display-bound.test.ts`.
- Proof command:
  `akrogon run-check --name crit1 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/photo-display-bound.test.ts`
- Size: minutes (fixture build ~1 min plus two Chromium legs).
- Rerun trigger: `photoImg`, `heroFigures`, package stylesheet pipeline or
  `templates/styles.ts` img rule changes; new browser runtime.
- Conditions on D1 and their cases (each shown red at planning by a
  temporary edit, discarded):
  - box ≤ source width: base run — `check crit1-box-red2: 1` fails
    `Expected: <= 1599, Received: 1824` (`check-crit1-box-red2-…-1365934.log`).
  - box ≤ source height: temp `style="max-width: min(100%, 1599px)"` (no
    max-height) — `check crit1-height-red: 1` fails `<= 1066, Received: 1200`
    while the width assertion passes (`check-crit1-height-red-…-1447172.log`).
  - box ≤ 360 viewport: traced — the decision only adds `max-*` clamps, so it
    cannot widen the box; the `min-width: 2000px` demonstration
    (`check crit1-narrow-red2: 1`, `<= 360, Received: 2000`) proves the
    assertion is not vacuous (`check-crit1-narrow-red2-…-1493924.log`).

### Criterion 2 — `sizes` states the bound

- Observation: largest px-valued `sizes` slot of each srcset-bearing eager
  and lazy photo `<img>` in rendered output equals its `width` attribute;
  lazy tags carry `auto` first. Replaces the literal pins.
- Product failure caught: `sizes` drifted from the emitted width (browser
  would fetch the wrong candidate under the new bound).
- Test: `test/site-dist-photos.test.ts` `responsive photo srcset` test,
  `largestPxSlot`/`widthAttr` helpers.
- Proof command:
  `akrogon run-check --name crit2 -- bun test --timeout=60000 ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts`
- Size: seconds.
- Rerun trigger: `photoImg` `sizes`/`srcset` emission or `SRCSET_WIDTHS`.
- Conditions on D2 and their cases (temp edits, discarded):
  - largest px slot equals width: base run — `check crit2-sizes-red: 1` fails
    `Expected: 1599, Received: null` for `sizes="100vw"`; temp
    `min-width: 1598px) 1598px` — `check crit2-pxslot-red: 1` fails
    `Expected: 1599, Received: 1598` (`check-crit2-pxslot-red-…-1503912.log`).
  - lazy keeps `auto` first: temp `sizes` without `auto,` (px correct) —
    `check crit2-auto-red: 1` fails on the `sizes="auto,` match with
    `largestPxSlot` still passing (`check-crit2-auto-red-…-1511844.log`).
  - emitted only where `srcset` exists: covered by the existing
    narrower-than-640px test asserting `not.toContain("sizes")`, kept.

### Criterion 3 — new frozen version, untouched predecessors

- Observation: `RENDERER_VERSION` = 1.18.1; `renderers/1.18.1/` carries
  `render.js`, `closure.json`, `runtimes.json` and package assets;
  `test/fixtures/renderer-expectations/1.18.1.json` exists;
  `resolveRendererVersion` resolves a recordless site to it and the frozen
  `render.js` renders it; `git diff --stat <base> -- renderers/` names only
  `1.18.1`; `SKILL.md` says `New sites use 1.18.1`.
- Product failure caught: shipping the emission change to every existing
  pinned site, or a bundle missing files that break frozen render.
- Proof commands:
  - `akrogon run-check --name crit3-freeze -- bun test --timeout=60000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts`
    (existing suite over the new bundle; its `resolveRendererVersion` +
    `render.js` assertions cover "new sites use it").
  - `akrogon run-check --name crit3-renderers-diff -- sh -c 'git diff --stat e5f8edf389f225d0588e51449fb39f9e35b9945c -- .claude/skills/dev-render-satellite/renderers/'`
    (output names only `renderers/1.18.1/` paths).
  - `akrogon run-check --name crit3-skill-version -- grep -n "New sites use 1\.18\.1" .claude/skills/dev-render-satellite/SKILL.md`
  - `test -f .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.18.1.json` (exists check via run-check).
- Size: minutes.
- Rerun trigger: `RENDERER_VERSION`, `freeze-renderer.ts`, bundle entry or
  asset list changes.
- Conditions and cases:
  - previously tracked `renderers/` untouched: the diff-stat command is the
    proof; a sabotage append to `renderers/1.18.0/render.js` showed
    `renderers/1.18.0/render.js | 1 +` in the stat (reverted).
  - bundle/closure/expectations exist and work: `package-freeze.test.ts` is
    red until `renderers/1.18.1/render.js` exists (walk finds no
    `render.js`, `resolveRendererVersion` leg cannot render) — the missing
    file is the intended red; its run happens after U2, not at planning.

## Environment

No `Missing:` lines in `akrogon status`; `env: []`. No paid, model or live
stage — browser runs are local Chromium via `launchTestBrowser`; client
repos stay read-only. No grants drawn.

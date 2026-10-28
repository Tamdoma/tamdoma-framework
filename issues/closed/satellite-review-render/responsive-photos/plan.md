# Plan: responsive-photos

## Decisions

- D1. `copyPhotosToAssets` (`.claude/skills/dev-render-satellite/scripts/site-dist.ts`) emits WebP derivatives for every placed photo, not only `hero-background`: `HERO_SRCSET_WIDTHS` renamed `SRCSET_WIDTHS` ([640, 1024]), still filtered `w < photo.width` so a narrower source keeps only the source and is never upscaled. Each candidate resizes with `resize(w, max(1, ceil(w/photo.width*photo.height)), {fit:"inside", withoutEnlargement:true})` — `resize(w, 0)` undersizes the width by one pixel (observed 640→639), which fails the criterion's pixel-width check. A `Bun.Image` decode failure keeps today's source-only output and warning. `srcset` is assigned only when a real derivative exists (length > 1 including the source tail), so small or undecodable photos emit no `srcset` at all. Section-background placements get the same candidates in dist; their CSS `url()` keeps `href` and is unchanged per the locked design.
- D2. `photoImg` (`.claude/skills/dev-render-satellite/scripts/render-page.ts`) — the only package photo emitter, used by `heroFigures` and `bodyWithPhotos` inline figures in `site-package-render.ts` — emits `srcset`+`sizes` when `photo.srcset` carries candidates: `sizes="100vw"` for eager photos, `sizes="auto, 100vw"` for lazy ones; no candidates → neither attribute. `fetchpriority="high"` emits whenever `loading="eager"` (the brief names eager photos, not srcset presence). `PlacedPhoto.srcset`'s comment in `templates/context.ts` updates to name every photo `<img>`.
- D3. Ship as renderer 1.12.1: `RENDERER_VERSION = "1.12.1"` in `render-sites.ts`; `PACKAGE_MIN_RENDERER` and `DESIGN_MIN_RENDERER` stay (floors, not listings). Freeze with `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, which writes `renderers/1.12.1/` (render.js, asset schemas, closure.json, runtimes.json) and records `test/fixtures/renderer-expectations/1.12.1.json`; then run the full expectations suite once under the repo-pinned `node_modules/.bin/bun` so `runtimes.json` registers the pinned runtime (the freeze records the running Bun only). If the source must change after a freeze, `renderers/1.12.1/` is uncommitted work — delete it and re-freeze (`RENDERER_VERSION_FROZEN` refuses a second freeze of a live dir).
- D4. Open-for-the-plan version listing resolved: after the bump, every place that names or expects RENDERER_VERSION's bundle — `site-design-chain.test.ts` (`record.renderer_version`), `package-freeze.test.ts` (VERSION_DIR + `renderer_version` expectation), `render-pinned-runtime.test.ts` (versionDirFor pin) — follows `RENDERER_VERSION` instead of a literal. Dynamic lookups already follow it (`run-fixture-network` upgrade pin and audit stub record, `site-package-render.test.ts`, `variant-assignment.test.ts`, `site-dist-*.test.ts`, `run-render-sites.test.ts` CURRENT_RENDERER is the newest *pooled* dir and stays 1.11.3, `photo-gate.test.ts` FROZEN_PIN). `design-prep` writes `to_version: PACKAGE_MIN_RENDERER` — owned by sibling leaf renderer-target-chrome, untouched. `renderer-expectations/<v>.json` per-version files list themselves. Nothing else lists renderer versions.
- D5. Proof photos are committed decodable fixtures `test/fixtures/photos/large-1600.jpg` (1599×1066) and `small-500.jpg` (500×333), generated once by `Bun.Image.resize` from a real photo (standing-design: header-only stubs only exercise the decode fallback; they stay, now confined to the decode-failure case).

## Read-first

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `copyPhotosToAssets`, `loadPhotos`, `SRCSET_WIDTHS`.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `photoImg`, `bodyWithPhotos`.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `heroFigures` + `bodyWithPhotos` consumers of `PlacedPhoto.srcset`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `PACKAGE_MIN_RENDERER`, `resolveRendererVersion`, `versionDirFor`, `renderSiteRecorded`.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze + expectations recording.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — per-version verify, source-drift check, runtime registration.
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts`, `photo-fixtures.ts` — photo render harness and byte builders.
- `.claude/skills/dev-render-satellite/test/package-freeze.test.ts`, `render-pinned-runtime.test.ts`, `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`, `run-render-sites.test.ts` — the criterion-3 surfaces.

## Interfaces

- `PlacedPhoto.srcset?: { width: number; href: string }[]` — set by `copyPhotosToAssets`, consumed by `photoImg` only; section backgrounds read `href`.
- `resolveRendererVersion({siteRoot, siteId, upgrade?})` — recordless, unlisted sites return `RENDERER_VERSION`.
- `versionDirFor(version)` — resolves `renderers/<v>/render.js`, requires `runtimes.json` to list the running Bun.
- `freeze-renderer.ts` — writes the bundle and spawns `record-expectations.ts --record <v>`.

## Checklist

Every wave holds one unit — serial-solo run: implement-issue's rule has A implement the plan directly.

| # | Unit | Owned paths | Change |
|---|------|---|---|
| U1 | Photo derivatives + emission | `site-dist.ts`, `render-page.ts`, `templates/context.ts` | D1-D2. |
| U2 | 1.12.1 release | `render-sites.ts` (RENDERER_VERSION), `renderers/1.12.1/` (new bundle + closure + runtimes), `test/fixtures/renderer-expectations/1.12.1.json`, `site-package-render.ts` banner comment, docs below | D3: bump, freeze, pinned-runtime sweep. Needs U1 landed (the bundle embeds its code). |

Tests committed before product code (all `Test-Change` trailer paths; the fixture dir is new): `test/site-dist-photos.test.ts`, `test/package-freeze.test.ts`, `test/render-pinned-runtime.test.ts`, `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`, `test/fixtures/photos/` (new).

Docs: `.claude/skills/dev-render-satellite/SKILL.md` ("New sites use 1.12.0" → 1.12.1); `.claude/skills/dev-render-satellite/kit/quickref.md` (hero-only derivatives line → every placed photo + `<img>` attrs); `.claude/skills/AREA.md` (package render "on renderer 1.12.0" → 1.12.1). No human doc affected.

## Acceptance criteria → verification

| # | Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|-----------|------------------------|---------|------|----------------|
| C1 | 1.12.1 package page: 1600px hero-image + large inline `<img>` emit 640w+1024w webp candidates plus source, with decided sizes/fetchpriority; candidate files exist at those pixel widths | Rendered dist HTML `<img>` tags carry the computed srcset (candidates then source, `Nw` descriptors), `sizes="100vw"`+`fetchpriority="high"` on the eager hero figure, `sizes="auto, 100vw"` and no fetchpriority on the lazy inline figure; `readImageDimensions` reads 640/1024 from the emitted `-640w`/`-1024w` files | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` | seconds | `copyPhotosToAssets`, `photoImg`, `PlacedPhoto`, photo fixtures |
| C2 | Placed photo <640px emits only its source, never upscaled | The 500px photo's dist has exactly one asset (the hashed source), the `<img>` carries no `srcset`/`sizes`, and no `-Nw.` candidate files exist | same command as C1 | seconds | same as C1 |
| C3a | Site with no upgrade intent and no build record resolves to and renders with 1.12.1 | `resolveRendererVersion` returns `RENDERER_VERSION` on a recordless package site; the frozen `renderers/1.12.1/render.js` renders it and reports `renderer_version: 1.12.1`; the chain render's build record carries `RENDERER_VERSION` | `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts`; `bun test --timeout=900000 ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` | seconds / minutes | RENDERER_VERSION, resolveRendererVersion ordering, bundle identity |
| C3b | Sites pinned ≤1.12.0 (record or intent) rebuild through unchanged frozen bundles | Existing proofs, unchanged: `run-render-sites.test.ts` pin tests, `record-expectations.ts` sweep reproducing every frozen version incl. scenarios, `renderer-pair-release.test.ts` committed-blob identity | `bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/` (suite); `node_modules/.bin/bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | minutes | pinned-render paths, frozen bundle bytes |

No `merge_checks` added; the brief names none.

### Condition checks (per plan-issue rule)

- D1's `w < photo.width` filter — C2's "never upscaled" and C1's "wider than each width": break shown red with `w >= photo.width` on all placements (`check responsive-photos-break-upscale: 1`, `check-responsive-photos-break-upscale-1793132255724-979637.log`): a 500px inline photo emitted `-640w`/`-1024w` candidates. The strict filter plus `withoutEnlargement` is the only code that can produce candidates; nothing else writes `-*w.` assets.
- D1's exact-width decode — C1's "at those pixel widths": `readImageDimensions` on emitted candidates (observed 639 vs 640 mid-implementation, fixed by proportional-height resize).
- D1's decode-failure fallback — design's kept-state rule: header-stub photo keeps source-only output with the warning (red at base on the missing warning).
- D2's lazy-photo `sizes`/`fetchpriority` — C1's decided values: break shown red with `sizes="100vw"` + unconditional `fetchpriority="high"` (`check responsive-photos-break-photoimg: 1`, `check-responsive-photos-break-photoimg-1793132329318-993918.log`): the inline img failed both assertions.
- D2's `sizes`-only-with-srcset — C2's "emits only its source": asserted by the small test's `not.toContain("srcset")`/`("sizes")`; the `srcset.length > 1` gate is the only `srcset` producer.
- D3's RENDERER_VERSION registration — C3a's "resolves to and renders with 1.12.1": red pre-freeze (`check fresh-version-bundle: 1`, `check-fresh-version-bundle-1793132338694-994735.log`): `RENDERER_VERSION_UNAVAILABLE`, `renderers/1.12.1/render.js` missing. `versionDirFor`'s `runtimes.json` check is the only runtime gate; the pinned-Bun sweep registers it.
- C3b's "unchanged frozen bundles" — no decision reaches a frozen dir: the freeze writes only `renderers/<RENDERER_VERSION>` and expectations recording is keyed to the same version; `renderer-pair-release`'s committed-blob check and the expectations sweep prove bytes stay.

## Planned tests and red runs

- `site-dist-photos.test.ts` — three new tests under `responsive photo srcset`: 1600px hero+inline emission with sizes/fetchpriority and decoded candidate widths (C1); 500px source-only (C2); header-stub decode failure keeps source+warning (design's decode rule). Red at base: `check responsive-photos-srcset: 1` (`check-responsive-photos-srcset-1793132229410-973712.log`) — `hero 640w candidate` undefined and `derivative decode failed` warning absent.
- `package-freeze.test.ts` — repinned to `RENDERER_VERSION`; added `resolveRendererVersion` → `RENDERER_VERSION` assertion on the recordless site (C3a). `render-pinned-runtime.test.ts` — repinned to `versionDirFor(RENDERER_VERSION)` (C3a). Red under the bump before the freeze: `check fresh-version-bundle: 1` (`check-fresh-version-bundle-1793132338694-994735.log`).
- `site-design-chain.test.ts` — `record.renderer_version` expectation repinned from `'1.12.0'` to `RENDERER_VERSION` (C3a continuity; green at base and green again post-freeze).

Green with implementation on the uncommitted head: `check responsive-photos-srcset-green: 0` (`check-responsive-photos-srcset-green-1793132319956-993665.log`), `check freeze-1-12-1: 0`, `check expectations-pinned-bun: 0` (`check-expectations-pinned-bun-1793132382177-995426.log` — every frozen version incl. 1.12.1 reproduces on pinned Bun 1.4.3, source drift check passes), `check fresh-version-bundle-green: 0`.

## Implementation notes

- Serial-solo: A implements U1 then U2 itself; the test commit (3ffbb736f) lands first with `Test-Change` trailers on the four edited test files.
- The product diff below was applied once during synthesis to verify greens, then reverted before the phase move (a clean worktree is required); implementation recreates D1-D3 verbatim — the verified green logs above prove it.
- `git stash` in this worktree was dropped unused: `refs/stash` is one shared ref per repository and could collide with sibling worktrees (learnings 2026-10-16).
- U2's freeze must run once at final source state; re-freezing a dirty `renderers/1.12.1/` requires deleting the uncommitted dir first.
- `renderers/1.12.0/` and every older bundle stay byte-untouched (B-frozen); pinned sites resolve via their build record or upgrade intent before `RENDERER_VERSION` is read (B-built).

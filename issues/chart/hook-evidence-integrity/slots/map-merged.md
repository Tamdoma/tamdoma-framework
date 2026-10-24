# Merged opening map: seeds #357-#377

Base: framework main `6a8e5a85b`. Sources: slot A (four code lookups on main, plus A's own reads) and slot B (`map-B.md`). Tags name the slots whose map holds the line.

## Status on main

All 21 seeds are still present, some only in part. (A,B)

- Stale parts:
  - #358: the archive fix is already on main. The real cause is mtime ordering. (A,B)
  - #359: the "rerun repeats all work" claim is stale. (B)
  - #362: content-review re-entry already exists. (B)
  - #363: the claim "the dispatch contract says only the route" overstates `common-boilerplate.md:80-92`. (A)
- #358: the test fails on main, 9 pass and 1 fail. Equal pretool mtimes order the repair before the gate (`.claude/workflow/scripts/lib/satellite-trial-ledger.ts:198`, `:253`). (A,B)
- Frozen renderers:
  - `RENDERER_VERSION = "1.10.2"` (`render-sites.ts:72`). `freeze-renderer.ts` refuses an existing version.
  - 1.10.2 was patched in place three times on 2026-10-22 within the freezing leaf (`92afdc0be`, `4bb9427a2`, `a933c2371`). Consumers now run it, so new output fixes need 1.10.3. (A)
- Bundle and host:
  - The bundle includes `site-dist.ts`, `styles.ts`, `render-page.ts` and a copy of `variant-assignment.ts`.
  - The host prepass (`render-sites.ts:483`), `photo-gate.ts`, `favicon-assign.ts` and `apply-review-repair.ts` run current source.
  - So host-side fixes reach networks pinned to old renderers. Bundle fixes reach only new frozen versions. (A)
- Favicon: every frozen bundle from 1.7.0 onward emits `/favicon.png`, and 1.0.0-1.6.3 do not. The comment at `photo-gate.ts:510-511` is wrong. (A,B)

## Charts proposed

### K1 satellite-renderer-1-10-3 (#364, #367, #371, #372, #373, and part of #366)

One frozen release, 1.10.3, carries every output fix. Only one leaf can freeze a version, so the fixes cannot be parallel leaves that each freeze.

- #364: an inherited `overflow-wrap: anywhere` on prose. Tables and code keep their scroll. (A,B) MDN overflow-wrap (E1).
- #367: the scheme sets both foreground and background aliases where they inherit, so the existing contrast audit passes. (A,B)
- #373: the toggle gets its own space in the open menu on drawer, overlay and sheet.
  - A: no capture change, because the visual review already caught it (B R10).
  - B: extend the menu measurement to check occlusion.
- #372: preload by role (the body face, plus the heading weight in use), and drop the exactly-one-preload test assertion. Keep `swap`. (A,B) web.dev fonts (E3).
- #371:
  - Make the hero photo an `<img>` in the initial HTML with priority, plus sized derivatives. (A,B) web.dev LCP and image performance (E2, E5).
  - A: reuse the existing sharp encode in `_shared/scripts/photo-intake-optimizer.ts:256-262` instead of a second pipeline.
- #366 hero part (A): the homepage hero shows a real headline over the photo with a scrim, not "Home" in a white card. The hub grid and path modules are a product decision, recorded Off route. B: C12 is a bounded composition, decided first.
- Fork K1-F1, leaf shape:
  - O1 one leaf: all fixes plus the freeze (A).
  - O2 independent source leaves plus a final freeze leaf blocked by all (B: "leaves land independently, release is a coordination point").

### K2 satellite-version-pins (#360, #365, #370, #374)

These are host-side, so pinned networks benefit without a new renderer.

- #360: review-prep hands each site's pinned module table to the reviewer. The review doc stops hard-coding module names. `verify-rendered-review.ts` rejects proposals outside the pinned table using the existing validator (`variant-assignment.ts:171`). (A,B)
- #370: one `FAVICON_MIN_VERSION = 1.7.0` predicate, shared by `planFavicons` and `photo-gate`, replaces the `=== currentVersion` checks. (A,B)
- #374:
  - A: delete the third-branch halt at `variant-assignment.ts:652-662`. Both accepted branches already plan `toVersion`, and step 2 validates every slot and profile against the target's frozen table. A file at an unfinished earlier upgrade then migrates like any other file. This removes about 8 lines.
  - B: separate pure planning from persistence, and commit assignments only with a successful build.
  - Both: record prepass halts in the network-build failure accounting. (B; A agrees)
- #365:
  - A: a built seed-source site that is an upgrade target is not protected against duplicate release. It is re-rendered anyway, so this is a one-line change to `protectedFlag` (`:756`). Review or fixture sources stay protected and win as keepers. The halt text names the route: an upgrade over the colliding sites.
  - B: an explicit selected-reassignment operation.
- Fork K2-F1 (#374): O1 delete the halt (A), or O2 restructure persistence (B).
- Fork K2-F2 (#365): O1 upgrade targets release duplicates (A), or O2 an explicit reassignment operation (B).

### K3 satellite-frozen-content-repair (#362, #368, #369)

- #368: `verify-network.ts` calls the shared `findBodyH1s` (`.claude/shared/satellite-markdown/body-h1.ts:23`) and maps `body_h1` to the existing paragraph repair. (A,B)
- #369: `keep` refuses when an inline-placed page's body hash changed, and names the pages plus the `done --placements` route. No fuzzy remap. (A,B) The #368 repair on existing networks changes bodies, and this guard exposes that.
- #362: the existing dilutor swap (choice units, recorded swaps, update-cycle semantics) can start before deploy from the finalized-content baseline. No liveness bypass and no hand edits. (A,B)
- Fork K3-F1 (#362):
  - O1 reuse update-cycle swap semantics with a pre-deploy baseline (A,B).
  - O2 a separate pre-deploy swap lane, which duplicates eligibility and accounting.

### K4 review-prep-contract (#359, #363)

- #363: SKILL.md Steps 1 and 3 apply only to the modes they validate. `readConfig` refuses a missing `network_config_path` with `MISSING_INPUTS`, not EISDIR. Post-audit never writes to `outputs.log_path`. (A,B)
- #359:
  - The producer states its concrete output paths. `prepare-rendered-review.ts` prints them for the log inventory. (A,B)
  - A: the deliverable-verification refusal names the literal-path rule when an entry contains a glob character. The `log-facts`/`execution-log.md` contract says entries are literal.
- Fork K4-F1, the parked-digest deadlock:
  - A: build nothing. With the cause removed and the in-phase repair rule now on main, the existing residue acceptance plus resume-state is the escape.
  - B C4-L3: a scoped resume-state re-arm route for a failed parked handoff.

### K5 hook-evidence-integrity (#357, #358, #361)

Three independent leaves of one issue.

- #357: compare resolved blueprint identity through the existing resolver, not raw strings, at `posttool-core.ts:147` and `handoff-route.ts:62`. Keep package identity. (A,B)
- #358: order attempts by the append-ordered evidence `collectAttempts` already reads, not by mtime. The test forces equal mtimes. (A,B)
- #361: prune only lifecycle entries that no retained dispatch or parent references. Do not raise the TTL. (A,B)
- No material forks. Each fix has one clean option.

### K6 website-speed (#375, #376, #377)

- #376: the analysis boundary ranks `pagespeed.json` in-process through `rank-pagespeed.ts` when the ranked file is absent or older than the raw file. "Data gap" then means not collected. (A,B)
- #377 and #375:
  - A measured performance gate on the built Astro site, reusing the existing local Lighthouse runner (`test-audit-satellite-network/scripts/audit-core.ts:1681-1700`, no API key) with floors, and third-party requests allowed. (A,B direction)
  - It catches #375's symptom too.
  - `first-paint` stays a separate check.
- #375 cause: raster non-photo assets (textures) go through the existing optimizer encode instead of passing through raw (`mockup-bundle.ts:383`, `site-media-publisher.ts:380-400`). (A,B)
- Fork K6-F1, where the measurement lives:
  - O1 a dev-build-astro verification gate on the built dist, with the runner moved to `_shared` (A).
  - O2 a blueprint validation phase using the page-speed subroutine against a preview deploy, which needs a deploy and browser timing rather than Lighthouse.
- Fork K6-F2, format ban vs weight: O2 optimize by purpose, with weight caught by the measured gate (A,B).

## Points where A and B differ

1. K1 leaf shape: one leaf (A) or source leaves plus a freeze leaf (B).
2. #373 measurement extension: no (A) or yes (B).
3. #366: hero fix in 1.10.3 with the rest Off route (A), or a bounded composition decision first (B).
4. #374: delete the halt (A) or restructure persistence (B).
5. #365: upgrade targets release duplicates (A) or an explicit reassignment operation (B).
6. #359 deadlock: build nothing (A) or a re-arm route (B).

## Pitfalls (A,B)

- R1: renderer output fixes need a new frozen version. Never edit a frozen version consumers run.
- R2: test old-state recovery, not only fresh seeds: legacy duplicates, legacy body h1s, missing favicon records, and A to B to C upgrades.
- R3: one owner per rule: `findBodyH1s`, frozen module tables, `rank-pagespeed`, the optimizer encode.
- R4: never refresh a hash into false evidence (#369).
- R5: recovery must not become an authorization bypass (#359).
- R7: age-based pruning must not delete facts that are still referenced (#361).
- R8: Lighthouse varies between runs. Keep run context and never retry until green.

## After the rebuttal (A, 2026-10-22)

Source: `map-rebuttal-B.md`. A accepts B's corrections B7-B11 and B's concessions B1, B2, B4, B5 and B6.

1. K1 leaf shape: one leaf with every fix plus the 1.10.3 freeze, checked on the final frozen output. (A,B)
2. #373: no capture change. (A,B)
3. #366: B holds that a real homepage headline needs an approved content source first. A agrees: no render input carries one, so 1.10.3 only removes the white card and sets the existing h1 on the photo with a scrim. The headline source, hub grid, path modules, styled nav and mockup steering stay uncovered and #366 stays open. (A,B)
4. #374: delete the halt, keep profile and module rejection, record prepass halts. (A,B)
5. #365: the selected upgrade releases duplicates in both the pair and the profile dimension, only for selected targets. (A,B)
6. #359: no re-arm route. (A,B)
7. #376 recomputes the ranked projection from raw input every time and keeps collection statuses. It is its own issue, independent of #375 and #377. (A,B)
8. #357, #358 and #361 ship as independent outcomes. (A,B)
9. Encode reuse shares logic only. Each surface keeps its source ownership, derivative identity and provenance. (A,B)

Chart order for the handed list, fastest to resolve first: hook-evidence-integrity, review-prep-contract, satellite-version-pins, satellite-frozen-content-repair, satellite-renderer-1-10-3, website-speed.

# Implementation report: photo-width-candidates

Base: `ce138ba63478e5b7c7b2ef732d08e257042187dc` (refreshed from `7ecb37d31dc9091b175d1c8fc637f200e677d0df` — `short-label-variety` landed; branch rebased clean, prior head `4edb3b7d72`, new head `58333d96c9`). Head: `58333d96c9c256cc26d1ae6a1639589139171f80`.

## Wave execution

One wave, 3 disjoint units, delegated per `implement: subagents`. Worker worktrees `…-u1`/`…-u2`/`…-u3` created detached at `7b2971c19b`, commits cherry-picked in U1→U2→U3 order with each unit's suite green after its pick, all worktrees removed.

## Changed files and reasons

- `site-media-publisher.ts` (U1, `8cfd9c1f4c`): `PlannedItem.candidateOf` + `width`/`height`; `derivePhotoItem` probes verified bytes (`SITE_MEDIA_PHOTO_UNREADABLE:<identity>` on any decode/encode throw), derives 640/1024 q80 WebP candidates strictly below photo width with `#<w>w` identities; `SiteMediaEntry` gains `width`/`height`/`candidates` (largest last, `url` unchanged); `planMedia` skips `candidateOf` items in `entries`.
- `site-media-map.md`, `site-media-publish.md` (U1): candidate derivation, `<stem>-<w>w.webp` naming, entry/files shape, `SITE_MEDIA_PHOTO_UNREADABLE`.
- `pattern-optimized-image-template.astro` (U2, `6f74d9af99`): `candidates`/`phoneSrc` props; non-absolute string src renders plain `<img src srcset sizes width height>` (width/height/sizes required with candidates); `phoneSrc` validated against `candidates[].url`, wraps the same `<img>` in `<picture><source media="(max-width: 767px)">`; remote/ImageMetadata forms byte-identical.
- `contracts.md`, `image-prop-wiring.md`, `component-build.md`, `performance-checklist.md` (U2): SectionImage copy rule + satellite exclusion + alias; `/media`-form requirement incl. doubled hero, `phoneSrc` for scrimmed cover heroes only, `priority` not preload; phone source named the one `sizes`-rule exception, both generic 200KB hero statements deleted (Rule 3 sole budget).
- `verify-first-paint.js` (U3, `58333d96c9`): private `node:http` server/`MIME_TYPES`/`resolveFile` deleted, dist served via dynamically imported `serveStatic`; `site-media-map.json` walk (root + `offers/*/`); `READ_CANDIDATES` returns `imgs`; `FIRST_PAINT_CANDIDATE_MISSING:<route>:<viewport>:<selector>:<src>` at pass-B first read, deduped, never reads `currentSrc`/`sizes`. Guarded `node:module.registerHooks` strip-types shim for plain-node `.ts` import (no-op under bun).
- `post-build-gate.md`, `verification-gates.json` (U3): `FIRST_PAINT_CANDIDATE_MISSING` named.
- Test/fixture files: planning commit `5845808cce` (frozen); unchanged this pass.

## Proof results (all on head `58333d96c9`, run through `akrogon run-check`)

- Criterion 1 — `check smp: 0` `implementation/check-smp-1793277932876-2563030.log`: 45 pass / 0 fail (all five new candidate tests green).
- Criterion 1 consumer — `check spine: 0` `implementation/check-spine-1793278021759-2603255.log`: 20 pass / 0 fail, unedited.
- Criterion 3 — `check remote-image: 0` `implementation/check-remote-image-1793277939159-2566210.log`: `remote-image: all assertions passed` (Media srcset/sizes/width/height, MediaPhone picture+source, pre-existing forms unchanged). The `[FAIL] no network attempts` line inside the log is the proxy-control's intentional rejected-fetch proof followed by `attempted fetch rejected`; the suite exit is 0.
- Criterion 4 — `check hero-first-paint: 0` `implementation/check-hero-first-paint-1793278008717-2569348.log`: all cases `[PASS]` incl. `media-plain`/`media-offer-plain` refusals, `media-wired`/`media-picture`/`media-no-map` passes, static-http pin, every pre-existing case.
- Criterion 2/5/6 — doc text: wiring copy rule + satellite exclusion + alias in `image-prop-wiring.md`/`contracts.md`; component/phoneSrc/preload rules in `component-build.md`; one hero budget row in `performance-checklist.md`; `FIRST_PAINT_CANDIDATE_MISSING` in `post-build-gate.md`/`verification-gates.json` (verified by reading the diffs).
- `bun run test:image-prop-wiring` — `check wiring: 0` `implementation/check-wiring-1793278023854-2608981.log`: 19 fixture rows verified.
- `akrogon verify` on `58333d96c9` → `verify leaf 58333d96c9c256cc26d1ae6a1639589139171f80: green` (receipt written by the command; cheap check includes install + `framework:verify:cheap`). Wall time minutes-class (~3 min).

Wall times: each `bun test` seconds; `test:remote-image` ~1 min (Astro build); `test:sb-hero-first-paint` ~1–2 min (~23 browser runs); `akrogon verify` ~3 min.

## Known limitations

- A reviewed assignment aliasing a bundle photo binds `candidates` to the delivered-path entry, not the alias — matches the `candidateOf` design; untested edge (U1 note).
- `phoneSrc` is validated only in the `/media` branch; alongside an absolute-URL remote src it is ignored rather than rejected (U2 note, consistent with design — phone source is a media-map concept).
- A photo between 641 and 1024 px gets only the 640w candidate (Q1 scope); dropped `width`/`height` on wired images is not gate-checked (design F-correction).

## Unverified criteria

None.

## check.fix pass (2026-10-29, slot A)

Reviewed head `58333d96c9c256cc26d1ae6a1639589139171f80`; B's check.repair landed `32f57eb1` + `a5196e2f` (F2). A repaired the `Handed to A` items F1 and F3.

### F1 — largest published file last in candidate list

Commit `34e9447f2` (rebased `70cc5ba315`): `planMedia` appends `{url, width}` for the published file after the derived renditions (satellite `site-dist.ts` precedent); photos with no smaller rendition keep `candidates` omitted. The first-paint refusal requires a strictly smaller candidate url (`candidate.url !== photo.url`) so the largest member cannot satisfy it. Corrected expectations: publisher candidate assertions (5 sites incl. `candidates?.length` 2→3), remote-image `mediaPhoto` fixture + srcset strings, both hero-first-paint fixture maps; doc examples (`site-media-map.md`, `site-media-publish.md`, `image-prop-wiring.md`, `contracts.md`). Plan dated note added under `## Implementation notes`.

Red→green on head: `check fix-f1-smp: 0` (45/45), `check fix-f1-remote: 0` (all assertions), `check fix-f1-hfp: 0` (all cases; `media-plain`/`media-offer-plain` still refused).

### F3 — deliberate-break captures

- D1 tamper ordering: moved candidate derivation before the pool-lane recorded-hash check → `check break-d1-tamper: 1` (tamper case fails on `SITE_MEDIA_PHOTO_UNREADABLE` instead of `DERIVATIVE_MISSING`); restored → `check break-d1-restore: 0` (45/45).
- D4 phone source: removed the `<picture><source>` element → `check break-d4-phone: 1` (`MediaPhone: source media` + `source srcset` fail); restored → `check break-d4-restore: 0` (all assertions).
- D5 candidate guard: disabled `reportMissing` → `check break-d5-guard: 1` (`media-plain`/`media-offer-plain` exit 0); restored → `check break-d5-restore: 0` (all cases).

### Refresh and final proof

Refreshed `7b2971c19b` base `7ecb37d3` → `ce138ba6` (implement end); this pass refreshed to base `80d3383bb9`, head `70cc5ba315`. Reran proofs on head: `check smp: 0`, `check remote-image: 0`, `check hero-first-paint: 0`, `check spine: 0`, `check wiring: 0`; `akrogon verify` → `verify leaf 70cc5ba315…: green` (`verify cheap: 0`, log `implementation/check-cheap-1793279281066-3049101.log`).

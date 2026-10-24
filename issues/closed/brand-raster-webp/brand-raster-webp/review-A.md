# Review A: brand-raster-webp

- Base: `87fef09cf0fd429a6a287739eef27ccf6ce93cd6` (origin/main after refresh)
- Reviewed head: `cf900d0226e44847427204f15e38070d83fb60b6`
- Diff: 3 commits, 6 files, +376/-59.

## Verification evidence

- `check site-media-publisher-suite: 0` — 35 pass (all six criterion cases + converted sync call sites).
- `check photo-intake-suite: 0` — 15 pass incl. C1 literal-recipe byte-parity.
- `check media-intake-spine: 0` — 18 pass (map → publish → check → astro build end-to-end).
- `akrogon verify` on `cf900d022` → `verify cheap: 0`, leaf green.
- `bun run hooks:typecheck` clean; `bun run lint` 0 errors on head.
- Byte-stability premise (plan D2): 6 identical encodes → 1 sha256, verified during planning; map determinism additionally proven by the determinism test still passing.

## Criteria walk

1. **`.webp` planning both lanes** — spec lane membership widened exactly by `BRAND_ENCODE_EXTS` (keeps B-F3 for everything else); bundle lane reuses one predicate. Proven.
2. **publish WebP, source dims, smaller** — encoded bytes recorded in `PlannedItem.bytes`/`hash`; `files[].hash` = derivative, `entries[].source_hash` = source. Proven (1732x405 → webp, 1368 B < 10902 B).
3. **kept-original matrix** — chrome basename, `declared`, non-encode-set ext, `rasterEncodeGate` non-null → original. Proven incl. APNG and multipage TIFF.
4. **`check` proven `.webp` / fails `.png`** — proven; `checkEmittedUrls` untouched and sync.
5. **tampered source → `DERIVATIVE_MISSING`, nothing written** — provenance verify precedes encode in `collect`; proven.
6. **`.webp` collision names both** — group-length>1 on `.webp` dest throws `SITE_MEDIA_NAME_COLLISION` with all identities. Proven.
7. **photo output unchanged** — extraction is mechanical; C1 literal-recipe comparison byte-identical; K1 kill-marker anchor shape preserved (verified by K1 passing — it patches `.toFile(tmpAbs);` source text).

## Judged risks (checked, no defect)

- `.webp` collision rule also covers `media/photos/*.webp` destinations — unreachable in practice (pool names are content-tagged; same name + different bytes requires a hand-placed bundle photo colliding with a pool name). Loud failure there is defensible, arguably better than a silent `-hash8` rename that moves a URL a manifest pinned.
- Identical-derivative dedup precedes the collision check: two different sources encoding to byte-identical WebP share one destination — consistent with criterion 6's never-overwrite rationale and the pre-existing same-bytes contract.
- `declaredBrandRefs` moved before the bundle lane: only warning emission order changes (logo warnings before bundle errors), required so the shared predicate is honest for bundle `kind === 'brand'` items. No test asserts order.
- No consumer joins `entries[].source_hash` to `files[].hash` (grep confirms; video-map `source_hash` users are a different map). Split semantics are documented in the type comments and site-media-map.md.
- No `AREA.md` in the diff. Docs describing changed behavior (`site-media-map.md`, `site-media-publish.md`) were updated; `shared-data-prepass.md`'s `media/brand/<basename>` claims cover logo/favicon only, which are kept-original — still true. `media-manifest.md`, `resolve-assets.md`, `contracts.md`, `media-asset-integration.md`, `fidelity-gate.md`, `whole-skill-default.md` make no brand-extension claims — no documented behavior changed there.
- `Test-Change:` trailers present and cited on both test-touching commits; correction to `og-card.webp` justified (non-chrome `.webp` is not a brand-lane member under the plan's membership rule).

## Findings

### Nits

- **N1 — `/images/` tail-basename rewrite cannot follow a renamed extension.** `rewriteDataFiles` rewrites `/images/<basename>` literals when the tail basename matches exactly one `files[].url_path`. For an encoded brand raster the published basename is `<stem>.webp`, so a data-file `/images/texture.png` that previously rewrote to `/media/brand/texture.png` now stays literal — and `checkEmittedUrls` never scans `src/data` JSON, so nothing flags the dead reference. Reproduction: bundle references `assets/texture.png`, a `src/data/*.json` value `"/images/texture.png"` → `publish` leaves it verbatim while the planned file is `media/brand/texture.webp`. Deferred as Nit: I traced no real writer emitting `/images/` literals for brand-lane files today (`media-asset-integration` writes spec/bundle identities, not `/images/` paths; `/images/` is the satellite lane's space). Promote to Fix with evidence of a real manifest or mockup data file carrying `/images/<brand-file>.png` — the mechanism itself is confirmed by reading `rewriteDataFiles` plus the encode path.
- **N2 — Report omits the failed first `akrogon verify`/`--known-red` cycle.** The lint error (`noImplicitAnyLet` on `let meta`) caused a red cheap run and a `known-red: fail` before the fix and green verify. History completeness only; the final receipt is green and the fix is in the diff.
- **N3 — Commit-placement slips** (self-reported in report): the `type Sharp` import fix landed in the publisher commit instead of the optimizer commit; the `og-card.webp` test correction sits in the product commit rather than its own `Test-Change` commit. Trailer requirements are met; only history granularity suffers.

## Operator actions

None. No env requirements; no grants consumed.

## Verdict

`nits` — all seven done-criteria proven on the reviewed head, checks receipt green, no Fixes.

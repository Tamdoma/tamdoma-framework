# Plan: brand-raster-webp

Encode brand-lane single-frame PNG/JPEG/TIFF rasters (non-chrome/SEO, non-declared-logo) to WebP in `site-media-publisher.ts`, reusing the photo optimizer's encode settings; the map plans `.webp` URLs so src references and `check` bind the encoded file.

Debate: `debate: no` — synthesized directly from brief + locked design.

## Decisions

- **D1. Shared encode + frame gate live in `photo-intake-optimizer.ts`.**
  - `export const BRAND_ENCODE_EXTS: ReadonlySet<string> = new Set(['png', 'jpg', 'jpeg', 'tif', 'tiff'])` — the D2 encodable extension set, named once.
  - `export function applyPhotoWebpEncode(pipe: sharp.Sharp): sharp.Sharp` — returns `pipe.webp({ quality: 80, alphaQuality: 100 })`. `runPhotoIntake` keeps calling it inside its existing `rotate().resize({width:1920,withoutEnlargement:true}).toColorspace('srgb')` pipeline; the publisher calls it on `sharp(bytes).rotate()` with no resize or colorspace (criteria 2: source pixel dimensions preserved; `.rotate()` matches photo-encode orientation semantics).
  - `export function rasterEncodeGate(format: string | undefined, bytes: Buffer, pages: number | undefined): string | null` — returns `'animated PNG'` when `format === 'png' && hasPngAnimation(bytes)`, `'multipage image (N pages)'` when `(pages ?? 1) > 1`, else `null`. `runPhotoIntake` reuses it in its exclusion branch (same reason strings, same `excluded` records); the publisher reuses it as the single-frame test. Resolves the design's open question: detection is defined once, in this function, wrapping the existing `hasPngAnimation` helper.
  - `RECIPE_VERSION`, `ELIGIBLE_EXTS` (which stays broader than `BRAND_ENCODE_EXTS`: `webp`, `avif` remain photo-pool-eligible but are never re-encoded in the brand lane), output naming, and all exclusion semantics unchanged.

- **D2. Map-time encode; `planMedia` becomes async.** sharp's WebP output is byte-stable for identical input+settings (verified: 6 identical encodes of a 1732x405 PNG, plus jpg/tiff, all one sha256 — see criterion table note), so the map can record the real derivative hash (design D4) and `SITE_MEDIA_MAP_STALE` recompute stays deterministic. `collect`, `planMedia`, `computeMediaMap`, `publishMedia`, and the `map`/`publish` CLI arms go `async`. `check`/`checkEmittedUrls` stay sync (they never touch bytes).

- **D3. `PlannedItem` distinguishes source bytes from published bytes.** Encoded items carry `sourceBytes`, `sourceHash = sha256(sourceBytes)`, `bytes = encoded WebP`, `hash = sha256(encoded)`, `ext = '.webp'`, `rawUrlPath = media/brand/<stem>.webp`. Kept items keep `bytes === sourceBytes` and `hash === sourceHash`. `entries[].source_hash = item.sourceHash` (provenance, D4); `files[].hash = item.hash` (bytes that land at `url_path` — unchanged semantics: publish's reuse check, tamper check, and `DERIVATIVE_MISSING` all still verify published bytes against `files[].hash`). Byte dedup key stays `hash + '|' + ext`, now on published bytes, so identical sources still share one destination.

- **D4. Classification in `collect`, one predicate for both brand lanes.** An item with `kind === 'brand'` encodes iff `BRAND_ENCODE_EXTS` has its extension, its basename does not match `CHROME_SEO_NAME`, its identity is not in `declared` (the design-system-declared-logo set), and `rasterEncodeGate(meta.format, bytes, meta.pages)` returns `null`. `sharp(bytes).metadata()` probes only these candidates; a metadata failure keeps the item original (never throws — an unprobable raster that survives staging is byte cargo).
  - Bundle lane (`kind === 'brand'` non-photo members): classification applies after the existing `push({...})` fields are set; `CHROME_SEO_NAME` and `declared` checks are belt-and-suspenders there (membership already filters), kept for the shared predicate's honesty.
  - Brand-assets lane membership widens: `CHROME_SEO_NAME.test(basename) || declared.has(rel) || BRAND_ENCODE_EXTS.has(ext)`. This is the only membership change; it is required by criterion 1's `.spec` lane and lets non-chrome animated/multipage rasters join as kept originals (criterion 3's "plan and publish with their original bytes"). Non-raster and non-encodable-raster files (`.webp`, `.gif`, `.svg`, `.ico`, docs) still require the chrome/declared rule — a full directory mirror stays excluded (B-F3 stands).

- **D5. `.webp` destinations fail on collision, never rename.** In `resolveDestinations`, a same-destination group of 2+ items whose planned URL ends `.webp` throws `SITE_MEDIA_NAME_COLLISION:<basename> <identity-a> vs <identity-b>` naming both identities (criterion 6); `-<hash8>` disambiguation stays for kept-original collisions (e.g. `logo.png`). The existing `allRaw` guard extends to renamed targets landing on an already-claimed URL. Equal-byte `.webp`-bound sources still dedupe silently first — one byte stream, one destination, nothing overwritten.

- **D6. Source-hash verification order is unchanged.** Bundle-lane bytes still verify against provenance (`sha256(item.bytes-source) !== file.derivative_hash → SITE_MEDIA_DERIVATIVE_MISSING`) before encode; a tampered brand source throws `DERIVATIVE_MISSING` and nothing encodes or writes (criterion 5). Spec brand-assets have no external provenance — the committed map is their record, so tamper surfaces as `SITE_MEDIA_MAP_STALE` (existing behavior, unchanged).

- **D7. Docs.** `site-media-map.md` and `site-media-publish.md` state the encode rule where the `media/brand/` destination layout is described: non-chrome/SEO single-frame PNG/JPEG/TIFF plan and publish as `<stem>.webp` at source dimensions with photo-recipe encode settings; chrome/SEO, declared-logo, non-raster and animated/multipage keep original bytes. No other doc claims the brand extension layout (checked `media-manifest.md`, `resolve-assets.md`, `contracts.md`, `media-asset-integration.md`, `fidelity-gate.md` — all speak of publisher-owned destinations without extension claims).

- **D8. Existing-call-site conversion.** `site-media-publisher.test.ts`'s ~15 sync `computeMediaMap`/`publishMedia` call sites convert to `await` (and `expect(...).rejects.toThrow` for throw-assertions) as part of the implementation — a `Test-Change:` trailer names the file and reason (API async-ification required by map-time encode). No existing expectation changes.

## Read-first

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — publisher: `collect` (~:330), brand-assets lane (~:458), `resolveDestinations` (~:490), `planMedia` (~:519), `publishMedia` (~:630).
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `hasPngAnimation` (:125), encode pipeline (`runPhotoIntake` ~:239-247), `ELIGIBLE_EXTS` (:15).
- `.claude/hooks/tests/site-media-publisher.test.ts` — fixture builders (`makeSpecRoot`, `makeBundle`, `makeProject`, `run`), `writeFile` (:43) to generalize to `Buffer`.
- `.claude/hooks/tests/photo-intake-optimizer.test.ts` — `buildTiff` (:72) to copy for the multipage fixture; C1 recipe test (:113) for the byte-parity addition.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`, `site-media-publish.md` — destination-layout paragraphs to amend.
- `learnings/LESSONS.md` — reviewed; relevant: 2026-09-13 `bun test <path>` needs `./` prefix; 2026-09-13 input-removal doc drift (doc edits land with code).

## Interfaces

- `applyPhotoWebpEncode(pipe: sharp.Sharp): sharp.Sharp` — `photo-intake-optimizer.ts`; callers: `runPhotoIntake`, publisher encode path.
- `rasterEncodeGate(format: string | undefined, bytes: Buffer, pages: number | undefined): string | null` — `photo-intake-optimizer.ts`; callers: `runPhotoIntake` exclusion branch, publisher classify.
- `BRAND_ENCODE_EXTS: ReadonlySet<string>` — `photo-intake-optimizer.ts`; caller: publisher classify + brand-assets membership.
- `computeMediaMap(input): Promise<SiteMediaMap>`, `publishMedia(input): Promise<PublishResult>` — async; all call sites await.
- `checkEmittedUrls(input): CheckFinding[]` — unchanged signature.

## Checklist

### Wave 1

- **U1 — shared encode exports.** Owns `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`. Add `BRAND_ENCODE_EXTS`, `applyPhotoWebpEncode`, `rasterEncodeGate`; rewire `runPhotoIntake`'s inline encode and frame checks through them with identical behavior (same reason strings, same exclusion records, same recipe). Criteria: 7. Dependencies: none.
- **U2 — publisher encode + map planning + docs.** Owns `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`, `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`, `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md`. Implements D2–D6; doc edits per D7. Criteria: 1, 2, 3, 4, 5, 6. Depends on U1 (imports its exports).
- **U3 — test-site async conversion.** Owns `.claude/hooks/tests/site-media-publisher.test.ts` call sites only (new criterion tests are already committed red before implementation). Converts sync calls to `await`; `Test-Change:` trailer on the commit. Criteria: enables 1–6 verification. Depends on U2 (async signatures).

Every wave holds one unit → serial-solo: A implements the plan directly, no workers.

### Affected docs (one line each)

- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — brand destination layout gains the `.webp` encode rule (D7).
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` — publish step 3 destination layout gains the same rule (D7).
- No agent docs, schemas, or other subroutines affected.

## Verification: criterion → proof

New tests are committed red on the leaf branch before product code. All run via `akrogon run-check --name <label> -- bun test --timeout=30000 <file>`; file paths need the `./` prefix (lesson 2026-09-13).

| # | Criterion | Proof (test + command) | Boundary / before → after / failure caught | Size | Rerun trigger |
|---|-----------|------------------------|--------------------------------------------|------|---------------|
| 1 | `map` plans `media/brand/<stem>.webp` from both lanes | New cases in `site-media-publisher.test.ts` (extends `brand lanes` area): bundle `assets/texture.png` + spec `brand/assets/texture-tile.png` (real PNG bytes via `sharp`) → `entries[].url === '/media/brand/<stem>.webp'`. | Publisher map; before: `.png` URL; after: `.webp` URL; catches missing encode classification. | seconds | Any change to `collect`, `resolveDestinations`, or encode ext set. |
| 2 | `publish` writes WebP at source dims, fewer bytes | Same file, publish case: 1732x405 opaque PNG via `sharp({create})` → `publishMedia`; assert `public/media/brand/texture.webp` exists, `sharp().metadata()` = 1732x405 webp, `outBytes.length < srcBytes.length`, `files[].hash === sha256(published)`, `entries[].source_hash === sha256(source)`. | Publish pipeline end-to-end; before: raw `.png` bytes copied; after: encoded `.webp`; catches encode-at-publish gaps, wrong dims, missing derivative hash. | seconds | Any change to publish copy path or encode call. |
| 3 | Kept-original matrix | Same file: bundle `logo.png`/`favicon.svg` (chrome names) + spec lane `mark.png` (design-system `logo:` declared, via `designSystem` input on a temp `design-system.md`), `card.webp`, `animated.png` (APNG bytes, copied fixture literal from `photo-intake-optimizer.test.ts:252`), `multi.tiff` (2-page `buildTiff` copy) → all plan/publish byte-identical originals at original extensions; spec `notes.txt` stays out. | Classification exclusions; before: same (kept) — guards regressions where encode swallows chrome/declared/animated assets. | seconds | Any change to the encode predicate or membership filter. |
| 4 | `check` proven on `.webp`, fails on `.png` | Same file: committed map with `texture.webp`; temp `src/css/site.css` `url('/media/brand/texture.webp')` → `checkEmittedUrls` = []; `url('/media/brand/texture.png')` → `SITE_MEDIA_URL_UNPROVEN`. | URL-provenance gate; before: `.webp` literal unproven; after: proven, `.png` rejected; catches map/check url-set divergence. | seconds | Any change to `checkEmittedUrls`/`provenance` or url formation. |
| 5 | Tampered bundle source → `DERIVATIVE_MISSING`, nothing written | Same file: `map` on a bundle with `texture.png`; overwrite bundle bytes post-map; `publishMedia` rejects `SITE_MEDIA_DERIVATIVE_MISSING:assets/texture.png`; assert no `public/media/brand/*.webp`. | Provenance verify ordering; before: same error (guards that encode doesn't bypass verification or write on failure). | seconds | Any reorder of collect/verify vs encode. |
| 6 | Same `.webp` URL collision → error naming both | Same file: spec lane `tile.png` + `tile.jpg` (distinct bytes, same stem) → `await expect(computeMediaMap(...)).rejects.toThrow(/SITE_MEDIA_NAME_COLLISION.*tile\.png.*tile\.jpg/)`. | `resolveDestinations`; before: `-<hash8>` rename silences it; after: explicit failure; catches silent overwrite of distinct rasters. | seconds | Any change to collision/dedup logic. |
| 7 | Photo output unchanged | (a) Existing `photo-intake-optimizer.test.ts` suite (C1–C6, K1–K6) stays green. (b) New assertion appended to C1: for `big.png`, `fs.readFileSync(output)` byte-equals the literal pipeline `sharp(src).rotate().resize({width:1920,withoutEnlargement:true}).toColorspace('srgb').webp({quality:80,alphaQuality:100}).toBuffer()`. Command: `bun test --timeout=30000 ./.claude/hooks/tests/photo-intake-optimizer.test.ts`. | Optimizer output bytes; before: green baseline; after: must stay identical; catches recipe drift introduced by the shared extraction — a changed recipe now fails the literal-recipe comparison. | minutes | Any change to `photo-intake-optimizer.ts`. |

Red evidence recorded below beside each criterion (filled as tests run). Determinism probe evidence for D2: 6 encodes of one PNG + jpg/tiff pairs → 1 distinct sha256 each (`.pi-command-logs/command-a0f97dda-…log`).

`merge_checks` note: the brief names no whole-run; `checks.cheap` (`framework:verify:cheap` — typecheck + scan layer, includes no bun test file) plus the criterion commands above are the leaf's proof set; `merge_checks.verify` runs at merge per config.

### Red-first evidence

`check brand-raster-webp-criteria-red: 1` (`implementation/check-brand-raster-webp-criteria-red-1792744452257-4061081.log`) — 5 fail, 1 pass on the pre-change head:
- c1 (both-lane `.webp` URLs): red — `.png` URLs planned.
- c2 (publish WebP at source dims): red — `.png` bytes copied.
- c3 (kept-original matrix): red — `card.webp`/`animated.png`/`multi.tiff`/`mark.png` not in the map (membership filter).
- c4 (`check` proven `.webp` / unproven `.png`): red — `SITE_MEDIA_URL_UNPROVEN` for `/media/brand/texture.webp`.
- c6 (`.webp` collision names both): red — no error, distinct `.png`/`.jpg` destinations.
- c5 (tampered source → `DERIVATIVE_MISSING`, nothing written): **green at baseline** — the ordering it guards (provenance verify before any write) already exists; the new behavior it must keep holding through is the encode path inserted after that verify.

`check photo-intake-recipe-parity: 0` (`implementation/check-photo-intake-recipe-parity-1792744452487-4061084.log`) — C1 with the literal-recipe byte-parity assertion green at baseline by design; it is the extraction guard for criterion 7, not new behavior.

Determinism probe (D2): `bun -e` in-worktree, 6 encodes of a 1732x405 PNG plus jpg/tiff pairs → 1 distinct sha256 each; log `.pi-command-logs/command-a0f97dda-e7bc-44c5-8321-77b28069d0d3.log`.

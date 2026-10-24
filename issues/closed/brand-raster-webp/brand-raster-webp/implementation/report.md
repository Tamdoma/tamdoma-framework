# Implementation report: brand-raster-webp

Serial-solo run (plan: every wave holds one unit). No workers, no sub-briefs.

## Refresh

- Fetched `origin`; rebased `brand-raster-webp` onto `origin/main`.
- Prior base `3bd424ed8a`, new base `87fef09cf` (4 upstream commits, none touching owned surfaces).
- Prior head `7d90bc11f` (test commit), final head `cf900d022`.

## Commits

- `69b98238d` test: red-first criterion tests (6 cases + C1 recipe-parity assertion), planned in plan.synthesis.
- `3658b1d07` feat(photo-intake): `applyPhotoWebpEncode`, `rasterEncodeGate`, `BRAND_ENCODE_EXTS` exported; `runPhotoIntake` rewired through them; kill-test `.toFile(tmpAbs)` patch anchor preserved.
- `cf900d022` feat(site-media-publisher): map-time brand encode, `.webp` planning, async API, collision rule, docs; plus the optimizer `type Sharp` import folded in here (intended for the U1 commit — see Notes).

## Changed files

- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — shared encode exports (D1, D4 gate); recipe unchanged.
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `encodeBrandRaster` predicate; brand-assets membership widened to `BRAND_ENCODE_EXTS`; `PlannedItem.sourceHash`/`hash` split; `.webp` collision error naming all claimants; `collect`/`planMedia`/`computeMediaMap`/`publishMedia` async; CLI `map`/`publish` awaited; `entries[].source_hash` = source hash, `files[].hash` = published-derivative hash.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`, `site-media-publish.md` — encode rule documented at the brand destination layout, `SITE_MEDIA_NAME_COLLISION` error row added.
- `.claude/hooks/tests/site-media-publisher.test.ts` — sync call sites → `await`, throw-assertions → `rejects`; `og-card.webp` replaces `card.webp` in the kept-original fixture.
- `.claude/hooks/tests/photo-intake-optimizer.test.ts` — C1 literal-recipe byte-parity assertion.

## Criterion proofs (all on head cf900d022)

| # | Criterion | Test | Command | Result |
|---|-----------|------|---------|--------|
| 1 | `.webp` planning, both lanes | `brand-raster-webp: encodable brand rasters plan media/brand/<stem>.webp from both lanes` | `bun test --timeout=30000 ./.claude/hooks/tests/site-media-publisher.test.ts` | green — `check site-media-publisher-suite: 0` (35 pass) |
| 2 | publish WebP, source dims, smaller | `brand-raster-webp: publish writes WebP at source dimensions smaller than the PNG source` | same | green — 1732x405 webp, 1368 B < 10902 B PNG, `files[].hash` = derivative sha256 |
| 3 | kept-original matrix | `brand-raster-webp: chrome, declared, non-raster and animated or multipage keep original bytes` | same | green — declared `mark.png`, chrome `og-card.webp`/`logo.png`/`favicon.svg`, APNG, multipage TIFF all byte-identical |
| 4 | `check` proven `.webp` / fails `.png` | `brand-raster-webp: check proves the planned .webp URL and fails the source .png URL` | same | green |
| 5 | tampered source → `DERIVATIVE_MISSING`, nothing written | `brand-raster-webp: tampered brand source fails SITE_MEDIA_DERIVATIVE_MISSING and nothing is written` | same | green |
| 6 | `.webp` collision names both | `brand-raster-webp: two brand sources colliding on one .webp URL fail naming both` | same | green — `SITE_MEDIA_NAME_COLLISION:tile.webp <spec>/tile.png vs <spec>/tile.jpg` |
| 7 | photo output unchanged | whole `photo-intake-optimizer.test.ts` incl. C1 + literal-recipe byte equality | `bun test --timeout=30000 ./.claude/hooks/tests/photo-intake-optimizer.test.ts` | green — `check photo-intake-suite: 0` (15 pass) |

End-to-end consumer proof: `media-intake-spine.test.ts` stage 6 (map → publish → check → astro build) green — `check media-intake-spine: 0` (18 pass).

Checks receipt: `akrogon verify` on `cf900d022` → `verify cheap: 0` → **verify leaf green**.

Logs under `implementation/check-*.log`.

## Wall time

- `bun test site-media-publisher.test.ts` — ~3 s (seconds).
- `bun test photo-intake-optimizer.test.ts` — ~0.6 s (seconds).
- `bun test media-intake-spine.test.ts` — ~2.5 s (seconds).
- `akrogon verify` (checks.cheap fresh checkout) — ~2 min (minutes).

## Notes / limitations

- **Test correction folded into the product commit:** the red-first c3 fixture named a non-chrome `card.webp` expecting kept-original membership; plan D4 keeps non-chrome `.webp` outside the brand lane (B-F3 membership unchanged), so the fixture became `og-card.webp`. Corrected per the test-writing exception; the `Test-Change:` trailer names it. It sits inside the same commit as the U2/U3 changes rather than its own commit.
- **Type-import fix commit placement:** the `type Sharp` import fix in `photo-intake-optimizer.ts` landed inside `cf900d022` (amended to the wrong commit during rebase cleanup) instead of the U1 commit `3658b1d07`. Functionally complete; history slightly muddled.
- **Sequential encode:** brand items encode one at a time inside `collect`. Lane sizes are small (brand assets); no parallelism added per YAGNI.
- **Encode-failure fallback:** an encodable-extension raster whose metadata probes but whose encode throws keeps original bytes (unprobable raster is byte cargo). Deliberate: the map stays writable rather than halting on a single malformed member.
- Spec-lane brand-assets have no external provenance record, so source tampering there surfaces as `SITE_MEDIA_MAP_STALE` on publish (existing semantics, criterion 5's bundle-lane `DERIVATIVE_MISSING` covers the recorded-hash case).
- No env vars required; `akrogon status` showed no `Missing:` lines. No grants consumed.

## 2026-10-23 check.repair by B

Fixed review B F1: declared bundle logos now use the existing bundle identity conversion before the encoding exemption check. Regression commit `845753a2f` fails before the fix, and product commit `42a339ffc8c4ffd7fcdaca9ecaa8a52126d7f091` passes it. No other Fixes were present.

The planned full publisher command ran red before repair (`check repair-b-logo-red: 1`, 35 pass/1 fail) and green after (`check repair-b-logo-green: 0`, 36 pass). Consumer proof `check repair-b-spine: 0` has 18 pass. `akrogon verify` on `42a339ffc8c4ffd7fcdaca9ecaa8a52126d7f091` reports `verify cheap: 0` and leaf green. The unchanged optimizer retains its earlier green criterion-7 proof. Exact log paths and the repair details are in `review-B.md`.

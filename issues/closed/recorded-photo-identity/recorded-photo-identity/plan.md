# Plan: recorded-photo-identity

Slot A synthesis, 2026-11-21. Brief: #743 — the media publisher resolves a page
image named by its managed photo-record path (`photo-map.json` `output_path` or
`source_path`), so mockup-enriched, direct and missing-slots-repair fills
publish instead of halting `SITE_MEDIA_DERIVATIVE_MISSING`.

## Decisions

- D1 — Photo-record lane in `collect`, reviewed branch, after the bundle lookup
  and the brand-assets lookup and before the generic
  `SITE_MEDIA_DERIVATIVE_MISSING` throw (design order: bundle, brand, photo
  record). The candidate key is `identity.replace(/^\/+/, '')`, the same
  normalization the brand lane uses. A new `poolByOutput` map keys photo-map
  entries by `output_path`; `poolBySource` already keys by `source_path`.
  `poolByOutput.get(rel) ?? poolBySource.get(rel)` selects the entry, so a path
  equal to both kinds resolves as the output-path kind (deterministic, matches
  the design's listing order). A path no record names keeps today's verdict:
  `SITE_MEDIA_DERIVATIVE_MISSING:<identity> reviewed assignment is not in the
  reviewed bundle (or no --bundle-root was given)`.
- D2 — Hash pinning by path kind: an `output_path` identity requires the
  assignment `derivative_hash` to equal `entry.output_hash`; a `source_path`
  identity requires it to equal `entry.source_hash` (the assigner hashes the
  bytes at `media_path`, and `source_path` bytes are the raw upload). Mismatch
  fails `SITE_MEDIA_DERIVATIVE_MISSING:<identity> recorded hash <assigned> but
  photo-map <kind> <expected>` — the detail distinguishes the new refusal from
  the generic no-record throw.
- D3 — For both kinds the bytes at `entry.output_path` must hash to
  `output_hash` before planning (re-check at publish time comes free from the
  committed-map recompute). Missing bytes fail `no bytes at <output_path>`;
  drifted bytes fail naming `output_hash`; an `output_path` escaping
  `MANAGED_PHOTOS_REL` fails `output_path escapes the managed pool` — the same
  refusal shapes the pool lane already uses.
- D4 — The planned item for a photo-record fill is the pool item shape:
  `source: 'pool'`, `kind: 'photo'`, `hash`/`sourceHash` = sha256 of the
  verified output bytes, `rawUrlPath = mediaRoot + 'photos/' +
  underPrefix(output_path, MANAGED_PHOTOS_REL)`, `ext` from `output_path`,
  followed by `derivePhotoItem` for width candidates. Entry key stays the
  verbatim assignment `source_identity` (data rewrites and provenance read
  it), so a `/.spec/...` spelling and a no-slash spelling are different keys.
- D5 — Canonical item for an identity shared by a reviewed fill and a pool
  pick (criterion 4): `push` dedupes by identity, so the item must be
  identical whichever lane plans it first. The photo-record item's `revision`
  is `peer?.pool_revision ?? poolMap.revision`, where `peer` is a non-reviewed
  assignment in the same manifest whose `source_identity` equals the stripped
  identity (pool identities never carry a leading slash, so `rel` covers both
  spellings). With the pool pick's own revision, the first-planned item equals
  the item the pool lane would plan, so both assignment orders produce the
  same `entries[key]`. Both assignments still validate independently: the
  reviewed fill is checked against `source_hash` in the photo-record lane and
  the pool pick against `output_hash` in the pool lane, each before its own
  `push`.
- D6 — `containedIdentity` is unchanged: the bundle closure keeps filtering on
  the verbatim identity (a managed path can never resolve under
  `bundleRootAbs`), so a reviewed photo-record fill adds nothing to the
  reviewed-bundle closure. Bundle-first ordering means a bundle copy always
  wins the destination slot; a re-encoded managed copy with different bytes
  then reaches the same `.webp` `rawUrlPath` as a second claimant and the
  existing `resolveDestinations` `.webp` guard throws
  `SITE_MEDIA_NAME_COLLISION` naming both identities. No new code path.
- D7 — `site-media-map.md` Step 2 `entries` bullet: extend the verbatim
  reviewed-assignment enumeration with the photo-record case (a `media_path`
  naming a `photo-map.json` `output_path` or `source_path`, resolved through
  the record, the assignment hash checked against the record's hash for that
  path kind, publishing the recorded derivative). No recording holds this
  sentence (design, B search 2026-11-21) → no re-record.
- D8 — No change to `image-slot-assignment.ts` (brief exclusion; `reviewed`
  stays exempt from `shared_identity`), no composer instruction change
  (design pick 2a), no producer name on the error, no Buffalo data
  (signpost 6a).

## Read-first

- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — `collect`
  reviewed branch (~line 552), `poolBySource`/`readPhotoMap`, `resolveDestinations`,
  `derivePhotoItem`, `underPrefix`.
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `PhotoMap`,
  `PHOTO_MAP_REL`, `MANAGED_PHOTOS_REL` (entries carry `source_path`,
  `source_hash`, `output_path`, `output_hash`, no leading slash).
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `assign` reviewed
  fill: `source_identity` = `media_path` verbatim, `derivative_hash` = sha256 of
  resolved bytes, `pool_revision: 'reviewed'`; `resolveMediaBytes` walks
  `compositions_dir` ancestors. Read-only.
- `.claude/hooks/tests/site-media-publisher.test.ts` — helpers `makeSpecRoot`
  (photo-map entries: `source_hash = sha256('source-of-' + sourceRel)`,
  `output_hash = sha256(output bytes)`), `makeBundle` under
  `spec/.spec/shared/mockup`, `makeManifest`, `assignImageSlots` import.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — Step 2
  `entries` bullet being extended.
- `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md` —
  repair fills write `media_path = assigned.source_identity` verbatim (the
  no-slash `source_path` writer of criterion 4). Context only, not edited.
- `issues/chart/composition-contracts/forks/contracts.md` — leaf contract.
- Issue #743 — the halt line and the managed-tree spelling.

## Interfaces

- In: `PublisherInput` (unchanged), `AssignedImage` (unchanged), `PhotoMap`
  entries (`source_path`, `source_hash`, `output_path`, `output_hash`).
- Out: `SiteMediaMap.entries[verbatim identity]` with the pool item shape;
  `SITE_MEDIA_DERIVATIVE_MISSING` and `SITE_MEDIA_NAME_COLLISION` error texts.
- Reused: `readPhotoMap`, `poolBySource`, `derivativeMissing`, `underPrefix`,
  `derivePhotoItem`, `push`/`seen` dedupe, `resolveDestinations`.

## Units / waves

Serial-solo: one unit. U1 owns the whole leaf surface; splitting the
one-sentence doc edit off would add coordination for a five-line change.

- U1 — `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`
  (reviewed-branch photo-record lane + `poolByOutput`),
  `.claude/hooks/tests/site-media-publisher.test.ts` (new cases),
  `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`
  (`entries` sentence). No shared test resource; no dependency on other units.

## Doc checklist

- Agent doc: `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md`
  — `entries` bullet names the photo-record case (D7).
- `site-media-publish.md` error table stays accurate (`SITE_MEDIA_DERIVATIVE_MISSING`
  wording unchanged in kind). No other agent or human doc is affected.

## Criterion proofs

Proof command for C1–C4 (all four cases live in the brief's named file):
`akrogon run-check --name plan-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`
The runner exists at `AKROGON_BASE` (`bun test`, toolkit `bun:test`). Size:
seconds. Rerun trigger: any edit to `site-media-publisher.ts`,
`image-slot-assignment.ts`, `photo-intake-optimizer.ts`, or the test file and
fixtures. No model or outside stage — no recording or replay applies.

- C1 (output_path + source_path fills map and publish `output_hash` bytes;
  assigner and publisher agree on one identity): real boundary — the real
  `assignImageSlots` writes `assignment-manifest.json` from a custom
  composition `media_path`, then `computeMediaMap`/`publishMedia` run over
  tmpdir spec/bundle/project trees with real WebP bytes. Before: managed-path
  fill halts `SITE_MEDIA_DERIVATIVE_MISSING`. After: `entries[verbatim]`
  carries `/media/photos/hero/buffalo-aaaa1111.webp` and
  `public/media/photos/hero/buffalo-aaaa1111.webp` hashes to `output_hash`;
  the src/data value rewrites. Failure caught: #743's halt. Tests:
  `a reviewed fill naming the photo-map output_path publishes the recorded
  derivative` (bundle bound, byte-identical bundle copy referenced — the real
  Buffalo shape, dedupe onto one destination) and `a reviewed fill naming the
  photo-map source_path publishes the recorded derivative` (hash pinned to
  `source_hash`, bytes published from `output_path`).
- C2 (mismatch by path-kind hash, drift, unrecorded path, preserved verdicts):
  before/after — wrong-hash assignments and drifted bytes throw
  `SITE_MEDIA_DERIVATIVE_MISSING:<identity>`; unrecorded paths keep the generic
  message. Failure caught: a managed path publishing bytes the record did not
  approve. Tests: `photo-record fills fail SITE_MEDIA_DERIVATIVE_MISSING on
  hash mismatch, drift and unrecorded paths` — output_path + wrong hash
  (asserts `recorded hash` detail), source_path + `output_hash` value (proves
  the path-kind hash is selected, not any hash in the record), drifted
  `output_path` bytes (asserts `output_hash` detail), unrecorded
  `web/photos/ghost.webp` (generic verdict). Existing cases already prove the
  preserved verdicts: `reviewed assignment resolves bundle bytes by
  delivered_path; missing or mismatched fails`, `reviewed assignment outside
  bundle and brand lane fails by name`, `bundle wins over brand lane…` —
  named, no new cases.
- C3 (bundle copy + re-encoded managed copy → `SITE_MEDIA_NAME_COLLISION`):
  real `assignImageSlots` writes both fills, `computeMediaMap` with the bundle
  bound rejects. Before: the managed fill throws DERIVATIVE first (never
  reaches destination resolution). After: collision naming both identities.
  Failure caught: silent overwrite of one destination by different bytes.
  Test: `bundle copy and re-encoded managed path reaching one .webp
  destination halt SITE_MEDIA_NAME_COLLISION`.
- C4 (repair fill + pool pick, one no-slash `source_path` key, both orders
  canonical): real `assignImageSlots` produces `[reviewed fill, pool pick]` on
  one `source_path`; `computeMediaMap` runs on the manifest, then on the
  manifest with `slots` reversed. Before: the fill throws. After: one
  `entries[source_path]` (url `/media/photos/…`, `source_hash` = sha256 of the
  output bytes, `revision` = `poolrev01`), `mapB` deep-equals `mapA`, publish
  writes `output_hash` bytes once. Failure caught: order-dependent entries or
  an unvalidated assignment slipping through dedupe. Test: `a repair fill and
  a pool pick sharing one source_path publish one canonical entry in both
  orders`.

### Decision-condition check

- D2's refusals (both path kinds): T3 cases — red at planning because today's
  throw is the generic no-record message, not the `recorded hash`/`source_hash`/
  `output_hash` detail the assertions name (recorded below).
- D3's drift refusal: T3 drift case — same red mechanism. The
  `underPrefix`/`no bytes` refusals share the pool lane's proven shape; traced
  reason: photo-map entries are written by `photo-intake-optimizer` under
  `MANAGED_PHOTOS_REL` and the test pool has no writer for an escaping
  `output_path`, so the guard is defensive only — traced, no case.
- D6's collision: T4 — red at planning because today the managed fill throws
  `SITE_MEDIA_DERIVATIVE_MISSING` inside `collect`, before
  `resolveDestinations` ever runs (recorded below).
- D5's canonicality + independent validation: T5 — red at planning because the
  fill throws today (recorded below). The "each assignment validated"
  condition is enforced by construction: each lane's hash check runs before
  its `push`, and dedupe happens inside `push` after validation; T3's
  source-kind mismatch case proves the reviewed lane's own check fires.
- Bundle/brand precedence (D1 order): disjoint key sets make order
  observationally irrelevant — a managed path never resolves under
  `bundleRootAbs` (`containedIdentity` only maps paths inside the bundle root)
  and never lands under `BRAND_ASSETS_REL` (`brandByPath` is keyed by files
  walked inside that dir). Traced, no case; the existing `bundle wins over
  brand lane` test keeps the precedence regime intact.
- Verbatim keying (D4): T1 asserts `map.entries[mediaPath]` for the
  `/.spec/...` spelling; T5 asserts the no-slash spelling. Both spellings can
  coexist as separate keys — intended (D4), the criterion-4 key is the shared
  string form only.
- Freshness between assign and publish: `derivative_hash` recorded at assign
  is re-checked at map time against the record (D2) and the live bytes (D3);
  publish's committed-map recompute re-runs the same checks — any drift
  between assign and publish fails. Covered by T3's drift case.

## Red record (plan.synthesis, before product code)

`check plan-tests: 1 implementation/check-plan-tests-1795246865332-1482377.log`
(`akrogon run-check --name plan-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`,
exit 1: 45 pass, 5 fail — all existing cases green, all five new cases red).

- C1 output_path case — `computeMediaMap` threw
  `SITE_MEDIA_DERIVATIVE_MISSING:/.spec/shared/business/media/web/photos/hero/buffalo-aaaa1111.webp
  reviewed assignment is not in the reviewed bundle` (missing photo-record lane).
- C1 source_path case — same throw on
  `/.spec/shared/business/media/photos/hero/buffalo.jpg`.
- C2 case — first assertion expected
  `/SITE_MEDIA_DERIVATIVE_MISSING:[^\s]+ recorded hash/`; received the generic
  `reviewed assignment is not in the reviewed bundle` throw. (All four
  refusals are unproven while the lane is absent.)
- C3 case — expected `SITE_MEDIA_NAME_COLLISION`; received
  `SITE_MEDIA_DERIVATIVE_MISSING:/.spec/shared/business/media/web/photos/x.webp
  reviewed assignment is not in the reviewed bundle` (the managed fill throws
  inside `collect` before `resolveDestinations` runs).
- C4 case — `computeMediaMap` threw `SITE_MEDIA_DERIVATIVE_MISSING:` on the
  no-slash `source_path` fill before the canonical-entry assertions ran.

Intended reds for the missing behavior only — never compared against product
code at this phase.

## Verification

1. `akrogon run-check --name plan-tests -- bun test --isolate ./.claude/hooks/tests/site-media-publisher.test.ts`
   — red at planning on the four new tests; recorded above.
2. Same command green after U1's implementation (implement phase; the leaf's
   `checks` gate `cheap` covers `akrogon guard own-modules` +
   `bun run framework:verify:cheap`).

## Implementation notes

- 2026-11-21 (F1, check.repair) — Preserve the byte-copy behavior of recorded logos in both the photo-record lane and its staged bundle mirror. C1 in brief.md requires both recorded paths to publish bytes matching output_hash with the bundle bound. The existing publisher test command runs the ICO reproduction.

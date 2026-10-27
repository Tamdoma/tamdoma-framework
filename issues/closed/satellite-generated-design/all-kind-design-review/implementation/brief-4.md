# U4 — prepare: variety unit shape + package-drift leg (plan D4)

## 1. Goal

`prepare-rendered-review.ts` emits the `network-variety` unit (renamed from `homepage-variety`), drops pinned-module/renderer-version machinery, and stales peer captures on package drift. Plan decision D4. U2 (records) and U1 (capture) already landed: `site_review_schema` import dropped from records' consumer surface where noted below.

## 2. Numbered acceptance criteria

1. `CAPTURE_CONTRACT_VERSION` = `'6'`.
2. The emitted `PrepareUnit` is renamed `unit_type`/`unit_id` to `network-variety`/`network-variety-pair-pair`; `source` field in request emission is already `'network-variety'` (U2 did it); `unit_id` for the variety unit = `network-variety-pair-pair`.
3. Delete: `expectedProfileVersion`/`loadRendererVersions`/`RENDERER_VERSION` machinery, `pinned_modules` on `PrepareUnit`, `pinnedModuleIndex`/`renderedPinnedModules`/`moduleIndex`/`build_modules`/`variant_slots`/`renderer_version`/`profile`/`module_plan` keys on `RenderSpec`.
4. `RenderSpec` gains `page_kinds: PageKind[]` = `sitemapKinds(sitemap)`; `pages` gains `menu_states` for `phone-menu-open` jobs; spec json keeps `state`/`states` where the review doc reads it.
5. `peerCaptureCurrent` gains the package-drift leg: a peer's capture manifest `site_package_hash` must equal live `sitePackageHash`/`sitePackageHashSync` when `hasSitePackage(peerRoot)`; missing or mismatched → not current. Factor the manifest read through `satellite-review-records`'s capture-manifest package-hash reader if U2 exported one (check `captureManifestPackageHash`); else keep a local reader.
6. Delete the `captureManifestModules`/`captureManifestProfileHash` helpers and their `stalePeer`/`peerManifestsFresh` call paths; peer freshness now comes only from capture hashes + package drift.
7. `writeDesignRequest` and `readRepairState` keep their shapes; `designedPeerRoots`/`allSites`/`sitemap`/`captureManifestPath`/`captureHashes`/`treeHashOrEmpty`/`hashFileBytes` helpers stay.
8. The variety unit is emitted whenever `allSites.length >= 2` — including packaged sites that also keep `sites.has` (peer freshness now includes package drift; do not emit ONLY for pooled).
9. Typecheck: `bun run hooks:typecheck` reports zero errors in `prepare-rendered-review.ts`. Downstream consumers (`verify-rendered-review.ts`, `run-fixture-network.ts`, recorder) may still be type-red — that is U5/U7's job.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (826 lines)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (landed U2 shape: `VarietyPair.state`/`page_kind`, `sitePackageHashSync`, `captureManifestPackageHash` if exported)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (manifest `site_package_hash` now present)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`.
- Consumes: `sitemapKinds`, `hasSitePackage`, `sitePackageHash`/`sitePackageHashSync`, `captureManifestPackageHash` (check U2's exports — `grep -n 'export' satellite-review-records.ts | grep -i package`); `PrepareUnit`, `RenderSpec` shape consumed by verify (U5) and recorder (U8).
- Produces: `RenderSpec.page_kinds`; `PrepareUnit` without `pinned_modules`.
- Lands first (W2): U1, U2 (committed). Shares no test resources with U5/U6.

## 5. Do-not, reasons and exceptions

- Do not touch verify-rendered-review.ts, any other script, doc, or test.
- Do not emit the variety unit only under pooled conditions — it must emit for every `allSites.length >= 2`.
- Do not keep `stalePeer`/`peerManifestsFresh` logic — deleted in U2; peer currency is package-hash drift + capture-hash equality.
- Do not add fields not listed.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read the file fully; map each `pinned`/`module`/`profile`/`renderer_version` line to delete.
2. Bump `CAPTURE_CONTRACT_VERSION`, rename the unit, add `page_kinds` and `menu_states`.
3. Rework `peerCaptureCurrent` for the package-drift leg.
4. `bun run hooks:typecheck` — zero errors in this file.
5. Commit only this file.

Advisory size: 1 file, under 20 turns.

## 7. Commands

- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

The unit shape, version, page_kinds/menu_states and peer-drift leg land; typecheck clean for this file; commit on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

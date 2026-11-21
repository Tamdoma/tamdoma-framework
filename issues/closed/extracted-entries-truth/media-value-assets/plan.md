# Plan: media-value-assets

Port of #749 item 2 (signpost 2a, per mechanism adapted to main): in `check-extracted-entries.js`, a root-relative value with a media extension classifies as `asset` whatever its leaf name, so `image.candidates[].url=/media/heater-640w.webp` resolves under the asset root (`leafMediaResolves` maps it to `<asset-root>/public/media/heater-640w.webp`) instead of being route-checked.

## Decisions

- **D1** — `leafRoleOf(leafPath, path, roles, value)` gains a `value` parameter; an undeclared leaf whose value is a root-relative media file returns `'asset'` before name-based classification, verbatim from Buffalo Exterminators `61909e327`:
  `MEDIA_VALUE(value) = typeof value === 'string' && /^\/(?!\/)/.test(value.trim()) && MEDIA_EXT.test(value.trim())`.
- **D2** — Media extension list: reuse the existing `ASSET_EXT` (`/\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|pdf|ico)$/i`) from `design-create-compositions/scripts/lib/candidate-binding.js` — already imported into `check-extracted-entries.js`; it is the same list Buffalo's `MEDIA_EXT` holds and the list `checkLeafTargets` already inlines. Add it to `candidate-binding.js`'s `module.exports` and use it for both `MEDIA_VALUE` and the inline regex at the `checkLeafTargets` link branch. (Design open question answered: reuse the existing list.)
- **D3** — Call-site adaptations (all three `leafRoleOf` callers gain the value, verbatim port):
  - `collectValues`: `leafRoleOf(..., roles, node)`.
  - `checkLeafTargets`: `leafRoleOf(..., roles, value)`.
  - `valueBinding` `allSkipped` filter in `main`: `leafRoleOf(path, path, sectionRoles, leafValue)`.
- **D4** — The `pathLike` regex change inside the same Buffalo hunk (`/^\//|/^\./` → `/^\.?\.?\//`, no `#`) is the `path-like-copy` leaf's change per the design's explicit split; this leaf keeps main's current regex. No other hunk of `61909e327` ports here (steps order, shown rule, producer labels, variant lookup each have own leaves or are already on main).
- **D5** — Fixture `test/check-extracted-entries/media-candidates/` ports Buffalo's case verbatim (three files `data/page.json` pass, `data/page-missing.json` fail) plus one new run `data/page-route.json` (`candidates[].url=/contact/`, a route present in `ia.md`) proving root-relative route values stay route-checked. One case dir, three runs.

## Read-first

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `leafRoleOf` :282, `collectValues` :296, `checkLeafTargets` :696 (`leafRoleOf` call :702, link branch :708), `valueBinding` `allSkipped` :1034, `leafMediaResolves` :662.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `ASSET_EXT` :175, `module.exports` :1068.
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` — fixture contract (`fixture.json` `runs[]`, `--asset-root <copied-root>`).
- Buffalo source (read only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show 61909e327 -- .claude/skills/dev-build-astro/scripts/check-extracted-entries.js` and `.../test/check-extracted-entries/media-candidates/*`.

## Interfaces

- `leafRoleOf(leafPath, path, roles, value)` → `'asset' | 'link' | 'structure' | 'copy'`; existing callers pass scalars/objects at the positions D3 names.
- `checkLeafTargets(entry, roles, routes, assetRoot, report, cons)` — unchanged signature; its `role === 'asset'` branch gains coverage of root-relative media values on non-media-named leaves (`url`).
- `leafMediaResolves(value, assetRoot)` — unchanged; `/media/x` → `<asset-root>/public/media/x` via `mediaBindingValue`.
- `ASSET_EXT` added to `candidate-binding.js` `module.exports`; imported symbol in `check-extracted-entries.js` requires.

## File/criterion checklist — serial-solo (every wave holds one unit)

W1 — fixture `test/check-extracted-entries/media-candidates/` (new dir, 12 files incl. `public/media/heater-640w.webp` empty file, `components/comp-section-image.astro` Props stub). Already written and committed red ahead of product code on this branch.
W2 — `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (D1, D3) and `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`module.exports` adds `ASSET_EXT`).

Docs affected: none — the checker's header comment already describes the value-shape rule generally; the `leafRoleOf` inline comment gains one sentence for the value-shape case (Buffalo carries it verbatim).

## Done-criterion proof

Criterion (#749 item 2, mechanical): a root-relative media value with its file under the public root passes; the same value with the file absent fails as unresolved; a root-relative route value is still route-checked.

- Test: `media-candidates` fixture case, runs 1–3 in `fixture.json`.
- Command: `bun run test:check-extracted-entries` (the command the brief names; suite runner exists at `AKROGON_BASE`).
- Observation: run 1 `data/page.json` exits 0 with no findings; run 2 `data/page-missing.json` exits 1 with exactly `plumbing work unresolved-ref image.candidates[0].url=/media/missing-640w.webp dev-extract-batch`; run 3 `data/page-route.json` exits 1 with exactly `plumbing work unresolved-ref image.candidates[0].url=/contact/ dev-extract-batch`.
- Boundary observed: `checkLeafTargets` leaf classification → `leafMediaResolves` under `--asset-root` vs `leafTargetVerdict` against the route set — the real product surface (fixture subprocess runs the shipped checker, not a helper).
- Product failure caught: extracted `images[].candidates[].url` values rejected as unresolved routes (the #749 defect) or accepted without the file existing.
- Size: seconds. Rerun trigger: any edit to `check-extracted-entries.js`, `candidate-binding.js`, `section-contract.js` roles, or the fixture dir.
- Intended red (recorded before product code): run 1 fails `expected exit 0, got 1: plumbing work unresolved-ref image.candidates[0].url=/media/heater-640w.webp dev-extract-batch` — kept log `check-media-fixture-red`.

## Condition check (done-criterion conditions vs decisions)

- **C1** A root-relative media value must resolve as media, never reach `leafTargetVerdict`. Decision D1 is the classifier; violating it (no `MEDIA_VALUE` check) makes run 1 fail — shown red by `check-media-fixture-red` (the decision absent is the violation). Case: `media-candidates` run 1.
- **C2** A root-relative media value whose file is absent must still fail. D1's `'asset'` role routes to `leafMediaResolves`, which requires `fs.existsSync(assetRoot + '/public' + value)`. Case: run 2 (`missing-640w.webp`, file never created). Violation shown: absent `MEDIA_VALUE`, `/media/missing-640w.webp` is also route-bad, so run 2 stays red on main for the wrong reason; run 2's discriminating proof is `expectCount: 1` plus the exact finding text under the media branch.
- **C3** A root-relative route value (no media extension) is still route-checked. `MEDIA_VALUE` requires the extension; `/contact/` stays `copy` → link branch → `leafTargetVerdict` → routes. Case: run 3.
- **C4** Nothing else in the checker's walks regresses: `collectValues` skip-set and `valueBinding` `allSkipped` reclassify the same values consistently (D3 passes the value in all three sites; a fourth latent caller does not exist — verified by grep: `leafRoleOf(` at :296, :702, :1034 only). Case: whole fixture suite green.

## Implementation notes

- 2026-11-21 check.fix (B F1): the criterion's route clause proved only that a route-set miss still fails, not that a route lookup happens (a break forcing root-relative values through the media branch reproduced the same `unresolved-ref` on `/cart/add`). Added run `data/page-route-valid.json` (`candidates[0].url=/contact/`, a route in the fixture IA, absent under `public/`): passes only through `leafTargetVerdict`'s route hit, shown red under the deliberate media-branch break, green on the repaired head. Keeps the `/cart/add` miss case.

## Notes for review

- `leafRoleOf` reads `roles.get(...)` unconditionally at the `url` line, so `roles === null` would throw; `fieldRolesOf` only returns null or a Map and both call sites reach `leafRoleOf` with a Map in this fixture (the composition carries no `shape`/`content_atoms`, so `declaredSectionRoles` is `[]` and `roles` is the empty Map). Ported unchanged; no new guard.
- Grants: none needed. Env: none. Live calls: none. Paid runs: none.

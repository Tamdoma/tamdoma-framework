# Implementation report: hero-photo-width

Serial-solo run (plan: every wave holds one unit). Base `e5f8edf389f225d0588e51449fb39f9e35b9945c`, head `520fb175c5`. No refresh needed (branch already on current main at pass start and end). No grants drawn; no env vars; no paid or live operations.

## Commits

- `e699071ffd` tests first, red at base: `test/photo-display-bound.test.ts` (new, criterion 1) and the criterion-2 `sizes` property rewrite in `test/site-dist-photos.test.ts`. `Test-Change` trailers on both paths.
- `51c5d52510` product change (U2): `scripts/render-page.ts` `photoImg` emits `style="max-width: min(100%, <W>px); max-height: <H>px"` and `sizes` bound `(min-width: <W>px) <W>px, 100vw` (eager) / `auto, (min-width: <W>px) <W>px, 100vw` (lazy).
- `e74161e7c0` release (U3): `RENDERER_VERSION` 1.18.1, frozen bundle `renderers/1.18.1/` + `test/fixtures/renderer-expectations/1.18.1.json` via `scripts/freeze-renderer.ts`, `SKILL.md` `New sites use 1.18.1`.
- `520fb175c5` `audit-evidence/manifest.json` recaptured at 1.18.1 (repair for a red `checks` lane, below).

## Changed files

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — the bound emission.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — version bump.
- `.claude/skills/dev-render-satellite/renderers/1.18.1/` — frozen bundle + assets + closure/runtimes.
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.18.1.json` — recorded expectations.
- `.claude/skills/dev-render-satellite/test/photo-display-bound.test.ts` — new criterion-1 proof.
- `.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` — criterion-2 property assertions + docstring.
- `.claude/skills/dev-render-satellite/SKILL.md` — `New sites use` line.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` — recaptured keys/versions.

## Checks and proofs

| Command | Commit | Result |
| --- | --- | --- |
| `bun test ... photo-display-bound.test.ts` (crit1) | `e74161e7c0` | green — box 1599x1066 ≤ source at 1920x1000; 264 ≤ 360 at 360x800; currentSrc, intrinsic size, rect logged (`check-crit1-head-…-1673653.log`) |
| `bun test ... site-dist-photos.test.ts` (crit2) | `e74161e7c0` | green, 12/12 (`check-crit2-head-…-1674376.log`) |
| `bun test ... package-freeze.test.ts` (crit3) | `e74161e7c0` | green, 5/5 (`check-crit3-freeze-…-1663014.log`) |
| `git diff --stat <base> -- renderers/` (crit3) | `e74161e7c0` | lists only `renderers/1.18.1/` (`check-crit3-renderers-diff-…-1663971.log`) |
| `grep "New sites use 1.18.1" SKILL.md` (crit3) | `e74161e7c0` | green (`check-crit3-skill-version-…-1664194.log`) |
| `test -f .../renderer-expectations/1.18.1.json` (crit3) | `e74161e7c0` | green (`check-crit3-expectations-…-1664365.log`) |
| `bun test ... operator-photos-e2e.test.ts` (collateral scan) | `51c5d52510` | green, 4/4 — pinned to frozen pooled bundle, literals unaffected (`check-e2e-collateral-…-1626806.log`) |
| `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` | `e74161e7c0` | froze 1.18.1, 5 closure files (`check-freeze-…-1652586.log`) |
| `bun run chain-evidence:capture` | `e74161e7c0` | green; 3 evidence sets byte-identical, manifest re-bound (`check-chain-evidence-capture-…-1708628.log`) |
| `akrogon verify` (checks: cheap) | `e74161e7c0` | red — `test:satellite-fixture-network`: `CHAIN_EVIDENCE_STALE: versions.renderer_version manifest 1.18.0 != installed 1.18.1` (`check-cheap-1795023885454-1677371.log`) |
| `akrogon verify` (checks: cheap) | `520fb175c5` | green (`check-cheap-1795024436387-1935686.log`) |

Proofs were not rerun on `520fb175c5`: the only file changed is the
committed audit-evidence manifest, which none of the proof commands reads.
`crit3-renderers-diff`'s stat output is unchanged (still names only
`renderers/1.18.1/`).

## Red cause and repair

`akrogon verify` on `e74161e7c0` failed `cheap` on
`test:satellite-fixture-network` with `CHAIN_EVIDENCE_STALE`: the committed
manifest pins `versions.renderer_version`. Cause is in the leaf's diff (the
version bump), so it was repaired, not retried: the prescribed
`chain-evidence:capture` re-bound every state's `evidence_key` and version
stamp; all three captured evidence sets are byte-identical, so only the
manifest changed. `Test-Change` trailer on the manifest; verify re-run green.

## Known limitations / unverified

- `test:render-satellite` (whole skill dir) and `framework:verify:core` run at
  merge under `merge_checks`, not here.
- Stated costs stand per design: `object-fit: cover` may enlarge a smaller
  srcset pick inside a tall box (recorded via `currentSrc`); `min-width` /
  `!important` design CSS defeats the inline bound; section-background
  photos out of scope.

## Doc updates

`SKILL.md` `New sites use` line updated. No `AREA.md`, kit doc, or agent doc
names this emission surface or the version — `git grep` over `.claude/` for
`1.18.0`/`New sites use` returned only `SKILL.md`; `AREA.md` pins `1.12.x`.

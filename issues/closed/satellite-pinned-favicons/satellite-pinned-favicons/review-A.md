# Review A: satellite-pinned-favicons

Base `bce7309df`, reviewed head `a6ac8dc2c`. Verdict: **ready**.

## Scope checked

- `favicon-assign.ts`: `FAVICON_MIN_VERSION = "1.7.0"`; `faviconTargets` = targets with `!versionLt(version, FAVICON_MIN_VERSION)`; `currentVersion` input removed; reassign gate and halt message now name the real rule. Matches plan D1, D3.
- `photo-gate.ts`: local `versionTuple`/`versionLt` deleted, imported from `render-sites.ts`; loop floor `versionLt(plan.rendererVersion, FAVICON_MIN_VERSION)`; false comment corrected; `currentVersion` arg dropped. Matches D2, D4.
- `render-sites.ts`: `versionTuple` (private) + `versionLt` (exported) live beside `RENDERER_VERSION`; call site updated.
- `photo-gate.md`: sentence now states the ≥1.7.0 floor — matches new behavior.
- Tests: rewritten `fav-pin-recordless` (1.9.1 positive), new `fav-pin-reassign` (1.7.0 reassign), new `photo gate favicon pins` describe. All four shown red on base, green on head per report logs; I read the check logs (`check favicon-e2e: 0`, `check photo-gate: 0` — 15 + 19 tests pass).

## Criteria walk

1. **Recordless ≥1.7.0 <current pin**: `planFavicons` includes it in `faviconTargets` → `commitFavicon` writes record + PNG → e2e asserts sha256 match, completed audit, `renderer_version: "1.9.1"`, linked `/favicon.png` resolves in dist. Proven by T1 + T3.
2. **Sub-1.7.0 unchanged**: excluded from `faviconTargets`, loop branch preserved; `fav-oldpin`, `fav-pin-record`, `PHOTO_RENDERER_UNSUPPORTED` all stay green. T3's site-2 leg guards the gate side.
3. **Reassign**: gate condition widened to `faviconTargets`, so a recorded ≥1.7.0 target is accepted; below-floor still halts `FAVICON_REASSIGN_NOT_TARGET` — proven by T2 e2e and T4 unit.

## Verification notes

- `versionLt("1.7.0", "1.7.0")` is false → floor is inclusive; the 1.7.0 reassign test pins that bound directly.
- `versionLt` moved verbatim — `PHOTO_MIN_VERSION` behavior at :417 unchanged; `RENDERER_VERSION` still used for `ensureNetworkAssignments` correctly (variant pooling follows the live renderer, unrelated to favicons).
- All `planFavicons` call sites updated (only two exist); no stale doc claims remain (`SKILL.md:130` still accurate — it describes mark permanence, not eligibility).
- Doc claim check: opened `photo-gate.md` (updated), `run.md` (no favicon claims), `kit/quickref.md` (none), `SKILL.md` (still true). No other doc describes this behavior.
- No AREA.md in diff. `akrogon verify` receipt green on head (`cheap`).

## Findings

None. No Fix, no Nit.

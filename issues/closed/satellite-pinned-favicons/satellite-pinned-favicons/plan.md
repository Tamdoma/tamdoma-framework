# Plan: satellite-pinned-favicons

Synthesis, slot A, `debate: no` — planned directly from `brief.md`, `design.md` and live surfaces. No outside, model or paid call is under test; every criterion is proven by the leaf's own `bun:test` cases on hand-built network fixtures in temporary roots (standing design).

## Read first

- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `planFavicons` (the `currentVersion` membership set at :168-170 and the reassign gate at :211-226), `verifyFaviconRecord`, `commitFavicon`, `faviconRecordPath`.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — local `versionLt`/`versionTuple` (:141-154), `PHOTO_MIN_VERSION` floor (:428), the `planFavicons` call (:478-487), and the per-site prepare loop's `rendererVersion !== RENDERER_VERSION` skip with the false comment (:510-517).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (:72), `resolveRendererVersion` (:153), `renderSiteRecorded` (always verify/commit — the reason recorded pinned sites already rebuild their mark), `planFavicons` call site (:452).
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` + `test/render-fixture-run.ts` — e2e harness: `--pin-version <v>:<site>`, `--rerender`, `--favicon-reassign`, seeded-record technique (`fav-pin-record`), `runChild`/`SEED`.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` + `test/fixture-ctx.ts` — in-process gate fixture: `resetGateArtifacts`, `restrictAffected`, `buildRecordFor`, `runPhotoGate`, `activateRunRoot`, `markCandidates`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `verifyFavicon` vs `verifyIconLinks` split (:471-476): recordless sites get the icon-link scan, recorded ones the favicon check; the audit itself is out of scope.
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — the "Older pinned sites get no favicon artifacts" claim (:39) this leaf falsifies.
- `.claude/skills/dev-render-satellite/renderers/` — frozen bundles 1.7.0-1.10.2 emit `/favicon.png`; `grep -l favicon.png renderers/*/render.js` is the bound's evidence (design, verified 2026-10-23).
- `learnings/LESSONS.md` — reviewed; applicable: "bun test path needs ./-prefix" (all proof commands use `./`), "leaf worktree needs bun install" (done via run-check `install`), "leaf artifacts authoritative checkout" (this plan lives under the registered checkout's `issues/` tree).

## Decisions

- **D1 — One predicate `FAVICON_MIN_VERSION = "1.7.0"`, exported from `favicon-assign.ts`.** Eligibility is `!versionLt(resolvedVersion, FAVICON_MIN_VERSION)` — at-or-above inclusive, so a pin at exactly 1.7.0 is eligible. `favicon-assign.ts` owns the bound because both consumers (`planFavicons` itself and the photo-gate loop) already import from it; no third module.

- **D2 — Share the comparator via `render-sites.ts`.** Design open point answered: move `versionTuple` (private) and `versionLt` (exported) from `photo-gate.ts` to `render-sites.ts`, which already owns `RENDERER_VERSION` and `resolveRendererVersion` and is imported by both consumers. No new file, no second comparator; `PHOTO_MIN_VERSION` keeps its local constant.

- **D3 — Remove the now-dead `currentVersion` input from `planFavicons`.** Design open point answered: with the version-floor predicate the input is unused, so it is deleted from the interface and from both call sites (`render-sites.ts:452`, `photo-gate.ts:478`). The local `currentVersion` Set is renamed `faviconTargets`. The `FAVICON_REASSIGN_NOT_TARGET` message is rewritten to `live config site, render target on renderer >=1.7.0, recorded mark required` so the halt names the real rule. `planFavicons`'s own doc comment is untouched — it already describes the behavior, not the bound.

- **D4 — Photo gate skips favicon work only below 1.7.0.** The loop's `plan.rendererVersion !== RENDERER_VERSION` branch becomes `versionLt(plan.rendererVersion, FAVICON_MIN_VERSION)`; the false comment is replaced by the truthful rule (bundles ≥1.7.0 link `/favicon.png`, so their sites get verify + commit; below 1.7.0 only `prepareSite` runs). `photo-gate.ts` imports `FAVICON_MIN_VERSION` from `favicon-assign.ts` and `versionLt` from `render-sites.ts`.

- **D5 — Verified recorded-path consumers carry no current-renderer assumption.** Design open point answered against live code: `verifyFaviconRecord` reads only the record and re-draws its recipe; `commitFavicon` reads `tokens.yaml` and writes `favicon.png` + the record. `renderSiteRecorded` already calls both on any pinned version, which is why a recorded 1.8.4 pin passes its audit today (`fav-pin-record` test stays green). No change needed there.

- **D6 — The 1.6.3-pinned network-build halt `FAVICON_RECORD_MISSING` is unchanged by design.** A recordless sub-1.7.0 site still holds no record, so the comparison still halts; `fav-oldpin` stays the criterion-2 proof. The `ICON_LINK_TARGET_MISSING` path ceases to be reachable through plain `--pin-version` flags because recordless ≥1.7.0 sites now gain records — accepted: the audit check remains live product code guarding `commitFavicon` regressions, and its old e2e case is rewritten as the criterion-1 positive.

- **D7 — Doc update:** `subroutines/phases/photo-gate.md`'s "For a site resolving to the current renderer… Older pinned sites get no favicon artifacts" becomes the 1.7.0 rule. SKILL.md:130 needs no edit (it states the mark record's permanence, still true).

## Interfaces

- `FAVICON_MIN_VERSION: "1.7.0"` — exported const in `favicon-assign.ts`.
- `versionLt(a: string, b: string): boolean` — moved to `render-sites.ts`, exported; `versionTuple` moves privately with it.
- `planFavicons({ networkId, config, ledger, targets, favicon_reassign })` — `currentVersion` removed; both call sites updated.
- No new types; `RenderNetworkHalt` code set unchanged (`FAVICON_REASSIGN_NOT_TARGET` message text only).

## Checklist

### Wave 1 — serial-solo (single unit)

- **U1** — all changes land in one commit because `favicon-assign.ts`'s signature change breaks `photo-gate.ts`/`render-sites.ts` until updated (shared-path dependency):
  - `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: add `versionTuple` + exported `versionLt`; drop `currentVersion:` from the `planFavicons` call (:457).
  - `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts`: add `FAVICON_MIN_VERSION`; eligibility `!versionLt(version, FAVICON_MIN_VERSION)`; remove `currentVersion` input; rewrite reassign-halt message (D1, D3).
  - `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`: delete local `versionTuple`/`versionLt`, import `versionLt` from `./render-sites` and `FAVICON_MIN_VERSION` from `./favicon-assign`; favicon loop floor per D4; drop `currentVersion:` arg (:485); fix comment (D4).
  - `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`: correct the favicon sentence (D7).
  Criteria: 1, 2, 3.

Doc impact: `subroutines/phases/photo-gate.md` changes under U1; no other agent or human doc is affected.

## Tests committed at plan (all shown red on base `bce7309df`)

- **T1** — `favicon-e2e.test.ts` rewrite of `fav-pin-recordless` (criterion 1): a recordless site pinned to `1.9.1` renders green; asserts `favicon-assignment.json` exists with `png_href: "/favicon.png"`, `dist/favicon.png` sha256-equals the record, `audit.log.json` status `completed`, `build-record.json` `renderer_version: "1.9.1"` and `dist_tree_hash` covering the PNG, and `index.html` links `/favicon.png`. Red: `result.first.ok` was `false` (`check favicon-e2e-red: 1`).
- **T2** — `favicon-e2e.test.ts` new `fav-pin-reassign` (criterion 3): seeded record + `--pin-version 1.7.0:site-1` + `--rerender --favicon-reassign site-1`; asserts second render `ok`, a different `mark_id`, same letter, different PNG. Red: `result.second?.ok` was `false` (`check favicon-e2e-ra-red: 1`).
- **T3** — `photo-gate.test.ts` new describe (criteria 1, 2): `site-1` build-record-pinned `1.9.1`, `site-2` pinned `1.6.3`, `runPhotoGate` → site-1 gets record + `06-images/favicon.png` named in `gate.written`, site-2 gets neither while its own preview still renders. Red: ENOENT reading site-1's missing record (`check photo-gate-pin-red: 1`).
- **T4** — `photo-gate.test.ts` `planFavicons` unit (criterion 3): fabricated record on site-1; targets `1.7.0` + `favicon_reassign` returns a fresh mark; targets `1.6.3` halts `FAVICON_REASSIGN_NOT_TARGET`. Red: positive case throws `FAVICON_REASSIGN_NOT_TARGET` on base (`check photo-gate-reassign-red: 1`).

Unchanged proofs already covering the brief: `fav-oldpin` (recordless 1.6.3 pin → no record, no PNG, `FAVICON_RECORD_MISSING`), `fav-pin-record` (recorded 1.8.4 pin rebuilds and audits), `fav-stable`/`fav-reassign`/`fav-held` (verify, reassign and held-mark machinery intact), `PHOTO_RENDERER_UNSUPPORTED` test (photo floor kept at 1.2.0).

## Criterion → proof map

| # | Criterion | Boundary & observation | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Recordless site pinned ≥1.7.0 & <current gets planned mark, record, PNG in dist | `planFavicons` target set → `commitFavicon` → per-site audit; before: no plan entry → `ICON_LINK_TARGET_MISSING`/`FAVICON_RECORD_MISSING`; after: record + `dist/favicon.png` + completed audit. Catches: #370's "pinned below newest gets no favicon". | `akrogon run-check --name favicon-e2e -- bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t '1.9.1'` (T1) and gate leg `… -t 'pinned to 1.9.1 gains record'` on `photo-gate.test.ts` (T3) | minutes | eligibility predicate or `commitFavicon` change; consumer: built dist serving `/favicon.png` the frozen bundle links |
| 2 | Pin <1.7.0: no fresh allocation; recorded rebuild unchanged; photo floor at 1.2.0 | `planFavicons` target set excludes the pin → no record/PNG writes; `renderSiteRecorded` rebuilds any recorded mark; gate keeps `PHOTO_RENDERER_UNSUPPORTED` | `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t 'pinned to 1.6.3'` + `-t 'recorded site pinned to 1.8.4'` (existing) and `photo-gate.test.ts -t 'PHOTO_RENDERER_UNSUPPORTED'` (existing); T3's site-2 leg guards the gate side | minutes | floor constant or loop branch change; consumer: sub-1.7.0 network builds and the gate |
| 3 | `--favicon-reassign` accepts live recorded ≥1.7.0 pin; still halts below | `planFavicons` reassign gate → fresh mark draw vs `RenderNetworkHalt`; before: any pin halted; after: 1.7.0 draws a new mark, 1.6.3 halts the same code | `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t 'reassign accepts'` (T2) + `photo-gate.test.ts -t 'planFavicons reassigns'` (T4) | minutes | reassign gate or floor change; consumer: `run-sites.ts --favicon-reassign` operators |

No new proof machinery: `runChild`/`--pin-version`/`--favicon-reassign`/`--rerender` in `render-fixture-run.ts`, `buildFixtureSites`, `buildRecordFor`, `runPhotoGate` and `bun test` all exist at `AKROGON_BASE`. T4's fabricated record needs only `writeJson` (exists in `fixture-ctx.ts`).

`checks` command covering the leaf's surfaces at merge: `test:render-satellite` (`bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`) plus `skills:typecheck` (includes `favicon-e2e.test.ts`; `photo-gate.ts`/`favicon-assign.ts` compile through `render-sites.ts`/`render-fixture-run.ts`). The brief names no whole-run; `framework:verify` remains the repo merge gate per config, not a criterion.

## Risks

- **R1** — T2's second render on 1.7.0 rebuilds through `renderSiteRecorded`; if a 1.7.0-frozen-bundle fixture gap surfaces (e.g. modules.json drift), the test fails for fixture reasons, not the leaf — replay the same scenario at 1.8.4 to isolate before repairing.
- **R2** — `photo-gate.test.ts` shares one process/ctx; the new tests call `activateRunRoot(ctx)` first so stale `cwd`/root-cache from other files in `--parallel=4` runs cannot redirect `siteArtifactRoot`.
- **R3** — The rewritten `fav-pin-recordless` drops the only e2e trigger of `ICON_LINK_TARGET_MISSING`; accepted per D6 — the check remains product code, now covered only by the audit's own unit surfaces.

## Open limitations

- The `FAVICON_REASSIGN_NOT_TARGET` halt for a sub-1.7.0 pin is proven by T4's unit leg, not e2e — a recordless sub-1.7.0 site can never hold a real record to reassign in a clean fixture run.
- `ICON_LINK_TARGET_MISSING` no longer has a flag-reachable e2e path after this leaf (D6); deliberate defect injection would be needed to exercise it again.

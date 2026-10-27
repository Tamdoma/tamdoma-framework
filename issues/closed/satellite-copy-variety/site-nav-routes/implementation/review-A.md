# Review A — site-nav-routes

Base: `3dece174f` (origin/main). Reviewed head: `5e98a76df`. Slot A, initial review, blind.

Verdict: **nits** → requesting `merge`.

## What was inspected

Full diff `origin/main...HEAD` (35 files): `chrome-copy.ts` contract, `render-sites.ts` `siteUsesNavRoutes`, `check-chrome-set.ts` + `verify-network.ts` version-gated rules + omitted-root check, `site-dist.ts`/`site-package-render.ts` consumer path, re-frozen `renderers/1.12.0`, schema + all stated-rule docs, test surface.

Verified by reading, not just trusting the report:

- `parseChromeJson` routes-mode refusals: non-array, non-string, duplicate (checked before sitemap), outside-sitemap, noindex, label-outside-selection, missing-label. Roots mode refuses `nav_routes`. ✓
- `check-chrome-set.ts`: `checkSite` is `async` and awaited via `Promise.all` at line 99; sitemap/upgrade read inside the try; `ArtifactLoadStop` and coded errors map to gate rows; `CHROME_SET_INVALID` output never halts. ✓
- `verify-network.ts`: `loadSite` awaited at call site 1744; `chromeRoots` populated in both modes (omitted-root check needs it); unparseable chrome early-returns before the parse try; `chrome.nav_routes` guard makes the selection check conditional on parse success; `bodyLinks`/`targetPath` reuse for home-link reachability. ✓
- `site-dist.ts`: `ChromeCopyHalt` → `SiteRenderHalt` wrap; `loadSitemap` precedes the chrome read so `sitemap.pages` is in scope for the rule. ✓
- `site-package-render.ts`: `packageNav` emits `nav_routes` order + labels when present, exact old fallback otherwise. ✓
- `chromeSource` (dedupe peers) calls `parseChromeJson(value, siteId)` with no rule — accepts both shapes, so peers aren't mis-flagged. ✓
- `record-satellite-write-stage.ts` seed chrome emits `nav_routes` and self-validates under the routes rule against the same sitemap. ✓
- Docs: `prep.md`, `chrome-copy-instruction.md`, `repair-chrome.md`, both SKILL.mds — claims match implemented behavior (selection at >=1.12.0, roots below, `nav_routes` refused below, fallback when file absent). No `AREA.md` in diff; `docs/reference-index.md` names no chrome paths.
- Typecheck clean; `akrogon verify` green on head `e82ad91d6` (`implementation/check-cheap-1793067093297-621160.log`); per-criterion run-check exits all 0 as recorded in `implementation/report.md`.

## Fixes

None.

## Nits

- **N1 — misleading file pointer on version-resolution gate failures.** `check-chrome-set.ts:54` reports any `resolveRendererVersion` failure (including an upgrade file pinning a new site below floor, or a malformed `renderer-upgrade.json`) as `file: <siteId>/07-build/build-record.json`. The gate still fails closed with a real code, so the consequence is operator confusion only — the named file may not be the problem or may not exist. Repro: `writeUpgrade(repo, 'site-2', '1.11.3')` yields a row pointing at `site-2/07-build/build-record.json` while the cause is `00-network/renderer-upgrade.json`. Deferred: consequence is a wrong pointer in an already-correct refusal, not a wrong verdict. Promotion evidence: an operator hitting this row and fixing the wrong file.
- **N2 — pre-existing fixture inconsistency: `anchor_judgments_body_sha256` stale on homepage-chain seed pages.** `site-1` every page and several `site-2` pages carry `ajbs` values matching neither the final body hash nor the session-body hash (e.g. site-1 home `d936d53f` vs old body `2e0083ba` — stale *before* this leaf, verified at `e610403d2~1`). This leaf's edit correctly restamped `generation.body_sha256` (`e3dbfed1` = `sha256(final body)`) and did not make `ajbs` worse; no test in the diff runs `verify-network` over the seed sites (`site-nav-routes.test.ts` ends at `design`). Deferred: predates the leaf, outside its done-criteria. Promotion evidence: run `verify-network.ts` over the seeded homepage-chain sites; if it emits `anchor_judgment_body_mismatch`, the fixture generator stamps `ajbs` against a pre-assembly body and that defect belongs to a fixture leaf.
- **N3 — old-shape `chrome.json` on a >=1.12.0 package site halts re-render.** `loadSiteInputs` parses present chrome under the routes rule; a 1.12.0 site whose chrome predates this contract (roots shape, no `nav_routes`) fails with `CHROME_COPY_INVALID` on `nav_routes` instead of falling back. Deliberate strict contract per design D1–D3 (prep must select; the gate catches it first); noted because a re-render of a 1.12.0 site built just before this change now requires a prep rebuild of one file. Promotion evidence: a real such site existing post-upgrade.
- **N4 — redundant optional chain.** `site-package-render.ts` `chrome.nav_routes?.includes(...)` — routes-mode parse guarantees the field; the `?.` is dead defense. Style only.

## Notes on proof recency

`verify-network.ts` gained a type annotation in `e82ad91d6` after `verify-network-u1` ran at U1; the annotation is type-level only, `hooks:typecheck` and `akrogon verify` ran on the final head. `site-nav-routes-e2e-u2` ran before U3 (docs-only unit). No proof gap material to correctness.

## Test-Change trailer spot check

Trailers cite one line per changed test file across `e610403d2`, `8ddfc5f35`, `ee9d78af9`, `0524d4ff9`, `5e98a76df`; the expectations file trailer cites the re-record. Each changed test file appears covered (B owns the full trailer pass).

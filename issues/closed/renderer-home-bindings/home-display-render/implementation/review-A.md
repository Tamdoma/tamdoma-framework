# Review A — home-display-render

Base: `ae04800dd6` (origin/main after the implement-pass refresh). Reviewed head: `a981b12dd7`.

## Scope inspected

Whole diff `ae04800dd6...HEAD` (product files read in full, test fixtures sampled): `site-dist.ts` sidecar load + title override, `site-package-render.ts` binding/context/save-check guard, `styles.ts` card defaults, `site-design.ts` `HOME_BINDINGS`, `home-display.ts`/`home-display-contract.ts` split, regenerated `SITE_PACKAGE_RULES` blocks in both subroutine docs, `fixture-ctx.writeHomeDisplay` + 18 staged call sites, frozen `renderers/1.16.0` bundle, `1.16.0.json` expectations, seed-pins sidecars, `audit-evidence/manifest.json` rebind.

## Findings

No Fixes found.

N1 (Nit): `.claude/skills/AREA.md:18` still describes `site-package-render.ts` as rendering "on renderer 1.14.x". Stale version label — was already stale at 1.15.0, so not introduced by this diff; the prose's behavioral claims (chrome/template expansion, gates) stay true. Consequence today is a misleading version string for a doc reader. Evidence to promote: a doc convention that AREA.md must name the current renderer.

N2 (Nit): `checkPackagePagesRender`'s new catch converts every `SiteRenderHalt` from `loadSiteInputs` into a violation line, not only the sidecar halts — e.g. a missing `chrome.json` or `sitemap.json` now exits 1 with `INPUT_MISSING` as a printed violation instead of an uncaught stack. Benign broadening: the save check still refuses, now more legibly. Evidence to promote: a requirement that pre-existing halts keep crashing.

## Checks against plan/design

- D2 non-empty headline: enforced in `parseHomeDisplay` (`headline.text.trim().length === 0` → `HOME_DISPLAY_INVALID` naming `headline`); writer-side `check-home-display` gate shares the parse, so both paths refuse.
- D3 gate: `hasSitePackage(siteRoot) && sitemap '/' route` — pooled roots and `page-measure` untouched; home-less sitemaps never require the file. `collectSources` overrides title only on the `/` row when `homeDisplay` is set.
- D4: `HOME_BINDINGS` is a distinct object; `HTML_BINDING_RE` + context map carry `display.lines`; emission is `pageKind === 'home' && homeDisplay !== null` else `''` — 404 fallback and home-less sitemaps render empty. Lines join as `<p class="display-line">` with `esc()` — the escape guard test proves it.
- D5: three `:where(...)` rules precede package CSS lines — package rules win by source order.
- D6: halt→violation conversion present, returns after pushing (see N2).
- D7: `RENDERER_VERSION` → `1.16.0`; bundle frozen after leaf checks were green; seed-pins at the real overlay root `test/fixtures/renderer-expectations/seed-pins/`.
- D8: `home-display-contract.ts` imports one `import type` (erased at bundle); frozen 1.16.0 bundle renders in criterion 5.
- D9: manifest rebind recomputed `inputs`/`evidence_key` via `synthesizeChainInputs`/`evidenceKeyForSite`; `captured_at`, versions, `passes`, `reused_from` preserved; `test:satellite-fixture-network` green end-to-end on the rebound manifest.
- Brief exclusions: `templates/context.ts` untouched; no pooled-lane change; no schema.json mirrors changed; frozen older bundles byte-identical (expectations sweep).

## Verification evidence

- `check post-rebase-leaf: 0 …/check-post-rebase-leaf-1793804934720-636219.log` — leaf test 15/15 on `deb73fbdfc` (later commits are trailer-only).
- `check render-satellite2: 0 …/check-render-satellite2-1793804764723-508279.log` — 271 pass / 0 fail.
- `check homepage-design2: 0 …/check-homepage-design2-1793804866503-563967.log` — 153 pass / 0 fail.
- `check renderer-expectations: 0 …/check-renderer-expectations-1793804550213-301344.log` — all 20 frozen versions reproduce.
- `check renderer-freeze3: 0 …/check-renderer-freeze3-1793804496522-288417.log` — freeze + record green.
- `check verify-cheap: 0 …/check-verify-cheap-1793804648946-438962.log` — includes `test:satellite-fixture-network` on the rebound manifest.
- `akrogon verify` receipt on `deb73fbdfc`: green.
- Planned-red record in `plan.md` shows each criterion leg red at baseline plus three temp-edit violation proofs, satisfying the deliberate-break requirement.
- `Test-Change:` trailers cover every changed test-path-rule file; the phase guard accepted all citations.

## Verdict

`ready`

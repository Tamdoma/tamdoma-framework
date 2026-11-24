# Photos as Supplied — Slot C Rebuttal

Disagreements, explicit positions on the four "Where slots differ" items, and trace of the unresolved manifest-coverage note from `photo-merged.md`.

## 1. `filter` carve-outs — keep `.site-logo` selector carve-out (C); reject blanket `drop-shadow()` (B)

**Final position:** Refuse non-`none` `filter` / `-webkit-filter` everywhere except rules whose every comma-separated selector (parsed via `postcss.list.comma`, same as `checkPackagePinning`) targets `.site-logo`.

**Evidence & consequence:**
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` (`renderSitePackage`) emits `<img class="site-logo" src="...">` as an external SVG `<img>` (never inline `<svg>`), while `photoImg` (`render-page.ts`) never adds `.site-logo`. In `theme_mode: "dark"` / `"both"` (`_shared/libraries/site-design.ts`), CSS cannot restyle fills inside `<img src="logo.svg">`; `filter: invert(1)` on `.site-logo` is the standard way to adapt a monochrome logo for dark mode.
- A's zero carve-out blocks dark-mode logo `invert()`. B's blanket `drop-shadow()` carve-out still blocks dark-mode logo `invert()` while allowing `filter: drop-shadow(...)` on photos (`figure img`), where `box-shadow` already works without `filter`.

**Reason:** A `.site-logo`-only carve-out cannot match any photo or photo ancestor while preserving dark-mode logo adaptation.

## 2. `backdrop-filter` — hold `none` / `blur()` only (B, C); reject allowing all `backdrop-filter` (A)

**Final position:** Refuse `backdrop-filter` / `-webkit-backdrop-filter` for any value other than `none` or pure `blur(...)` (blocking color/tone functions and `var()`).

**Evidence & consequence:** Leaving `backdrop-filter` unrestricted (A) permits `figure::after { position: absolute; inset: 0; backdrop-filter: grayscale(1) contrast(1.08); }`, reproducing `#857`'s exact grayscale pixel mutation while passing `check-site-design.ts`.

**Reason:** Closing the `backdrop-filter` grayscale bypass costs ~5 LOC in the same `valueParser` walk while keeping frosted-glass headers and `.bg-surface-card` glass panels legal.

## 3. Q3 home — adopt B's variety-unit redefinition + A's single `SITE_PACKAGE_RULES` line (drop C's extra design-unit prose)

**Final position:** Redefine `imagery` in `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` Step 3 (framing, placement, and site artwork — logo/mark — excluding photo subject, colour, and tone) AND state the framing-only resolution rule once inside `sitePackageRules()` in `_shared/libraries/site-design.ts` (no separate paragraph in `site-design.md` or `site-design-repair.md`).

**Evidence & consequence:** Verified `rendered-satellite-variety.md` Step 3 literally defines `imagery` as `"the photo or graphic treatment"`, which causes `mergeVarietyFindings` (`verify-rendered-review.ts`) to feed photo-tone complaints into `design-review-request.json`. Keeping the designer side inside `SITE_PACKAGE_RULES` (injected once into both `site-design.md` and `site-design-repair.md`, asserted by `site-package-rules-context.test.ts`) removes the duplicate prose copy I proposed.

**Reason:** Fixes the upstream generator of bad `imagery` requests (B) while keeping one rule home for the designer (A, signpost `1a`).

## 4. `--network` gate — adopt B (exclude from `network-text/gate.ts`)

**Final position:** Enforce `SITE_PACKAGE_PHOTO_FILTER` in `validateSitePackage` (run by single-site `check-site-design.ts` and `renderSitePackage`), not in `network-text/gate.ts` (`check-site-design.ts --network`).

**Evidence & consequence:** `check-site-design.ts --network` runs `gateNetworkText` across all network sites and writes `design-review-request.json` for failures; adding the rule there would trigger repair requests on untouched pre-existing sites (violating signpost `8a`).

**Reason:** `validateSitePackage` already gates every new save, repair, and build without disturbing untouched sites.

## Unresolved trace: why hand-editing `site.css` broke manifest coverage ("site-1 went pending")

**Trace on HEAD:**
1. `design-satellite-homepage/subroutines/units/site-design.md` `## Log` requires listing `manifest.json` and every declared file — including `05-design-system/site-design/site.css` — in `outputs[]`.
2. `.claude/skills/_shared/scripts/unit-outcomes.ts` (`artifactRevisionFor`) records the raw SHA-256 of every declared output path in `00-network/unit-outcomes.json` (`artifact_revision`).
3. When the operator edited `site.css` by hand to remove `filter: grayscale(1)` outside a dispatched unit, `readOutcomes` recomputed `site.css`'s SHA-256, marked `record.current = false`, and `unitStatus` returned `'pending'` — causing phase close to refuse manifest coverage (`design-satellite-homepage/test/design-prep.test.ts` close coverage check).

**Final position:** Working as designed — make no change to `unit-outcomes.ts`.

**Reason:** Binding unit completion to output-file SHA-256 prevents unlogged manual edits from bypassing gates; refusing `SITE_PACKAGE_PHOTO_FILTER` inside `check-site-design.ts` prevents the bad filter from ever saving, eliminating the need for manual post-save edits.

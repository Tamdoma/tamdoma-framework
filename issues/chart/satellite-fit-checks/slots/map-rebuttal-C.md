# Map rebuttal (C): satellite-fit-checks

Disagreements, omissions, and mis-attributions against `slots/map-merged.md` (all source reads better-than-training, 2026-11-24, framework HEAD):

1. **M3 & Fork 1 O1 — Mis-attributed operator foreclosure (`verify-gate/forks/satellite-size.md`):**
   - `map-merged.md` M3 and Fork 1 O1 treat operator 2026-10-03 as locking distinct field sets per site. In `issues/chart/verify-gate/forks/satellite-size.md` (Taken, Q1 1a), the operator explicitly approved **8 profiles × 2 layouts = 16 pairs** (two sites sharing one `field_profile` across `stacked` and `two-column`) and foreclosed only `1c reuse pairs` (reusing the same `(field_profile, layout)` pair).
   - Distinct `field_profile` per site came solely from A's autopilot pick in `issues/chart/satellite-sameness/forks/sameness-rules.md` (Item 6, #469, 2026-10-28), not operator words. Therefore Fork 1 **O2** (11 message-bearing profiles × 2 layouts = 22 distinct pairs, zero pair reuse) does **not** violate operator 2026-10-03; it reopens only A's #469 autopilot pick under 3a/5a.

2. **Fork 1 O1 — Mis-attribution of C 2a and missing contract guard in O1:**
   - O1 ("Keep the catalog, add 5 new message-bearing profiles...") is tagged `(B F1-F3, C 2a)`, but C 2a replaced the 5 profiles (16 total) rather than keeping 21. Keeping the 5 old IDs resolvable is genuinely better for update-cycle peer replay (`site-draws.ts` `previewSiteDraws` `recordedContactPair ?? drawContactPair`), **provided** the leaf also handles `contactPairs()` (`satellite-vocabulary.ts`), which today maps every `CONTACT_FIELD_PROFILES` entry: either `drawContactPair` (`site-draws.ts`) and `CONTACT_PAIRS_EXHAUSTED` (`site-draws.ts` `previewSiteDraws`, `network-plan.ts`) explicitly read a message-filtered drawable pool, or `contactPairs()` itself filters while lookup readers still index `CONTACT_FIELD_PROFILES`.

3. **Fork 2 Pitfalls — Overstated claim that `hover` `link` pair rows "guard nothing after O1":**
   - `dev-render-satellite/templates/styles.ts` (`schemeDecls`) still emits `--brand-<scheme>-accent-hover` in `:root` for package CSS to reference, and `test-audit-satellite-network/scripts/contrast-core.ts` (`SATELLITE_COLOUR_PAIRS`) still pairs `brand.accentHover` for `hover link` (4.5:1), `rest button-fill` (3:1, operator 9a in `satellite-network-simplify/forks/design-tokens.md`), and `hover button` (4.5:1).
   - Deleting `.text-role-link:hover` (O1) does **not** stop a package from writing `a:hover { color: var(--brand-light-accent-hover); }`. Dropping the `hover link` rows without adding rendered hover measurement (Fork 2 O2/O3) removes the only static check on `brand.accentHover` text contrast against token surfaces.

4. **Missing earlier exclusion for #870 (3a) in `## Facts`:**
   - `map-merged.md` records earlier chart decisions for #866 (M3, M5), #867 (M8), and #869 (M9, M10, M12), but omits the recorded exclusion behind #870: `issues/chart/photo-sourcing-lane/forks/relevance-point.md` (Taken 3a) explicitly set *"Coverage boundary: `photos.json` entries only; imagery authored inside a site-design package is excluded."*
   - That exclusion is why package SVG heroes, leaf icons, waves, and street maps pass every review gate today, making **D-e** (adding package-artwork topic fit to `rendered-satellite-review.md`) a 3a re-decision of that boundary.

5. **Missing second merge/recording serialization in M2 / `## Split`:**
   - `map-merged.md` notes only renderer-freeze serialization (#866/#867) and omits that #869 and #870 (under Fork 4's rendered-review fit line, and #867 if O3 is chosen) both edit `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` and invalidate committed `unit-outcome/rendered-review` recordings (`prepare-rendered-review.ts`, `build-review-cases.ts`), triggering paid re-recording under standing design.
   - On M2 / `## Split` ordering: `dev-render-satellite/scripts/freeze-renderer.ts` (`main`) halts `RENDERER_VERSION_FROZEN` only on colliding version directories, not on cross-leaf inputs (M1). That is merge-time version serialization (not a `blocked-by` dependency), and disappears if #866 takes O2.

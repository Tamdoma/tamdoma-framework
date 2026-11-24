# Opening map rebuttal (slot C)

Disagreements with `slots/map-merged.md`, checked at `HEAD` `cd021adb3d`:

1. **Split error — `#845` placed in `page-data-by-script` (lines 55, 79).**
   `issues/chart/page-data-by-script/slots/leaves/page-data-build-entry/brief.md` (item 5) explicitly keeps `prep/shared-data-prepass` outside page-data derivation (`phases/content-extraction.md` derives per-page data from writer pages and leaves `shared-data-prepass.md` — which emits `src/data/shared/site-chrome.json` from `.spec/shared/business/locations/` — untouched). Folding `#845` into `page-data-by-script` stretches that chart past its Destination and stalls an independent multi-office footer fix behind `page-data-by-script`'s N3/re-record waits. Move `#845` into `website-at-source` (Split #4).

2. **Misattribution to slot C — `#846` (line 45).**
   Line 45 tags `(B,C)` on `port the walk's verified menu and delete the unused strategy name`. `map-C.md` did not propose deleting `strategy: 'drawer'`; it proposed adding drawer styles, motion, and a11y to `.claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro:52,138-151`, matching `#846`'s Expected behavior and operator decision. Deleting `drawer` is B's proposal alone and requires a fork against the operator lock.

3. **Misattribution and hidden fork — `#858` (line 27).**
   Line 27 attributes `"completion does not wait on the worker's own wait shell"` to C. `map-C.md` proposed fixing the producer (`dev-render-satellite` `run-sites.ts` runs synchronously without spawning a self-matching `pgrep -f` polling shell), not ignoring `shell-running` in `.claude/hooks/infrastructure/hook-state-tracking.ts:1918-1924`. Clearing open shells unconditionally at worker return lets genuinely active background builds escape phase close before finishing; record producer-fix vs. hook-reap as a fork in `walk-stop-truth`.

4. **Incomplete/contradicted HEAD claim — `#842` (line 42).**
   Line 42 proposes `delete the composition chrome zones, because the layout already mounts chrome (B)`. On `HEAD`:
   - `.claude/skills/dev-build-astro/kit/README.md:390` shows `BaseLayout.astro` mounts only header/footer chrome, not the site-wide overlays (`ActionBar`, `ContactPopup`, drawer) `#842` targets.
   - `.claude/skills/design-create-compositions/kit/contracts.md:267` binds non-null composition `chrome` components into the fragment-anchor resolver; deleting `chrome` zones without updating anchor validation breaks `#frag` checks.
   - Line 42 also drops `#842`'s first half: requiring every `comp-section-*` to own its container/band in `.claude/skills/design-create-components/kit/contracts.md`.

5. **HEAD surface mismatch — `#863` (line 47).**
   Line 47 proposes calling `the existing 360 px header capture function at design save (B)`. On `HEAD`, `.claude/skills/_shared/libraries/satellite-site-capture.ts:1-6,31-36` (`CAPTURE_WIDTHS = [360, 1440]`) captures rendered HTML via a live CDP browser context (`prepare-rendered-review`, post-`network-build`), whereas `check-site-design.ts` / `site-design.ts` validate unbuilt CSS/token/template packages before any build exists — and launching Chromium at design save feeds the R1 host-load constraint.

6. **Missing need in `## Needs added` (lines 83–87).**
   `#799` (`integrations/seo-spider/` `--list <file>`) still needs operator confirmation that unit-test proofs from the issue's diff suffice (no Screaming Frog VPS SSH access required).

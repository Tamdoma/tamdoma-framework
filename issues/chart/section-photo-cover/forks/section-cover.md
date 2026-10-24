# Section photo cover

## Question

Q1. How does a `section-background` photo cover its section box without repeat or seam at every capture width: CSS cover rules on the emitted section (`background-size: cover`, `background-position: center`, `background-repeat: no-repeat`), or an `<img>` with `object-fit: cover` like the 1.10.3 hero?

Q2. Which renderer version carries the fix and how does it sequence against `issues/open/satellite-homepage-design/design-render-path`, which is in `plan.synthesis` and will freeze 1.11.0: an independent leaf freezing the next version above `RENDERER_VERSION` at its own base (1.10.4 now, re-cut as 1.11.1 at rebase if 1.11.0 lands first), or a leaf blocked by design-render-path?

Q3. Does the leaf also prove the reported hero case (a 1312x1199 `hero-background` photo at 1440 wide covers the hero box with no second copy) on the new frozen version, so #379 closes on evidence for both placements?

### Carries

- Hero part delivered by closed leaf `satellite-renderer-1-10-3` @ 8d1ef2ae0: `hero-background` is `<img class="hero-bg">` with `object-fit: cover` (`scripts/render-page.ts` `heroModule`, `heroBgImg`; `templates/styles.ts` `.hero-has-photo .hero-bg`).
- Frozen bundles 1.0.0 through 1.10.3 stay byte-identical; consumers get a new version only through `renderer_upgrade` (`scripts/render-sites.ts` `resolveRendererVersion`).
- `design-render-path` (emitted contract, not editable here) reserves 1.11.0 for saved homepage designs; inner pages keep `heroModule` and the body section path.
- Shared opening map: issues/chart/pruned-child-recovery/slots/map-A.md and map-B.md, sections "#379".

## Findings

- A 2026-10-23, better-than-training, `.claude/skills/dev-render-satellite/scripts/render-page.ts` body renderer (the `sectionPhotos` map and `sectionPhoto` branch): a `section-background` photo opens `<section data-section="<id>" style="background-image: url('<href>')"><div class="bg-surface-card">`. `templates/styles.ts` has no `background-size`, `background-repeat` or `[data-section]` rule. The CSS initial values `background-repeat: repeat` and `background-size: auto` therefore apply, so any section taller or wider than the photo's natural size tiles. This settles the Fog: the residual work is a renderer change, not verification only.
- A 2026-10-23, better-than-training: existing proof surfaces are `test/photo-emission.test.ts` ("section-background wraps the named section..."), `test/operator-photos-e2e.test.ts` (asserts the exact inline style string) and the browser suite `test/hero-photo.test.ts` (Playwright Chromium through `_shared/libraries/browser-owner` `launchTestBrowser`, widths 360 and 1440). `scripts/freeze-renderer.ts` freezes `RENDERER_VERSION` and re-records fixture expectations; it refuses to overwrite a complete freeze.
- A 2026-10-23, better-than-training: `test:render-satellite` runs in `framework:verify:core` (merge_checks), not in the blocking `checks` (`framework:verify:cheap`), so done-criteria are proven by the leaf's own tests in `dev-render-satellite/test/`.

## Taken
- B 2026-10-23 (slots/section-cover-B.md): same picks on Q1-Q3. Added: CSS Backgrounds Level 3 (https://www.w3.org/TR/css-backgrounds-3/#the-background-size, sections 2.4, 2.6, 2.9) as the spec source for cover/center/no-repeat; `data-section` also marks plain body cards, so the declarations go only on the section-photo emission; proof needs a section wider than its photo and one taller, checked on exposed pixels; header-only fixtures (`test/photo-fixtures.ts` `webpVp8Bytes`) never paint, so the hero case needs a decodable image.
- Merged with attribution: slots/section-cover-merged.md. B rebuttal (slots/section-cover-rebuttal-B.md): A's note stated the original photo was absent without a check. A ran `find /home/ivan/Work -name 'mailbox-driveway-golden*'` 2026-10-23: no match; corrected.
- A 2026-10-23: explicit-upgrade selection is already covered by `test/run-render-sites.test.ts` (`resolveRendererVersion`), so B's consumer-pinning pitfall needs no new criterion.

## Taken

A's pick under autopilot, 2026-10-23: `1a 2a 3a`. Not operator words.

- Q1 → 1a. The section that carries the inline `background-image` also gets `background-size: cover`, `background-position: center` and `background-repeat: no-repeat`, only on that section-photo emission and not on a `[data-section]` selector. The text card stays unchanged. Reason: the smallest change that removes the browser defaults that tile. Rejected: `<img>` + `object-fit` (more markup, stacking and srcset work with no section loading need); `no-repeat`/`contain`/width-only (leave uncovered space); minimum photo width (does not fix tall sections). Binding proof: one fixture section wider than its photo and one taller, at 360 and 1440, judged on painted background pixels around the card, not only on computed style.
- Q2 → 2a. Independent leaf, no `blocked-by`. It freezes the next version above `RENDERER_VERSION` at its base (1.10.4 today). If design-render-path's 1.11.0 is on the base at rebase, it re-cuts as 1.11.1 and reruns the proofs on that bundle. Every earlier frozen folder stays byte-identical to the base. Reason: no functional dependency, and freezing twice is cheaper than waiting. Rejected: blocked-by design-render-path, editing a frozen bundle, taking 1.11.0.
- Q3 → 3a. One browser case on an inner page with a decodable 1312x1199 `hero-background` at 1440 shows one continuous image covering the hero box on the new frozen version, labelled a controlled reproduction (the original photo is only in the consumer repo). Reason: #379 closes on evidence for its reported input at low cost. Rejected: closing on section proof alone; markup or rectangle alone as proof.
- Standing consultant dissent: none.

Superseded 2026-10-23 (A, autopilot): B's leaf review F2 and A's measurement show that the section photo is fully hidden behind its opaque card, so Q1 and Q3's premise of visible section tiling is false. The chart is reshaped in [residual-scope](residual-scope.md). The drafted leaf `renderer-section-cover` was not written.

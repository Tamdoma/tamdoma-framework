# Blind fork notes: section-cover, slot B

Evidence checked 2026-10-23. Independent position on Q1–Q3. Source and existing tests were inspected, not run. No consumer capture was reproduced.

## Q1. Section rendering

### Pick, reason and cost

D1. Keep the CSS background and emit `background-size: cover`, `background-position: center`, and `background-repeat: no-repeat` on the section that already owns `background-image`. Inline longhands in the existing emission are sufficient. This removes the browser defaults causing tiling without introducing another element, positioning rules, stacking order or image-loading policy. Preserve the current text-card wrapper. Cost: cropping and possible upscaling, plus updating the existing emission expectation affected by the style change.

### Rejected options

- O1. Replace the background with an absolutely positioned `<img>`. It can cover, but adds DOM and stacking work without a demonstrated section loading or responsive-image requirement. The hero needed its image path for separate loading requirements. Sharing that representation is not necessary to fix section tiling.
- O2. Set only `no-repeat`, use `contain`, or set width alone. These can leave uncovered space when either dimension is insufficient. The contract requires covering both dimensions.
- O3. Reject photos below a fixed minimum width. This does not solve tall sections or wider captures, and rejects usable photos whose resolution is a separate quality concern.

### Evidence, tier, source and date

- E1. Operator-placed material, 2026-10-23: this chart's `INTAKE.md`, Scope and original #379 report, require covering without seams and distinguish the delivered hero path from the remaining section path.
- E2. Primary repository code, inspected 2026-10-23: `.claude/skills/dev-render-satellite/scripts/render-page.ts:375` `bodyWithPhotos`, especially `:425–432`, emits the background URL and text-card wrapper without sizing/repeat declarations. `:457–458` also emits `data-section` on ordinary body cards, so that marker is not exclusive to photo backgrounds. Inline declarations avoid needing a broader selector or another marker.
- E3. Primary specification, checked 2026-10-23: [CSS Backgrounds Level 3](https://www.w3.org/TR/css-backgrounds-3/#the-background-size), sections 2.4, 2.6 and 2.9, specifies that cover scales proportionally to cover both dimensions, center positions centrally, and no-repeat paints once. Defaults are auto sizing and repeat.
- E4. Primary repository code, inspected 2026-10-23: `scripts/photo-image.ts:145–153` validates section targets. `test/operator-photos-e2e.test.ts:250–261` checks existing background wrapper emission. Neither establishes browser coverage.

### Pitfalls and what removes them

- R1. A viewport of 1440 does not prove that a constrained body section is wider than a 1312px photo. Use a fixture whose measured section width exceeds its photo width, and another whose section height exceeds its photo height. Check the actual painted result at desktop and phone widths.
- R2. An opaque text card can conceal a broken background. Inspect exposed background pixels in the fixture as well as computed longhands, and retain readable text and working links. Do not change the card treatment to manufacture visibility.
- R3. Styling every section can affect unrelated cards or future design content. Put the declarations only on the existing section-photo emission.

### Additional question

Q4. Which existing capture widths and section fixture will demonstrate both horizontal and vertical underfill? Lock those concrete cases before implementation. An existing narrow/portrait decodable fixture is preferable to a new capture framework.

## Q2. Version and sequencing

### Pick, reason and cost

D2. Use an independent leaf with no `blocked-by: design-render-path`. Freeze 1.10.4 against today's base. If 1.11.0 lands first, rebase the source fix and cut 1.11.1, then rerun proof through that final bundle. There is no functional dependency on saved homepage designs. Cost: overlapping version and fixture changes can require a new freeze and verification at merge.

### Rejected options

- O4. Block this fix on design-render-path. That delays a small independent section correction behind homepage work and does not remove integration verification.
- O5. Edit any existing frozen bundle, use reserved 1.11.0 here, or keep the new patch as the current default below an already-landed 1.11.0. These violate version ownership, reproducibility or the chosen current-version sequence.

### Evidence, tier, source and date

- E5. Operator-placed contract, inspected 2026-10-23: `issues/open/satellite-homepage-design/design-render-path/brief.md:5,28` reserves 1.11.0 and preserves prior frozen folders. `design.md:138,150,158` names the freeze, designed-homepage bypass and explicit upgrade path. `state.yaml` reports `plan.synthesis`.
- E6. Primary repository code, inspected 2026-10-23: `scripts/render-sites.ts:72` sets current version 1.10.3. `resolveRendererVersion` at `:167–179` chooses explicit upgrade, prior build record, then current version. `scripts/freeze-renderer.ts:64–79` derives the bundle and expectation paths from that constant and refuses to overwrite a frozen bundle.

### Pitfalls and what removes them

- R4. A homepage bundle prepared before this fix can omit it even if it lands later. If section-cover lands first, the later 1.11.0 freeze must include the landed section change. Verify the final bundle against the integrated source. This is a merge requirement, not a reason to block section-cover.
- R5. Source tests can pass while the distributed bundle is stale. Run the placement proof through the final frozen version, including after a version re-cut, and verify all previously landed frozen folders remain byte-identical.
- R6. Consumers stay pinned after a framework update. Prove the existing explicit `renderer_upgrade` selects the new bundle while an unselected site keeps its previous version. Do not silently migrate consumers.

### Additional question

Q5. None requiring a new operator choice. State the two merge-order outcomes in the leaf contract so a version conflict does not become an implementation decision.

## Q3. Hero proof and issue closure

### Pick, reason and cost

D3. Yes. Include the reported 1312×1199 hero input at 1440 wide in proof on the new frozen version, alongside the section cases. Use an inner page so a saved homepage design cannot bypass `heroModule`. Reuse the current hero browser test machinery and retain its existing variant coverage. Cost: a small fixture/proof addition, with no new hero implementation.

### Rejected options

- O6. Close #379 from section-only proof. The original reported case is the hero, and the new release can cheaply establish that delivered behavior remains present.
- O7. Treat a bundle version string, `<img>` markup or its rectangle alone as proof. An unloaded image can have the expected rectangle. Require decoded image data, cover styling and a capture that shows one continuous image across the hero.
- O8. Require the original consumer network repair or a new paid homepage/design run. That widens this renderer leaf. A controlled same-dimensions fixture proves the mechanism without claiming that the consumer's locally modified bundle was upgraded.

### Evidence, tier, source and date

- E7. Operator-placed report, 2026-10-23: `INTAKE.md`, Observation and Reproduction, identifies 1312×1199, viewport 1440 and `/contact-information`.
- E8. Primary repository code, inspected 2026-10-23: `scripts/render-page.ts:280` `heroBgImg` emits the image. `templates/styles.ts:280–282` positions it over the full hero with `object-fit: cover` and puts content above it.
- E9. Primary repository tests, inspected 2026-10-23: `test/hero-photo.test.ts:260–320` already exercises variants, home/inner pages, 360/1440 and light/dark schemes, including rectangle and overflow checks. These inspected checks do not alone prove successful photo decoding or the exact reported dimensions.

### Pitfalls and what removes them

- R7. Header-only image fixtures validate dimensions without painting an image. Use real decodable bytes at the reported dimensions, await successful decoding, and retain a capture with visible features that would reveal a seam or second copy.
- R8. A fresh default render can pass while an upgrade remains pinned. Combine the frozen-version hero/section proof with the supported upgrade selection from R6.
- R9. Closing upstream can imply an unperformed consumer repair. Record the tested fixture, bundle/version and dimensions. State that consumer rollout was not performed.

### Additional question

Q6. Is the original photo available in permitted fixture sources? If not, use a decodable same-dimensions image and label the result as a controlled reproduction. Original-photo availability should not block a mechanism regression test.

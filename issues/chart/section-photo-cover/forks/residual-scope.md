# Residual scope

## Question

Q1. A measurement on 2026-10-23 shows that a `section-background` photo is fully hidden today. The section emitted by `scripts/render-page.ts` `bodyWithPhotos` and its child `<div class="bg-surface-card">` have identical boxes at 360 and 1440. The card's surface colour is an opaque hex value (`templates/styles.ts` `schemeDecls`, `.bg-surface-*` carriers), so no section pixel is ever painted and tiling there cannot be seen. A second measurement shows the reported hero case, a 1312x1199 photo at 1440 with the 1.10.3 hero rules, gives one `<img>` sized to the hero box with `object-fit: cover`. Given this, what does this chart deliver for #379: close #379 as delivered by `satellite-renderer-1-10-3` @ 8d1ef2ae0 with no leaf, a leaf that makes section photos visible and covering, or a leaf that only adds a regression test for the reported hero size?

### Carries

- Supersedes the premise of [section-cover](section-cover.md): its Q1 and Q3 assumed visible section tiling.
- Hero part delivered by closed leaf `satellite-renderer-1-10-3` @ 8d1ef2ae0 (`heroModule`, `heroBgImg`; `.hero-has-photo .hero-bg`).
- Autopilot: the handed work is #379. The door never extends the handed list and imports nothing new.
- Shared opening map: issues/chart/pruned-child-recovery/slots/map-A.md and map-B.md, sections "#379".

## Findings

- A 2026-10-23, better-than-training, measurement (scratch, discarded): in Chromium (repo `@playwright/test`), the emitted section-photo markup inside `.container`, with an opaque `.bg-surface-card` and a long paragraph, gave section and card rects `[16,53.9,328,890.9]` at 360 and `[176,53.9,1088,314.9]` at 1440, identical in each case. Neither element has padding or border, so child margins collapse outside both. Limit: a replica of the emitted markup and rules, not a full site render. `test/operator-photos-e2e.test.ts` failed 4 of 4 on this root checkout (`expect(...).toBe(true)`, cause not investigated), so it could not supply a render.
- A 2026-10-23, measurement: the 1.10.3 hero rules from `templates/styles.ts` (`.hero-has-photo`, `.hero-bg`) with a decodable 1312x1199 SVG at 1440x800 gave the hero `[0,0,1440,239.9]` and the img `[0,0,1440,239.9]`, natural size 1312x1199. A single `<img>` with `object-fit: cover` cannot repeat. Limit: a replica, not the reporter's bundle. The reporter ran a local 1.10.2-derived cut (INTAKE).

## Taken
- B 2026-10-23 (slots/residual-scope-B.md): same pick. B noted that the measurement shows occlusion only in the measured layouts. A: `templates/styles.ts` has no `[data-section]` or section padding rule, and cards mode nests the `.body-card` inside the same opaque div, so the card covers the section box in every emitted layout. B also noted that a rectangle is not a decode. A: the hero probe waited for `naturalWidth` 1312 x `naturalHeight` 1199, but no capture was kept.
- Merged: slots/residual-scope-merged.md. B rebuttal F1 (slots/residual-scope-rebuttal-B.md): the test-only option is not a vanity test, because it could fail on the old code. The reason to reject it is that nothing justifies a separate leaf. Corrected.

## Taken

A's pick under autopilot, 2026-10-23: `1a`. Not operator words.

- Close Tamdoma/tamdoma-framework#379 as delivered by `satellite-renderer-1-10-3` @ 8d1ef2ae0, with no leaf. Reason: #379 reports a hero seam on a local 1.10.2-derived cut, and official 1.10.3 renders the hero as one `<img>` with `object-fit: cover`. A decoded 1312x1199 photo at 1440 fills the hero box in a replica of those rules. The section placement has a different, unreported defect: the photo is hidden behind its opaque card. Rejected: a leaf making section photos visible (new layout design outside the handed list); a hero-size test-only leaf (fix already on main, no evidence justifying a separate leaf); the earlier section-cover leaf (changes a hidden background, with no exposed region to prove).
- Binding: the close text names the reporter's local cut, claims no consumer rollout, and describes the measurement as geometry plus decode with no capture kept.
- Standing consultant dissent: none.

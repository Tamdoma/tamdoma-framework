# Blind notes, slot A: section-cover

## Q1 mechanism
- Pick: CSS cover rules on the emitted section photo element (`background-size: cover; background-position: center; background-repeat: no-repeat`). Smallest change on the existing path; the section is below the fold, so no LCP stake that justified the hero's `<img>`. Cost: the photo still loads as a CSS background with no srcset.
- Rejected: `<img>` + `object-fit: cover` like the hero. Needs new positioning/stacking markup under the text card, a srcset/derivative path and new tests for a below-fold image; more moving parts for no reported defect.
- Evidence: better-than-training, render-page.ts `sectionPhoto` branch and styles.ts (no size/repeat rule), read 2026-10-23; CSS initial values repeat/auto.
- Pitfalls: a rule on every `[data-section]` would also hit card-group wrappers without photos (render-page.ts emits `data-section` there too); harmless without an image but the rule should target the photo section only. Exact-string tests in operator-photos-e2e.test.ts and photo-emission.test.ts change; update them as false expectations.
- Extra question: none.

## Q2 version
- Pick: independent leaf freezing the next version above `RENDERER_VERSION` at its base; if 1.11.0 lands first, re-cut at rebase. No actual dependency on design-render-path; ordering by version number is file overlap. Cost: whichever merges second re-freezes.
- Rejected: blocked-by design-render-path. Delays a small fix behind a large paid-chain epic.
- Evidence: freeze-renderer.ts refuses to overwrite a complete freeze and re-records expectations; design-render-path state plan.synthesis 2026-10-23.
- Pitfalls: earlier frozen folders must stay byte-identical (existing criterion form from satellite-renderer-1-10-3).

## Q3 hero proof
- Pick: yes, one browser case: a 1312x1199 hero-background at 1440 covers the hero box with no repeat on the new version. Cheap with the existing hero browser suite, and #379 closes on evidence for its reported input.
- Rejected: no proof; #379 would close on the hero leaf's general coverage which used other photo sizes.

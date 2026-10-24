# Merged notes: section-cover

## Q1 mechanism
- Pick (A,B): emit `background-size: cover`, `background-position: center`, `background-repeat: no-repeat` on the section that already carries the inline `background-image`. Removes the browser defaults (repeat, auto) that tile; no new element, stacking or loading policy; text card kept. Cost: crop and possible upscale of small photos; the exact-string expectations in `test/photo-emission.test.ts` and `test/operator-photos-e2e.test.ts` change.
- Rejected (A,B): `<img>` + `object-fit: cover` like the hero; adds DOM, stacking and srcset work with no section loading requirement.
- Rejected (B): `no-repeat` alone, `contain`, or width-only sizing; leaves uncovered space.
- Rejected (B): minimum photo width; does not fix tall sections and mixes sharpness with tiling.
- Evidence (A,B): `scripts/render-page.ts` `bodyWithPhotos` section branch emits the URL and text card with no size/repeat; `templates/styles.ts` has no rule. (B) CSS Backgrounds Level 3, https://www.w3.org/TR/css-backgrounds-3/#the-background-size, sections 2.4, 2.6, 2.9: cover scales to cover both dimensions; defaults are auto and repeat.
- Pitfall (A,B): `data-section` also marks ordinary body cards (`bodyWithPhotos` card wrapper), so the declarations go only on the section-photo emission, not a `[data-section]` selector.
- Pitfall (B): a 1440 viewport does not prove the constrained section is wider than the photo. Removed by a done-criterion with one fixture whose measured section width exceeds the photo width and one whose section height exceeds the photo height, checked at 360 and 1440.
- Pitfall (B): the opaque text card can hide a broken background. Removed by checking exposed background pixels, not only computed styles, with the card unchanged.

## Q2 version
- Pick (A,B): independent leaf, no `blocked-by`. Freeze the next version above `RENDERER_VERSION` at its base (1.10.4 today). If design-render-path's 1.11.0 lands first, rebase and cut 1.11.1, rerunning the proofs on that bundle. Cost: whichever merges second re-freezes.
- Rejected (A,B): blocked-by design-render-path; delays a small fix behind homepage work with no functional dependency.
- Rejected (B): edit a frozen bundle, take 1.11.0, or leave a lower version current after 1.11.0 lands.
- Evidence (A,B): `scripts/render-sites.ts` `RENDERER_VERSION` 1.10.3 and `resolveRendererVersion`; `scripts/freeze-renderer.ts` refuses to overwrite a complete freeze; design-render-path brief reserves 1.11.0, state `plan.synthesis`.
- Pitfall (A,B): earlier frozen folders stay byte-identical to the base (criterion form from satellite-renderer-1-10-3).
- Pitfall (B): a distributed bundle can be stale against source. Removed by running the placement proofs through the final frozen version, after any re-cut.
- Pitfall (B): consumers stay pinned. Existing `resolveRendererVersion` tests in `test/run-render-sites.test.ts` already cover explicit-upgrade selection (A, checked 2026-10-23), so no new criterion.

## Q3 hero proof
- Pick (A,B): yes. One browser case on an inner page: a decodable 1312x1199 `hero-background` at 1440 shows one continuous image covering the hero box, on the new frozen version. Reuses `test/hero-photo.test.ts` machinery. Cost: one fixture case.
- Rejected (A,B): close #379 on section proof alone.
- Rejected (B): markup or rectangle alone as proof; an undecoded image keeps its rectangle. Require decoded image data.
- Rejected (B): repairing the reporter's network or a paid design run.
- Pitfall (B): header-only fixtures (`test/photo-fixtures.ts` `webpVp8Bytes`) parse but do not paint. Removed by real decodable bytes at the reported size.

## Open questions
- (B) Original-photo availability was unverified by B. (A) `find /home/ivan/Work -name 'mailbox-driveway-golden*'` 2026-10-23 found nothing; the photo lives only in the consumer repo MDConsultingNY/see-beyond-beauty. A decodable same-dimensions image is a controlled reproduction, labelled as such.

## Differences
- None on picks. B adds the exposed-pixel and decodable-bytes proof requirements; A accepts both into the criteria.

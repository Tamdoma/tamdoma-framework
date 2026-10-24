# Merged notes: residual-scope

- Pick (A,B): close #379 as delivered by `satellite-renderer-1-10-3` @ 8d1ef2ae0, with no leaf. #379 reports a hero seam on a local 1.10.2-derived cut, and official 1.10.3 replaces the repeating CSS background with one covering `<img>`. Cost (A,B): the hidden section photo stays until it is reported and charted, and upstream close does not repair the reporter's network.
- Rejected (A,B): a leaf making section photos visible. That changes the body-section card/layout design, which nobody reported, and autopilot never extends the handed list.
- Rejected (A,B): a hero-size regression test only. No size-specific code path exists and the fix is already on main; the existing delivery and current evidence do not justify a separate test-only leaf (corrected per B rebuttal F1).
- Rejected (B): the earlier section-cover leaf, because its painted-pixel criterion had no exposed region (leaf-review-B.md F2).
- Evidence (A,B): `bodyWithPhotos` full-width `bg-surface-card` child. Opaque hex surfaces in `templates/styles.ts` `schemeDecls` and (B) `scripts/tokens-css.ts` `hexString`/`parseTokensYaml`. `renderers/1.10.3/render.js` `heroBgImg` and `.hero-has-photo .hero-bg` have no size special case. (B) `test/hero-photo.test.ts` criterion-3 suite covers hero-box coverage at 360/1440 with no literal 1312x1199 case.
- Premise (B): the code supports occlusion in the measured layouts but not a universal "never painted". (A) No `[data-section]` or section padding rule exists in `templates/styles.ts`, and in cards mode the inner `.body-card` sits inside the same opaque div, so every emitted layout has the card covering the section box. Recorded as "hidden in every emitted layout", with the replica limit.
- Pitfall (B): a rectangle is not a decoded-image proof. (A) The hero measurement waited for `img.complete` with `naturalWidth` 1312 x `naturalHeight` 1199 (decoded) but kept no capture. The close cites the delivered mechanism and describes the measurement as geometry plus decode.
- Pitfall (B): a consumer version label is not official bytes. The close text names the local cut and claims no consumer rollout.
- Pitfall (B): photo provenance. (A) `find /home/ivan/Work -name 'mailbox-driveway-golden*'` found nothing on 2026-10-23. The text says "not found locally", not "only in the consumer repo".
- Differences: none on the pick.

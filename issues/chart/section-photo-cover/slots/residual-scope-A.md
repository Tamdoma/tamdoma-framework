# Blind notes, slot A: residual-scope

- Pick: 1a, no leaf. Close #379 as delivered by satellite-renderer-1-10-3 @ 8d1ef2ae0, with the measured cover result for 1312x1199 at 1440 as evidence. Record the hidden section photo in this chart as an observation for the operator. Reason: #379 reports the hero, and the hero is delivered. The section defect is "photo never visible", which nobody reported, and fixing it needs a layout design choice (inset or frame). Cost: the hidden section photo stays until someone files and charts it.
- Rejected 1b (make section photos visible and covering): new product design outside the handed #379, and autopilot never extends the handed list.
- Rejected 1c (hero regression test only): the fix is on main, so there is no red-first bug and no new behaviour. Under standing design that is a vanity test.
- Evidence: measurements in fork Findings (Chromium replica, 2026-10-23); `templates/styles.ts` `schemeDecls` (hex surfaces) and `.hero-has-photo .hero-bg`.
- Pitfalls: closing on a replica rather than a real render. Removed by the mechanism: `<img>` + `object-fit: cover` cannot repeat at any size, and `test/hero-photo.test.ts` already checks hero-box coverage at 360 and 1440 on 1.10.3.

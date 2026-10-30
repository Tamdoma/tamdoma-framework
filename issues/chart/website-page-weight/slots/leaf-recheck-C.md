# Leaf re-check, slot C: website-page-weight

Defects only.

- F1. `photo-width-candidates` criterion 2 (A,B,C) overclaims criterion 4's enforcement: it says a built page that drops the candidate list, width and height "is refused by criterion 4's gate", but criterion 4 only refuses an `<img>` that offers no smaller candidate url. A page whose wiring drops only `width`/`height` while the component still emits `srcset` passes that gate, and the design makes the new SectionImage fields optional with no stated runtime refusal for missing dimensions in the local component form. Criterion 4 therefore catches a dropped candidate list, not dropped dimensions, so criterion 2 as written cannot pass for that case. Evidence: T1, draft `photo-width-candidates/brief.md` done-criteria 2 and 4, and draft `photo-width-candidates/design.md` Leaf architecture ("SectionImage gains optional fields"), read 2026-10-29.

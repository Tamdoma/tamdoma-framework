# Reusing a shared extractor means inheriting its marker halts

Case: render-census-and-meta reused `extractParagraphsFromLines` from mockup-paragraph-coverage to census `src/data/**/*.json` content. The shared line-loop halts `MARKER_EMPTY_REASON`/`MARKER_NO_TARGET` on `mockup-skip:` lines, so a data string containing that literal text would halt the render census with a foreign code.

Evidence: initial review N4 — `run-coverage.ts` had to catch the mockup `CoverageHalt` and the subroutine doc could not name the propagated codes. Repair stripped HTML comments before the marker scan and dropped the foreign catch.

Learning: when a shared extractor owns marker semantics, the caller must neutralize foreign markers in its own input (strip, escape, or filter) rather than catch the shared halt downstream. Catching the shared error type couples the new consumer to another gate's vocabulary; pre-stripping keeps each gate's halt codes its own.

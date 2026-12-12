# Where each visual defect is stopped

## Question

1. #1019: a site's header stays on screen while the page scrolls, and it covers what an in-page link jumps to. Who makes room for the header: the renderer, the site design, or a check?
2. #1050: on a computer screen the menu sat below the first screen and every check passed. What stops that, and what exactly counts as a failure?
3. #1017: photos with a left leg ending in a right foot pass every review. The comment on the report adds a second network with about ten such photos, plus a three-legged patient and a six-toed foot that the present rule already fails. What changes so these are caught, or not made?

### Carries

- [signposts](signposts.md) 1a: the step that makes the thing makes it right; a check only where the maker can't know. 2a: close what no longer holds. 3a: keep a settled rule unless its reason no longer applies.
- Switch-on words (INTAKE.md): less code first, remove redundant code that causes the problem, look at the loops and their signals.
- Operator, earlier door: "you don't have to refix what's already been actually fixed".
- A script decides only what has one right answer; a model's judgment is recorded with its reason and evidence, never replaced by a count or a text match.
- The variety directions (each site's header is `sticky` or `static`) stay.

## Findings

Returns: slots/visual-misses-A.md, -B.md, -C.md; merged: slots/visual-misses-merged.md; rebuttals: slots/visual-misses-rebuttal-B.md, -C.md.

- #1019 is a regression (A,B,C): renderers 1.5.0 to 1.11.3 carried `h1, h2, h3, [id] { scroll-margin-top: var(--pinned-offset, 6rem) }`; e3cef45a3f (2026-10-26) dropped it with the pooled render path.
- #1050: `EXPR_HEADER_FIT` measures left and right edges only (A,B,C). Not a regression.
- #1017: not a regression. Its 2026-12-08 comment shows the rule's existing limb and digit clauses were missed too (A,B,C).

## Charting proofs

Free, headless, 2026-12-10, main b78b98b7f9, scratch pages, local files, no identity. Script: scratchpad probe.mjs (discarded), calling page-measure.mjs `captureAnchor`, `measureHeaderFit`, `captureScrolled`.

- sticky 140 px header, no room: anchor at 390 and 1440 `{"target_visible":true,"covered_by_pinned":true}`. Same page with `html { scroll-padding-top: 150px }`: `covered_by_pinned` false at both.
- sticky rail, brand grows, menu at the bottom of a page many screens tall: header_fit at 1024 and 1440 `{"form":"inline","wrapped":false,"broken_labels":0,"label_lines":[],"overflow_px":0,"links":5,"rows":5}`; scrolled at 1440 `{"scroll_y":1200,"pinned_visible":true}`. Both faults of #1050 reproduced.
- Limits: scratch pages, not a real site package; the measures were not run on a prepared preview.
- Cleanup: the browser's runtime folder was removed by the run.

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a.

- **1a header room (#1019).** The design unit says that a sticky header covering the top sets `scroll-padding-top` at every width where it is sticky. The save check, which already has a browser on the prepared preview, runs the existing anchor measure at 390 and 1440 and refuses a covered target. The review keeps its own anchor check. Reason: the designer owns the header and can't see its drawn height, so here a check is right (signpost 1a's exception); it runs before build. Rejected 1b, the renderer adds fixed room: one size was wrong before (9rem to 21rem by variant), it needs a new frozen renderer, and sites on older renderers miss it. Rejected: taking the review's anchor check away, because a chrome text repair after the save can make the header taller (C), and the preview has no photos (B).
- **2a menu place (#1050).** `overflow_px` in the desktop header measure also counts the top and bottom of the screen, for each top-level menu item and the closed menu's button when shown. `pinned_visible` in the scrolled measure needs a menu item or menu button inside the pinned header to be on the screen, when the pinned header holds any; otherwise its own box decides, as today (B). Reason: whether a menu is on the screen has one right answer, and the reviewer saw the picture and passed it. Cost: a side menu taller than 800 px now fails. Rejected 2b, a new field: a second name for the same thing.
- **3a photo sides (#1017).** Where photos are planned, a subject showing bare hands or feet asks for both, toes or fingers toward the camera, big toes inside. The photo rule, version 1.4.0, names a wrong-side body part; before a pass the judge looks at the whole image to count each person's limbs and find each hand's and foot's side from the limb it joins, then crops and counts digits; the review's `shows` line says what it found. No script reads that line's words, and only a visibly wrong side fails. Cost: placed photos are judged again once. Rejected 3b, only the rule word: the three legs broke a rule that was there.

Dissent: B would also remove "from the shoulders down" from photo-generate.ts; left out, since nothing shows that prompt made the bad photos.

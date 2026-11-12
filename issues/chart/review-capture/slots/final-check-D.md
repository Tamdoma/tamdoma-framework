# Final-shape check, chart review-capture, slot D

Read 2026-11-12: forks/capture-settle.md and forks/label-lines.md, sections Taken. PM = `.claude/skills/_shared/libraries/page-measure.mjs` at HEAD be597f3f52. Probe 3 = one local headless run through PM on a throwaway fixture, 2026-11-12, deleted after (tier 1, own observation).

## capture-settle

- C1 wrong: the filter "end time finite and playback rate not zero" also finishes paused animations. Probe 3: `#p{animation: reveal 300ms forwards paused}` (runs only on `:hover`) read `opacity: 0.2, paused` before and `opacity: 1, finished` after `finish()`. The capture would then show a state the visitor sees only on hover, which breaks "a static defect stays visible" and the chart's scope line. Change: finish only animations whose `playState` is `running`. Add the paused case to the fixture.
- C2 conflict between two decisions: "before every layout or visibility read in the seven capture sites" against "not a precondition of the interactive proofs". `EXPR_LAST_LINK_VISIBLE` is a visibility read inside the Tab walk, and the JavaScript-off tab reads `EXPR_MENU_STATE` right after its tap. Change: state that settle runs once per triggering action in the capture tab (load, menu click, each nav-group open, scroll, anchor arrival), and that the Tab walk, tap close and JavaScript-off tab add no settle.
- C3 unprovable as written for `measureOnce`: it flips `emulate_media reduced-motion` and back, then reloads with scripts off. A package rule under reduce can start a new animation, and `EXPR_HIDDEN` is read right after the flip. Change: name whether settle reruns after the media flip. My pick: yes, once after `emulate_media reduced-motion`, because `reduced_motion_visibility.newly_hidden` is a judged visibility read. The script-off read is `innerText` length and needs none.
- C4 order in `measureOnce`: at HEAD the screenshot is the first step and `EXPR_MOTION` runs sixth. "Read before settle" moves `EXPR_MOTION` ahead of the screenshot. Fine, but say so, because the `evidence.afterScreenshot` hook order is tested.

## label-lines

- L1 conflict with the code at HEAD: "minus the brand" has no single meaning. In `EXPR_PHONE_HEADER` the package-chrome brand is the logo plus every rendered text node in the header outside the site menu, which includes the nav links and the CTA. Under that rule nothing is left to measure on package chrome. Change: define the brand for this measure as the anchor holding `img.site-logo`, else the first anchor in the chrome root, and say it is not the phone-header brand rule.
- L2 conflict with the code at HEAD: `EXPR_HEADER_FIT` finds `nav.site-nav ul` at document scope, and `JS_CHROME_ROOT` is `.site-topbar`, `.site-header`, or the `header` owning the site menu, and can be null. An inline bar outside that element, or a page with a null root, gets no `label_lines` while `links` still counts its items. Change: the control set is the chrome root's controls plus the items of the visible lists `EXPR_HEADER_FIT` already measures. A null root with no list reports an empty list.
- L3 dependency stated as none but used: "late fonts removed by capture-settle's font wait". If label-lines lands first, the wrap measure still races fonts. Change: either the label-lines criteria use local fonts only and name the font case as covered by capture-settle, or add a blocked-by. My pick: the first, no blocked-by.
- L4 none on Q3 and Q4, the N4 item, or the split.

## What an implementer would have to guess

The `playState` filter (C1); where settle reruns (C2, C3); the brand and control scope (L1, L2); that `a.effect` can be null and must be skipped; the top tolerance for line grouping (left to the plan, acceptable); and which shape files need the new field: the `header` stub in `satellite-site-capture.ts`, `page-measure.d.mts`, and the review-case fixture builder in `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts`.

# Opening map, chart review-capture, slot A

Written by A at HEAD be597f3f52, 2026-11-12, before reading any peer map.

## 1. Verified at HEAD

- #607 holds. `captureMenuOpen` (.claude/skills/_shared/libraries/page-measure.mjs) clicks `details.site-menu > summary` and runs `screenshot` on the next line, then reads `EXPR_MENU_STATE`. Nothing waits for, finishes or disables animations or transitions. Tier: better-than-training, inspected code.
- The same pattern is in every capture op in the file: `measureOnce` (default page captures, screenshot right after `setViewport`), `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`, `captureNavGroupsOpen`. `captureAnchor` and `captureScrolled` already fixed only the smooth-scroll part (instant-capture-scroll). So mid-animation capture is a class, not one op: hero fade-ins on load, panel transitions in nav-groups, icon transitions.
- The library already uses `emulate_media reduced-motion` in `measureOnce`, only to compute `reduced_motion_visibility`, then resets to `none`.
- #612 holds. `EXPR_HEADER_FIT`: `rows` groups link rects by top within 4 px, `wrapped = rows > 1 && some row has >= 2 links`, `broken_labels` counts a word whose own rects span > 1 top (mid-word split) or straddle the viewport's right edge. A whole-word wrap inside one link changes none of them. The header_fit result has no field for "this link's label takes two lines".
- The CTA: the measure only reads links inside the nav `ul` lists. A header CTA outside those lists is not measured at any width. The phone header shape (`EXPR_PHONE_HEADER`, 360/390) measures brand clip, page overflow and toggle only, so the reported phone CTA wrap (site-9 "Start here") has no measure at all.
- Both measured shapes block: `measuredStateFailures` in .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts runs the rubric rule as code, and `requireMeasuredJudged` halts `REVIEW_MEASURED_UNJUDGED` when a measured failure has no P1 fail. So any new failing measured field is a change to what blocks (needs row N4).
- Rubric text (.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md, state captures): `broken_labels` is described as "a link's label clipped or ellipsized", `wrapped` as "the bar's links spill to a second row". The reviewer gets measured fields plus PNGs and passed site-8 with zero findings although the PNG showed two-line labels.
- Package contract (.claude/skills/design-satellite-homepage/subroutines/units/site-design.md): packages own all chrome CSS; "The renderer supplies no icon and no label styling"; the renderer already injects one zero-specificity `:where()` default for photo sections.

## 2. Mechanisms

M1 (capture timing, #607): every capture op screenshots and measures at an arbitrary moment after the last input, while the page may still be animating. The review then judges a frame no visitor dwells on. The cause is in the shared capture library, not in one op.

M2 (measure gap, #612): the header measure answers "do links spill to a second row" and "is a word split", but not "does a label occupy more than one line". The rubric trusts the numbers, so the reviewer reads the passing measure over the PNG. The CTA and the phone header are outside the measure entirely.

Shared cause: the review's evidence is not the settled, rendered state a visitor sees, and the numbers stand in for the picture where they do not cover it. They are two mechanisms with one owner file; they do not need one fix.

## 3. Forks

F1 How does capture reach the settled state?
- 1a (A's pick) One shared settle step in page-measure.mjs, run before every screenshot and every state read: finish every finite running animation and transition (`document.getAnimations()`, `animation.finish()` where the effect's iterations are finite), leave infinite ones alone. Zero wall time, deterministic, shows the end state a visitor sees. Breaks: nothing visible; `motion_observed` must still list animations (it also reads computed styles). Invites later: a JS-driven menu animating through rAF/setTimeout is not a Web Animation and is not settled; today menus are renderer-owned `details` with no package script, so this is out of reach.
- 1b Wait on `animation.finished` with a cap. Costs real time per capture, still needs a cap and a rule for infinite animations.
- 1c Emulate reduced motion during capture. Changes what is rendered (packages may hide or restyle under reduced motion) and depends on every package writing the rule; it does not settle a package that animates without a reduced-motion rule. Rejected.
- 1d Producer rule: forbid opacity-start animations on the menu in the package contract. Removes design freedom and leaves the other captures unsettled. Rejected.

F2 How is a wrapped label made visible to the review?
- 2a (A's pick) Producer default plus existing check: the renderer adds a zero-specificity `:where()` default `white-space: nowrap` for the desktop nav link and group-summary labels (and the header CTA if a renderer hook exists). A label that does not fit then overflows, which `overflow_px` already measures and blocks. No new blocking field. Cost: a renderer change carried to built networks by renderer pin bump and republish; a package may override it.
- 2b Measure fix: count line boxes per measured link (text Range rects with distinct tops) and fail when > 1, extending `broken_labels` or adding `wrapped_labels`. A new blocking condition (N4). Works with any package CSS.
- 2c Report only: add the per-link line count as a fact and tell the reviewer to judge the PNG. The reviewer already missed a visible wrap; a fact that blocks nothing repeats #612.
- Question to settle in the round: is a deliberate two-line label ever wanted? If yes, 2b with a judgment escape is needed; if no, 2a.

F3 Which elements and widths? Desktop nav links and group summaries at 1024/1440 are in scope by report. The header CTA at every header width and phone menu links in the open panel are candidates. A phone menu link wrapping inside a vertical panel is normal and should not fail.

F4 Rubric wording: the rubric describes `broken_labels` as "clipped or ellipsized", which matches neither the code (mid-word split or viewport-edge straddle) nor a wrap. Whatever F2 picks, the rubric line is rewritten to the code's real meaning.

## 4. Practitioner questions and pitfalls

- Playwright `toHaveScreenshot` / `screenshot({ animations: "disabled" })`: finite CSS animations and transitions are fast-forwarded to completion, infinite ones cancelled to initial state (better-than-training, playwright.dev/docs/api/class-page#page-screenshot, from training; peers to confirm with a dated read). Supports 1a's finish-not-wait.
- Chromatic pauses CSS animations, by default at the end state in current versions (model-knowledge; peers to confirm).
- Infinite animations (spinners, marquee): finishing throws or loops; skip them. Transitions with a delay are in `getAnimations()` once started; a transition not yet started at settle time is missed, so settle runs after the input event's style recalc (one rAF).
- Fonts: label wrap depends on the loaded web font; captures already run after load, but `document.fonts.ready` should be awaited before the header measure, or a fallback font's widths are measured.
- Device scale and zoom: measures use CSS px rects; unchanged.
- Icon-only links and labels with `<br>`: a `<br>` is a deliberate two-line label; 2a ignores it (nowrap does not cancel `<br>`), 2b would count it.

## 5. Proposed split

- Leaf L1 capture-settle (M1): the shared settle step in page-measure.mjs used by every capture op before screenshot and state reads; done when a fixture whose menu panel fades from opacity 0 over 220 ms is captured fully opaque, and a fixture with an infinite animation still captures and measures. No dependency.
- Leaf L2 label-wrap (M2): per F2. Independent of L1 (both edit page-measure.mjs, which is file overlap, not a dependency).

## 6. Outside operations

None outside this machine. Proof: local headless browser runs through the shared `launchIsolatedBrowser` on framework fixtures (page-measure.test.ts already builds fixture pages and calls `captureMenuOpen` and `measureHeaderFit`). No live or paid call.

## 7. Redundant parts that can go

- The rubric's wrong description of `broken_labels`.
- If 2a: nothing new is added to the measure, and `rows` stays a diagnostic.
- The per-op `scroll-behavior` overrides could fold into the shared settle step (one place that makes the page still before a read); optional, only if it stays one helper.

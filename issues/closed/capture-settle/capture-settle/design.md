# Design: capture-settle

## Binding decisions, verbatim

From issues/chart/review-capture/forks/capture-settle.md, "## Taken" (A's picks under full autopilot, 2026-11-12; the correction binds where it changes the earlier lines):

Q1: 1a. Reason: the page was right and the observation was wrong, so the producer to fix is the capture; finishing finite effects removes the race class with no timer and keeps package animations legal (signposts 1a, 3a, 4a). Rejected: 1b adds a timer and a cap, the shape anchor-scroll-settle rejected; 1c does nothing without a package media rule (probe) and photographs a design most visitors do not get; 1d removes a design a visitor sees correctly and leaves the other six capture sites racing.

Binding decisions:
- One settle helper in page-measure.mjs. It awaits `document.fonts.ready`, then makes one pass over `document.getAnimations()` and calls `finish()` on each animation whose effect end time is finite and whose playback rate is not zero. No second pass, no poll, no sleep.
- It runs after the triggering action and before every screenshot and every layout or visibility read in the seven capture sites (`measureOnce`, `captureMenuOpen`, `captureNavGroupsOpen`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`), and in `captureNavGroupsOpen` before each panel's measure.
- It is not a precondition of the interactive proofs in `captureMenuOpen` (Tab walk, tap close, JavaScript-off open and close), which judge live behavior (C).
- In `measureOnce`, `motion_observed` is read before the settle step, so the motion inventory records the page's natural motion (B).
- The instant-scroll overrides in `captureScrolled` and `captureAnchor` stay (anchor-scroll-settle lock).
- A static defect stays visible: the helper finishes animations, it never sets a style (B).
- Script-chained motion is out of reach and recorded as such; it reopens if packages get scripts.

Q2: 2a. Reason: a loop has no resting state; cancelling shows a first frame no visitor settles in, which can itself be `opacity: 0`; `motion_observed` already names loops, so no new field (A,C,D). Rejected 2b for that reason. B's position, kept: never describe a loop's frame as settled; any refusal of unresolved motion would go to N4, and none is proposed.

Correction, 2026-11-12 (A, after the final-shape check):
- The settle helper finishes only animations whose `playState` is `running`, whose timeline is `document.timeline`, whose effect is not null, whose effect end time is finite and whose playback rate is not zero. Paused animations (for example one that runs only on `:hover`) and scroll-driven animations (`animation-timeline: scroll()` or `view()`) are left untouched.
- Settle runs once per triggering action in the capture tab: page load, the menu click, each nav-group open, the scroll, the anchor arrival. The Tab walk, the tap close and the JavaScript-off tab add no settle.
- In `measureOnce`, settle runs once more right after `emulate_media reduced-motion` and before the `EXPR_HIDDEN` read, because `reduced_motion_visibility.newly_hidden` is a judged visibility read; the script-off text count needs none.
- In `measureOnce`, `EXPR_MOTION` moves ahead of the settle step and therefore ahead of the screenshot; the `evidence.afterScreenshot` hook still runs right after the screenshot.
- Fixture cases added to the proof: a paused animation stays paused and unchanged, a scroll-driven animation stays untouched.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 1a (fewer parts), 3a (one shared part), 4a (fix the producer, here the capture), 6a (fixes reach built networks through an existing path, no migration).

Exclusions: the header label-line measure, the rubric wording and the site-design sentence belong to leaf label-lines (issue label-lines), which consumes this leaf's font wait. No change to `verify-rendered-review.ts`, to the rubric, to blepsis or to package rules.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: the proof is real headless-browser runs through page-measure's own `launchIsolatedBrowser` on synthetic fixture pages, in `.claude/skills/_shared/libraries/page-measure.test.ts` beside the existing nav-chrome fixture tests; no model or outside call. Criterion 1 is a bug fix shown red first (the PNG pixel inside the fading panel is not the settled colour at the base). Criteria 3 to 5 show one deliberate break each (removing the settle call, or for criterion 5 the font wait, from the op under test turns its case red). Criterion 2's break is dropping the `playState`, timeline and rate conditions from the filter, which turns the paused, scroll-driven and zero-rate cases red (C). Criterion 5's late font is in-test setup: a fixture script adds a `FontFace` after load and the in-test server releases the font response only after the capture has started; if the plan cannot make the base red this way, criterion 5 is cut at plan review and recorded as unproven, and the font wait stays in the helper (D,C). Fixtures use synthetic labels and colours; no client data (needs row N6 not consumed).

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/page-measure.mjs` (one settle helper; its calls in `measureOnce`, `captureMenuOpen`, `captureNavGroupsOpen` and `EXPR_NAV_GROUP_STATE`, `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`), `.claude/skills/_shared/libraries/page-measure.test.ts`.

Literal interface: the helper is internal to page-measure.mjs; no exported signature changes; every capture op keeps its return shape.

States this change alters and their consumers:
- Screenshot and read timing of every capture op. Consumers: `satellite-site-capture.ts` (rendered review captures, `measurementIdentity()` changes so stored captures recapture on rerun); `finished-site-review/site-capture.ts` (website finished-site review, uses `capturePage` with the `afterScreenshot` hook); `test-audit-design-impeccable/kit/scripts/review-variants.mjs` (mockup variant review); `dev-build-emdash/scripts/crawl-compare.ts`, `scripts/lib/compare.ts` and `scripts/add-offer.ts` (EmDash capture and comparison). Each now sees resting-state captures. Open for the plan: whether any of these compares a PNG or measured value against a stored baseline that recorded a mid-animation state (D named the capture-session storefront fixture hashes); such a baseline is re-recorded through its own capture command, never hand-patched.
- `measureOnce` order: `motion_observed` moves before the first settle and the screenshot; `evidence.afterScreenshot` still runs right after the screenshot (tested in page-measure.test.ts, "Criterion 4: the walk leaves nothing on the page").
- `nav_groups` values: each panel is measured after its open animation finishes, so `overflow_px` and `hidden_links` describe the panel at rest. `EXPR_NAV_GROUP_STATE` opens and measures in one synchronous eval today; with the font wait it becomes a promise-returning expression that settles between the open and the measure (D).
- Committed rendered-review cases (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub`, `distinct-15`) hold captures built by `build-review-cases.ts` through page-measure. No test pins them to `measurementIdentity()`, and this leaf does not rebuild them (D). Leaf label-lines rebuilds them.
- Open for the plan: `measureOnce` flips `emulate_media` back to `none` and then runs `evidence.beforeScriptOff`, which `finished-site-review/site-capture.ts` uses for card evidence (`routeCardEvidence`). If a package's reduce rule swapped an animation, the flip back restarts it; the plan decides whether one settle follows the flip back (D).

Dependencies: none.

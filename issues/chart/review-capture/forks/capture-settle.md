# Capture settle

## Question

Q1. How does a capture reach the resting state a visitor sees before its screenshot and its layout reads?
- 1a (recommended) One settle step in `.claude/skills/_shared/libraries/page-measure.mjs`: await `document.fonts.ready`, then in one pass call `finish()` on every animation from `document.getAnimations()` whose effect end time is finite and whose playback rate is not zero. Run it after each triggering action and before every screenshot and every layout or visibility read, including each nav-group panel before that panel is measured. No timer.
- 1b Await each animation's `finished` promise with a time cap.
- 1c Emulate `prefers-reduced-motion` during capture.
- 1d Forbid opacity-start menu animations in the package rules.

Q2. What happens to animations that have no end (loops, spinners) or are paused?
- 2a (recommended) Leave them as they are. `motion_observed` already names them, read before the settle step.
- 2b Cancel them to their first frame, as Playwright does.

### Carries

- Signposts (forks/signposts.md, Taken): 1a fewer parts wins; 3a one shared part; 4a fix the producer, here the capture producer; 6a forward path through an existing route.
- Earlier lock: issues/chart/anchor-scroll-settle/forks/instant-arrival.md, Taken: stability timers and fixed sleeps were rejected; smooth scrolling is not in `getAnimations()`, so the instant-scroll overrides in `captureScrolled` and `captureAnchor` stay.
- Package rule: packages carry no scripts (`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, Constraints), so script-timed motion cannot occur in a package.

## Findings

Full returns: slots/map-A.md to map-D.md, slots/map-merged.md, slots/rebuttal-B.md to rebuttal-D.md.

- better-than-training, inspected code at HEAD be597f3f52: `captureMenuOpen` clicks the summary and screenshots on the next call; all seven screenshot sites shoot right after load or action; `captureNavGroupsOpen` measures each panel the moment it opens; `measureHeaderFit` never awaits fonts (A,B,C,D).
- better-than-training, local probes on synthetic fixtures, 2026-11-12: a 220 ms opacity panel read `[255,216,216]` instead of `[255,0,0]` in the PNG while every functional menu field passed (B); 4 ms after the click `opacity: 0` with one running animation, and `finish()` gave `opacity: 1` in the same eval (D); reduced-motion emulation left `opacity: 0` because the package has no media rule (B,D); a 300 ms delayed transition and a `.menu-icon::before` animation were both in the first `getAnimations()` read and both finished in one pass; a script-chained animation started on `transitionend` did not appear after three further evals, because the event needs a rendered frame (D, rebuttal).
- better-than-training, Web Animations spec (https://drafts.csswg.org/web-animations-1/#dom-animation-finish, read 2026-11-12): `finish()` throws InvalidStateError on an infinite end time and on a zero playback rate (B).
- practitioner, Playwright `screenshot({ animations: "disabled" })` (https://playwright.dev/docs/api/class-page#page-screenshot, read 2026-11-12): finite CSS animations, transitions and Web Animations are fast-forwarded to completion, infinite ones cancelled to their initial state. Chromatic (https://www.chromatic.com/docs/animations/, read 2026-11-12) pauses CSS animations at their end and leaves JS motion alone (B,C,D). Both remove motion instead of waiting on wall time; this decided 1a over 1b.
- `measurementIdentity()` hashes page-measure.mjs, so the change recaptures built networks on their next rerun (B,C,D).
- Slots differed on Q2: leave running (A,D, then C), cancel (C, withdrawn), report without claiming settled (B).

## Taken

A's pick, 2026-11-12, under full autopilot. Not operator words.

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

Pitfalls avoided: the infinite and zero-rate throw is removed by the finite-end and nonzero-rate filter; delayed transitions and pseudo-element animations are covered because `getAnimations()` lists them on the first read (probe), kept as fixture cases; chained-by-script motion cannot occur in packages; built networks recapture through `measurementIdentity()`.

Drawing kept for 1a:

```text
click / load / open panel
        |
   fonts.ready
        |
 finish() finite, rate != 0   (one pass)
        |
 screenshot + layout reads
```

Standing dissent: none.

Correction, 2026-11-12 (A, after the final-shape check, slots/final-check-B.md to final-check-D.md; supersedes the filter and placement lines above where they differ):
- The settle helper finishes only animations whose `playState` is `running`, whose timeline is `document.timeline`, whose effect is not null, whose effect end time is finite and whose playback rate is not zero. Paused animations (for example one that runs only on `:hover`) and scroll-driven animations (`animation-timeline: scroll()` or `view()`) are left untouched (D probe 3: a paused animation went from `opacity: 0.2` to `1` under the old filter; C: scroll-driven end state depends on scroll position).
- Settle runs once per triggering action in the capture tab: page load, the menu click, each nav-group open, the scroll, the anchor arrival. The Tab walk, the tap close and the JavaScript-off tab add no settle (D, C).
- In `measureOnce`, settle runs once more right after `emulate_media reduced-motion` and before the `EXPR_HIDDEN` read, because `reduced_motion_visibility.newly_hidden` is a judged visibility read; the script-off text count needs none (D).
- In `measureOnce`, `EXPR_MOTION` moves ahead of the settle step and therefore ahead of the screenshot; the `evidence.afterScreenshot` hook still runs right after the screenshot (D).
- Fixture cases added to the proof: a paused animation stays paused and unchanged, a scroll-driven animation stays untouched.
These refine the filter and placement; they add no new part. They are checked in the leaf-review exchange.

## Charting proof

- 2026-11-12, slot A, local user, repo be597f3f52, bun 1.4.4, the Playwright-managed Chromium that `launchIsolatedBrowser` resolves. Command: `bun <scratchpad>/probe.ts <scratchpad>/probe-site` from the repo root, a throwaway script calling page-measure's own `launchIsolatedBrowser`, `openPage`, `setViewport`, `bcOk click`, `evalOnPage` against a synthetic page served by `static-http.mjs serveStatic`. Inputs: menu panel `animation: fadein 220ms` from opacity 0, summary `transition: color 220ms 300ms`, `.menu-icon::before` `animation: spin 400ms 1`, an infinite loop, a `paused` animation (opacity 0.2 to 1), a scroll-driven animation (`animation-timeline: scroll()`). Result after the click at 390x844: six animations listed, panel opacity 0; the settle expression of the Taken correction (fonts.ready, then `finish()` on running, `document.timeline`, effect not null, finite end, rate not 0) finished 3 (the panel fade, the delayed transition, the `::before` spin) in one pass; panel opacity 1; the paused animation stayed paused at 0.2; the loop and the scroll-driven animation stayed running. Cleanup: probe files deleted after the run, browser runtime removed by `closeBrowser`. Limits: no PNG pixel read in this probe (B's map recorded the PNG at `[255,216,216]` before settling); `captureNavGroupsOpen` and `measureOnce` were not exercised; no script-chained animation.
- 2026-11-12, slot A: `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` from the repo root at be597f3f52: 45 pass, 0 fail (137 s). Limits: the other page-measure consumers' tests (finished-site-review, review-variants, dev-build-emdash capture and compare, run-fixtures) were not run.
- Forward path, inspected 2026-11-12: `measurementIdentity()` in `.claude/skills/_shared/libraries/satellite-site-capture.ts` hashes `page-measure.mjs`, `satellite-site-capture.ts` and `prepare-rendered-review.ts`; `prepare-rendered-review.ts` reuses a stored capture only when `manifest.measurement_hash === await measurementIdentity()`, so built networks recapture on the next review-prep run after `framework:update`.

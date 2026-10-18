# Brief: motion-probe-scroll

## What
The motion probe positions each control with instant scrolling, so a page's CSS smooth scrolling never makes it measure a control mid-scroll. The bounded settle for the control's own effect stays.

## Why
The probe calls `scrollIntoView` without a behavior, so under `scroll-behavior: smooth` it samples while still scrolling and reports a working FAQ as `control_no_effect` (#272).

## Done-criteria
1. On a page with smooth scrolling on the root and on a nested scroll container, an initially offscreen working FAQ control reports its effect, and neither the smooth scrolling nor the starting position changes that verdict (A,B).
2. An inert button on the same page still reports `control_no_effect`.
3. The synchronous no-JavaScript path also positions instantly before sampling.
4. A page without smooth scrolling gives the same verdicts as today.

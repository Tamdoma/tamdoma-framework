# Rebuttal, chart review-capture, slot D

Read 2026-11-12: map-merged.md only. Probe 2 = one local headless run through page-measure.mjs on a throwaway fixture, 2026-11-12, deleted after (tier 1, own observation). Fixture: menu panel with `transition: opacity 220ms 300ms` under `@starting-style`, a `.menu-icon::before` animation, and a script that starts a second animation on `transitionend`.

## Verified at HEAD

None.

## Mechanisms

None.

## Options with tags

- R1 chained effects, "one more pass or a short bounded poll (C,D,B)". I disagree with the poll and now withdraw my own "one more pass". Probe 2: after `finish()`, three further evals in a row still showed the chained element at `opacity: 0` and no second animation. The `transitionend` event needs a rendered frame, so a second pass only works with a wait, which is the timer this chart rejected. A CSS-only chain uses `animation-delay`, and every delayed effect is already in `getAnimations()` and finished in pass 1. Only a script can chain on an event, and packages carry no scripts (issues/chart/anchor-scroll-settle/forks/instant-arrival.md, section Taken, read 2026-11-12). Change: one pass, no second pass, no poll. Record script-chained motion as out of reach, to reopen if packages get scripts.
- R2 tag error, "before every screenshot and every state read, including each nav-group panel before its measure (A,B,C,D; per panel B,D)". I wrote the helper for the 7 screenshot sites and fonts before the header eval. I did not write "every state read" or "per panel before its measure". I accept both on the merits: `captureNavGroupsOpen` measures each panel when it opens.
- R3 elements, open phone menu links "include (B,D)". I change position to exclude. Stacked menu links wrap normally, the reviewer sees the PNG, and neither report names them. This also removes my split dependency (see Split).

## Pitfalls and what removes them

- R4 "Delayed or next-frame transitions missed: settle after one frame, with a bounded second pass (A,C,D)". Tag error and a disagreement. I wrote the opposite: a pending transition is already in `getAnimations()`. Probe 2 confirms it: the 300 ms delayed transition and the `::before` animation were both listed as running in the first eval after the click and both finished in the same eval (`panel: 1`, `finished: 2`). `getAnimations()` flushes style first. Change: drop "settle after one frame" and the second pass. The pitfall is removed by the single pass.
- R5 "`finished` rejects on cancel: not used (D,C)". Tag error. My map has no such line. I agree with the point.
- R6 addition to "`::before` icon animations: include in the fixture proof". Probe 2 already shows `getAnimations()` returns the pseudo-element animation (`spin:running:::before`) and `finish()` ends it. The fixture stays as the regression test, the open question is closed.

## Split proposals

- R7 "D: label lines in `menu_open` would read after settle, run settle first or merge". Withdrawn with R3. The two leaves are independent. Both still edit page-measure.mjs, so each rerun recaptures once.

## Where slots differ

1. Renderer nowrap default: against. Measure plus fact. It forbids the decided rail wrap and does not reach package CTA markup.
2. Infinite animations: leave running. Cancelling shows a first frame the visitor sees for one instant, and `motion_observed` already names them, so no new field.
3. Reviewer judgment sentence: needs N4. The rubric's fail list is closed, so a new reviewer fail is a change to what blocks.
4. Elements: whole chrome root minus brand. A CTA hook needs a renderer change and a package change, and built packages would lack it until redesigned.
5. Open phone menu links: not measured (changed, R3).
6. Producer instruction: one sentence in site-design.md. It is the only producer-side part, and B's package repair still runs on the reviewer's finding.

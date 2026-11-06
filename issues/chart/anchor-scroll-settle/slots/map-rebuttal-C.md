# Rebuttal C: anchor-scroll-settle

- Q1: I withdraw my O1 pick. O2 removes the race, O1 only guards it.
- Concrete failure of O1: D's trace shows frames 0-1 at y=0 before movement starts, so a stability wait needs an arming rule plus a timeout, and the timeout fallback keeps the false-fail class alive. That is more moving parts for a weaker guarantee.
- No concrete scroll-triggered effect found that O2 loses. The fields read are destination-only: `EXPR_ANCHOR_STATE` and `EXPR_SCROLLED_STATE` in page-measure.mjs test rect, `checkVisibility`, pinned hit-test, and `scroll_y` at the final position, and `scroll-behavior` does not change any of them at rest. My map named no file evidence for a transit effect on these fields, and I found none on recheck.
- Each capture uses a fresh tab, so the forced `scroll-behavior: auto` cannot leak into other captures, and D's proof shows the same destination (target top 79.9, scrolled y 1200) immediately.
- Pick O2. No other disagreement.

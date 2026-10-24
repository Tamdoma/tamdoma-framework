# Phone chrome rebuttal B

## Disagreements

- **D1 — JS-off opening is not already measured.** The merge conflates `js_off_visibility` text preservation with operating the disclosure without JS. The existing `captureMenuOpen` at `page-measure.mjs:1050-1064` clicks the summary and checks open/link reachability, but does not establish a JS-disabled open-and-close interaction. My position requires that explicit interaction check, especially where the panel covers the summary.
- **D2 — 1b does not require JS for navigation itself.** The offered option shows navigation inline without JS. I reject its additional state and presentation mechanism, not a claim that its links become unavailable. Rewritten capture selectors are an implementation cost, not a usability defect.
- **D3 — Brand clipping needs more than scrollWidth/clientWidth.** My Q2 notes require visible text and clipping-ancestor inspection. Width comparison alone misses vertical clipping after wrapping and clipping by an ancestor. `page-measure.mjs:243-260` currently inspects nav links only, so this needs explicit brand visibility evidence rather than extending the existing row measurement.
- **D4 — “Focus return on every close path” overstates my position.** Return focus after explicit close-button or Escape dismissal. Do not refocus the old toggle after following a navigation link, or steal focus when Tab intentionally moves out of a non-modal disclosure. My Q1 pick names button/Escape return, not unconditional return.

## Open questions raised

- **Q1 — Non-modal overlay:** retain it only with visible keyboard focus. Closing when focus leaves the disclosure, without redirecting that focus, is a viable JS-on behavior. Keep the summary reachable for native JS-off closure. Do not accept covered focus or add a focus trap.
- **Q2 — Brand line cap:** no hard two-line cap. Permit wrapping that preserves the name and toggle, then check header height and pinned offsets with actual long names.
- **Q3 — Home-only capture and pinned-bar:** home is sufficient only where chrome is shared. Measure the visible pinned-bar topbar as well as the appropriate header, and add focused coverage for any page-dependent chrome. A hidden nav's zero rows cannot prove fit.
- **Q4 — Longest menu label at 320:** include real maximum-length labels and long names in the focused 320 test across menu/header modes, with wrapping, close and final-link reachability checked. Keep 360/390 in the review lane.

## Where slots differ

No separately listed items in the merged file.

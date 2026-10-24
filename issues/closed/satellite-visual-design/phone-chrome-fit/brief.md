# Brief: phone-chrome-fit

## What

The satellite phone menu closes from its own toggle and the phone header never clips the business name. The rendered review measures both and cannot pass a site where either breaks.

1. Renderer (`dev-render-satellite`): `siteMenu()` keeps native `<details>`. Its summary becomes one 44px toggle with icon and label, painted above the open panel in drawer, overlay and sheet, showing a close affordance while open. The sanctioned script closes the menu when focus leaves it, without moving focus. Escape closes and refocuses the toggle. The brand wraps with no ellipsis and no line cap. Pinned offsets are re-measured. The logo aligns to the first brand line. A new frozen renderer version holds the change.
2. Capture (`page-measure.mjs`, `satellite-site-capture.ts`): `captureMenuOpen` also taps the toggle to close and records closed state and focus, and runs one JS-off open and close. A phone `header` state capture at 360 and 390 on home records clipped brand text (visible text and clipping ancestors), overflow and toggle position, on the visible chrome (the topbar on pinned-bar).
3. Review (`rendered-satellite-review.md`, `verify-rendered-review.ts`): the rubric fails a clipped phone brand, a phone header overflow, an off-screen toggle and a failed menu close. Verify halts when a measured failure of these has no P1 fail on the same (url_path, width, state), naming the tuple, and halts naming recapture when the new fields are missing.
4. The rendered-review case from `review-case-recorder` is updated to the new capture contract and re-recorded under this leaf's grant.

Blocked by `review-case-recorder`: this leaf consumes its case-directory seeding and expected-result replay to re-record the rendered-review case after the rubric changes.

## Why

Tamdoma/tamdoma-framework#344: on phones the open overlay menu can paint over its own summary, leaving no reachable close on touch. The brand ellipsis clips long business names at 360. The review measures `header_fit` only at 1024 and 1440, so both defects reached a passing gate.

## Done-criteria

1. In every header variant and menu kind at 360 and 390 with JS on, tapping the open menu's toggle closes it with focus on the toggle, Escape closes it and refocuses the toggle, and focus leaving the open menu closes it without moving focus. With JS off the same toggle opens and closes the menu.
2. The toggle is at least 44 by 44 CSS px, shows an icon and a label, and stays visible above the open panel in drawer, overlay and sheet.
3. At 320, 360 and 390, with the longest business name and menu labels in the renderer fixtures, no header variant or behaviour (including brand-center and pinned-bar) clips the business name, overflows the page or puts the toggle off screen. The name wraps without an ellipsis, and pinned offsets match the measured header height. The 1024 and 1440 header rule is unchanged.
4. A rendered review capture set holds the phone `header` state at 360 and 390 on home and the extended menu-open result, and their measured JSON reports clipped brand text, overflow, toggle position, closed state and focus.
5. Verify halts naming the (url_path, width, state) when a measured phone header or menu-close failure has no P1 fail on that tuple, halts naming recapture when those measured fields are missing, refuses a schema-valid review that passes over failing measured evidence, and accepts a review that fails it.
6. The rubric's phone header and menu-close rules and the verify cross-check agree on a shared set of passing and failing measured cases.
7. The change ships as a new frozen renderer version. Sites recorded on 1.9.1 or earlier render byte-identical.
8. The rendered-review case, updated to the new capture contract, is re-recorded through `run-unit-outcome-proof.ts` under this leaf's grant and its replay passes.

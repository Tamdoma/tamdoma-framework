# Brief: ga4-direct-click-binding

## What

The GA4-direct custom event handler in `dev-build-astro/subroutines/analytics/ga4-direct.md` fires each click event in the analytics config's `tracking.custom_events` on that event's own selector, using `closest(selector)` so a click on any child of the target counts once per activation, with the event's own name and params read from attributes on the matched element, instead of the hardcoded `[data-track-cta]` and `cta_click`. A click event selector that `validateClickSelector` (from click-selector-expansion) refuses is refused by `verify-gtm-import.js` on the GA4-direct branch, which already reads `analytics-config.yaml`.

## Why

#149: click goals must count every click on their target once, including child icons and spans. On GA4-direct sites the handler ignores the goal's selector and event, so any goal not using `[data-track-cta]` never fires.

## Done-criteria

1. On a page with two configured click events, one a non-default selector and event name, and a recording `gtag`, the handler from ga4-direct.md records one call with the right event name and the param values read from the matched element for: a click on a child icon, a click on the target itself, keyboard activation of a link or button target, a click on a label whose control sits inside the same target, and a label outside the target forwarding to a control inside it. A repeated click records two calls. A neighbouring element records none. A click inside two overlapping targets records one call per goal. A configured event with `on` other than `click` records none from a click. Proven end to end in headless Chromium with trace. (A,B,C)
2. `verify-gtm-import.js` on the GA4-direct branch refuses an `analytics-config.yaml` whose click event selector `validateClickSelector` refuses, with an error naming the event and selector; proven by its own test. (A,C)

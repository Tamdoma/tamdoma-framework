# Design: ga4-direct-click-binding

## Binding decisions, verbatim

From issues/chart/analytics-setup/forks/click-targets.md, Taken (operator 2026-10-06):

- Coverage (1a): cta_click and selector-based custom click goals use one All Elements trigger matching the root or any descendant. The whole selector list expands (`A, B` to `A, A *, B, B *`), commas inside functions and quoted values respected, invalid branches rejected. tel, mailto, outbound and download keep Just Links (goal-event-mapping.md:20,21,24,25). One firing path per goal. No markup constraints for tracking. A submit-button click is not a lead.
- Proof (3a) GA4-direct part: "generated handler checked against the goal binding (ga4-direct.md:215 hardcoded [data-track-cta] fixed), gtag/collect emission captured." The click-set cases (keyboard activation, repeat click counts twice, label-forwarded clicks counted once, nearest neighbour asserts zero) apply to this handler.
- Foreclosed: target-kind field (1b); selector inference (1c); markup changes to suit tracking.

From issues/chart/cta-click-tracking/forks/click-fix-shape.md, Taken Q2 (A's pick under autopilot, 2026-10-25): the handler gets the click events from `tracking.custom_events` through `define:vars`, and for each event runs `target.closest(event.selector)` and emits that event's name and its params once per activation. A selector the shared function refuses stops before the script is written, so `closest` never throws in the page.

Amended at leaf review (A,B): the shared function refuses unparsable selectors, empty branches and dangling combinators only, so this leaf claims refusal of those cases and not full browser validity. Overlap between two goals fires each goal once; cross-goal overlap stays for intent review. Proof: Playwright on a local fixture running the snippet from ga4-direct.md with a recording `gtag`. Rejected: doc-only edit proven at a later live build.

From issues/chart/cta-click-tracking/forks/click-acceptance-gate.md, Taken (operator 2026-10-25 "1a"): live-container acceptance is held in issues/chart/click-acceptance-live/ and is not in this leaf; real gtag/collect emission against GA4 is not proven here.

Excluded here: GTM import serialization (owner click-selector-expansion); the GTM-path dataLayer `cta_click` push in gtm.md (no trigger listens; off route).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md applies as follows: the browser test is the cheapest proof of click resolution, since `closest` and keyboard/label activation are browser behavior; it reads the handler from ga4-direct.md rather than keeping a hand-copied copy; `gtag` is recorded at the page boundary and no request reaches Google; Playwright headless Chromium, trace on, no video, using the installed `@playwright/test` and the shared browser-owner launcher as existing tests do, in a new folder following the `dev-build-astro/test/<name>/run.js` pattern (B,C); red-first on criterion 1's non-default selector case stays here, not as a criterion (C).

## Leaf architecture

- Owned surfaces: `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` section "Add Custom Event Handlers"; `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` GA4-direct branch (the `config.container.type === 'ga4-direct'` path) and its test; a new test folder under `.claude/skills/dev-build-astro/test/`. (C)
- Config interface (`kit/config-schema.yaml` Tracking configuration): each `tracking.custom_events` entry is `{name, selector, on, params}`. The handler fires only entries with `on: click`. Each `params` key `<param>_attr` names a gtag param `<param>` whose value is that attribute on the matched element; an absent attribute omits the param. For `cta_click` the handler keeps today's `cta_location` (default `unknown`) and `cta_text` (trimmed text) so existing reports do not change. Entries reach the inline script through `define:vars` beside `debug`. (A,B,C)
- Label rule: when the click target sits in a `label` whose `control` is inside the same matched target, the handler skips that click, so the forwarded click on the control counts once. (C)
- Dependency: `validateClickSelector` from `.claude/skills/arch-create-analytics-config/scripts/click-selector.js`, delivered by click-selector-expansion (blocked-by); `verify-gtm-import.js` imports it from the same folder.
- Consumer: `dev-build-astro/subroutines/phases/component-build.md` names `cta_click` with `[data-track-cta]` as the markup convention; it stays valid since `[data-track-cta]` stays the default selector.

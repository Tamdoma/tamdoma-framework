# Map, slot A: analytics-tags

Framework main a1021dd60b, read 2026-11-21. Written before reading map-B.md or map-D.md.

## System as found

- Contract: `arch-create-analytics-config` writes `analytics-config.yaml` with `goals:` (each `goal_type`, `name`, `ga4_event`, `is_conversion`; template `kit/templates/analytics-config.yaml.j2`) and `tracking.custom_events` (`{name, selector, on, params}` DOM listeners; `kit/config-schema.yaml`). `libraries/goal-event-mapping.md` maps the 13 ecommerce goal_types to GTM "Custom Event" triggers fired by a `dataLayer push`. `client-side-tracking.md` is model-written from `goals` (`subroutines/output/write-deliverables.md` Step 5 "goals (for dataLayer events)"). So the machine-readable contract already exists: `goals` entries whose trigger source is a dataLayer push.
- Build: `dev-build-astro/subroutines/analytics/gtm.md` hardcodes a `cta_click` delegated listener and page_view; `ga4-direct.md` serializes `tracking.custom_events` only. Nothing in dev-build-astro reads `goals`. `libraries/islands-patterns.md` shows an `AddToCart` Svelte island and a cart store with no analytics push. No storefront or Shopify code beyond Shopify CDN images (`kit/README.md`).
- Gates: `verify-analytics-id.js` (static: public ID in dist), `verify-consent-lifecycle.js` (static: consent defaults before loader, `LOADER_SOURCE_MARKERS`, `DYNAMIC_LOADER_PATTERN`), `verify-script-execution.js` (browser on root index.html: grant consent, then poll `google_tag_manager[id]` and the `gtm.js?id=` request within `POLL_DEADLINE_MS` 10000 after navigate; comment already says "both first-paint and deferred loaders pass"). None reads `goals`. Result: GTM gets triggers waiting for pushes the site never makes, and every gate passes.
- Dead knob: `container.load.strategy` (`async|defer|sync`) and `load.inject` are in the config schema and template, `subroutines/decisions/container-type.md` says "async (always)", and no dev-build-astro file reads them.
- Recordings: `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1` is a real arch-create-analytics-config plan run whose output config is asserted. Any change to that skill's templates, schema or subroutines is a model-facing input change for that family (N1 re-record). No recording reads `dev-build-astro/subroutines/analytics/*.md` (grep of fixtures for `analytics/gtm.md`, `analytics/apply-config`: no hit).

## Forks

F1 · #745: where does the build learn which events to push?
- Pick: dev-build-astro reads `goals` from analytics-config.yaml (already emitted) and treats every goal whose mapping trigger is a dataLayer push as a site-owned push event. Reason: removes the second source (prose) without a producer change, so no csp-spine re-record. Cost: events Korvat's prose listed that are not `goals` entries (search, filter_apply, sort_apply, pagination_click, review_submit are not goal_types) stay unbuilt unless they are `custom` goals.
- Rejected: build reads client-side-tracking.md prose (a model reading prose to decide wiring has no checker); new `tracking.push_events` field (adds a producer change, a re-record and a second list beside `goals`).
- Open: does Korvat's config hold the 12 events as goals or only in prose? N8 pending; answerable only from the consumer.

F2 · #745: which push events does the Astro site own?
- Pick: a fixed table, one right answer per goal_type, owned by goal-event-mapping (or dev-build-astro's analytics subroutine citing it): site-owned when the step happens on the site (view_item, view_item_list, select_item, add_to_cart, remove_from_cart, view_cart, begin_checkout, add_to_wishlist, view_promotion, signup, custom with dataLayer source); not site-owned when the step runs on an external checkout or server (add_shipping_info, add_payment_info, purchase, refund when checkout is external). Not-site-owned goals are named as open items in the build report, not silently skipped. Cost: needs a rule for "checkout is external"; `ecommerce_platform` is an input today.
- Pitfall: #112 (closed not planned) shows begin_checkout undercount on Astro + Shopify; the leaf must not promise checkout-domain events.

F3 · #745: who writes the push code?
- Pick: one kit helper the build copies (`trackEvent(name, params)` in the Analytics component scope, pushing `dataLayer` for gtm and `gtag('event')` for ga4-direct) and declarative data attributes for the events the delegated-listener shape fits (select_item click, view_item on product page load via a JSON data attribute). add_to_cart and remove_from_cart call the helper from the cart island after the cart API confirms. Reason: one definition for both container types; the model wires call sites, the helper owns the payload shape (`ecommerce.items`, value, currency). Cost: an island-side call the gate can only see as a literal.
- Rejected: per-site hand-written pushes from prose (Korvat's D90 workaround; repeats per site).

F4 · #745: what catches "specified but unbuilt"?
- Pick: extend the existing static `analytics-id-presence` gate (`verify-analytics-id.js`, already reads the config and dist) so each site-owned push goal's event name appears as a push literal in dist JS/HTML. One right answer: the event name literal from config. No new gate (4a: nothing catches it today, and an existing gate carries it). Cost: a literal proves a call site exists, not that it fires at the right moment.
- Rejected: runtime firing check in script-execution (needs product pages and cart API in a browser; heavy); prose-only open items (no data reaches GA4).

F5 · #786: loader policy.
- Pick: one framework default in gtm.md and ga4-direct.md: the inline consent defaults and dataLayer init stay first in head; the loader runs on the first of window load + a fixed delay, or first scroll/pointer/key; pages that are conversion endpoints (thank-you paths from `goals[].thank_you_path`) load immediately. Replace the dead `container.load` knob with nothing or with the one value the build reads. Reason: measured A/B (~1.2 s lab LCP, 7 s spikes) on two consumers, a repeated hand fix; web.dev tag best practices (2026-11-21) say head placement is often unnecessary and tag managers should not hold up critical UX. Cost: visitors who leave before the delay and never interact are not counted (bounce undercount); stated in the leaf.
- Rejected: per-site choice (who picks, on what evidence; the model would need a number); keep async (#786 stays a hand fix); Partytown/worker (Chrome team warns it silently breaks third-party scripts).
- Number: the delay needs a named source. The only recorded figure is the reporter's 1.5 s after window load (#786). It is a behavior constant, not a stand-in for a model choice, so it may be a literal with that source.
- Pitfalls: script-execution polls 10 s after navigate (load), so a load+1.5 s timer passes and the gate stays a real check; a loader fired only on interaction would fail it. consent-lifecycle's static loader detection (`DYNAMIC_LOADER_PATTERN` over the inline script AST) must still find the loader inside the deferred function; its fixture `loader-mention-pass` shows mention handling. Early pushes (cta_click, add_to_cart) queue in dataLayer and replay when GTM loads. GTM "Page View"/"Window Loaded" triggers fire relative to container load, so tags that waited for Window Loaded still fire.

## Split and dependencies

- #745 and #786 share files (gtm.md, ga4-direct.md) but no consumed output: two parallel leaves (or three: #745 build + gate may be one outcome, the push literal gate proving the build).
- #745 likely two leaves: build wiring (F1-F3) and gate (F4) only if the gate can be proven alone; the gate consumes the build's push literals, so it is the build leaf's proof, one leaf.

## Proof

- #786: no paid or live PSI run. Done-criterion as structural work removed: the built page's head issues no gtm.js/gtag/js request before window load on a non-conversion page and issues it before the 10 s script-execution deadline; on a thank-you path it issues it on first paint. Proven by the existing script-execution gate's browser run on a fixture dist plus a deliberate break, and consent-lifecycle fixtures.
- #745: fixture dist with a config holding view_item and add_to_cart goals: pass with both literals, fail with one missing (deliberate break), external-checkout goal reported as open item.
- N1: no re-record if nothing under arch-create-analytics-config changes. If F2's table lives in goal-event-mapping.md (an arch-create-analytics-config library the stage-1 run reads), it is a model-facing change; keep the table in dev-build-astro to avoid it.

## Questions the chart should ask

- Q1 Does Korvat's config carry search/filter/sort/pagination/review as goals? (N8)
- Q2 Is "checkout is external" derivable from a recorded input (ecommerce_platform, a headless flag) with one right answer?
- Q3 Thank-you detection when no form_submission goal declares a path.

# Final shape proposal: analytics-tags (A's picks, 2026-11-21)

Full text: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-tags/forks/event-contract.md and forks/loader-policy.md, sections Taken. Mechanisms marked NEW were not in map-merged.md.

## event-contract (#745)

1. Config is the only event list; `client-side-tracking.md.j2` free event slots go; the guide shows config rows only.
2. NEW: an ACC script lists open items = every `customEvent` trigger in `gtm-desired-state.json`, plus one fixed "storefront funnel" item when the handoff's `inputs.ecommerce_platform` is present (read from the handoff before `load-handoff.md` defaults it). The ecommerce blueprint's analytics-config phase passes `ecommerce_platform: custom`.
3. NEW: open items go to `notes.md` "Follow-up Required" and the Step 10 return summary; the plan writer may add further evidenced items with a reason.
4. Delete `container.load` (schema, template, container-type decision), the implementation guide's GTM head snippet copy and its "GTM container loading in head" checklist line; reword the ecommerce blueprint's "E-commerce-specific tracking" list to the open-item rule.
5. `tracking.custom_events` GTM binding gap: Off route, latent.
6. csp-spine stage-1: no re-record (replay asserts dispatch, pin, `security` only).

## loader-policy (#786)

1. GTM only. dataLayer setup and consent defaults stay inline first. One idempotent start function; it runs at the first of window load + 1.5 s or first pointer/key/scroll/touch. Constant 1.5 s sourced to #786.
2. NEW: generated thank-you pages call the start at once from the lead seed (`kit/status-lead.js` `initStatusLead`, emitted by `generate-status-pages.mjs`); immediate removes only the timer, never a consent block.
3. Noscript iframe kept; offer-page install unchanged; `verify-script-execution.js` untouched; ga4-direct unchanged.
4. NEW: proof extracts the snippet from `gtm.md` (precedent `test/ga4-click-binding/run.js` `extractHandlerSource`) and observes `gtm.js` requests in a browser: zero before load on an ordinary page, one after the timer with no input, one on a first pointer before the timer and no second, one at once on a generated thank-you page (after consent on deny-first). Dist gate self-tests stay green. No LCP number.
5. Held draft extraction-lane internal-gate-function-rerecord gains blocked-by on this leaf.

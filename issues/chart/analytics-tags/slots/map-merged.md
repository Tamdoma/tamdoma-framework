# Map merged: analytics-tags (#745, #786)

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-21, main a1021dd60b). Tags name the slots that wrote the line.

## System

- The build reads only `analytics_config_path`; no dev-build-astro file reads `client-side-tracking.md`, `implementation-guide.md` or `gtm-desired-state.json` (A,B,D).
- `goals[]` drives GTM triggers through `_shared/subroutines/mapping/goal-to-gtm.md`; every goal_type whose mapping trigger source is "dataLayer push" (13 ecommerce types, `signup`, `custom`) gets a Custom Event trigger the site must feed (A,D).
- No framework builder pushes any dataLayer-push goal. `gtm.md` hardcodes `cta_click` (which the container hears through a Click trigger, not a Custom Event, `issues/chart/cta-click-tracking/CHART.md`); `ga4-direct.md` binds `tracking.custom_events` with `on: click` only; `tracking.custom_events` is `[]` on the ecommerce blueprint path (A,B,D).
- Korvat's 12-event table is model prose in the free `{datalayer_events_section}`/`{ecommerce_events_section}` slots of `client-side-tracking.md.j2`; Step 0b's keyword table yields no ecommerce goal; search/filter_apply/sort_apply/pagination_click/review_submit are not goal_types (D F1; B agrees the table is site output). Korvat itself unread (N8).
- Same class on lead sites today: Step 0b derives `signup` from `/newsletter|subscribe|sign.?up/i`, goal-to-gtm emits `CE - sign_up`, nothing pushes `sign_up`, every gate passes (D F4). Red-first case without Korvat.
- Blueprint prose `ecommerce-website.md` (analytics-config phase) promises add-to-cart, checkout funnel, product view, category and search tracking; `goal-event-mapping.md` platform hints say `custom` = "Full developer implementation" and describe a Shopify theme, not headless Astro (D F2).
- No storefront runtime in the framework; operator decision 2026-10-04: headless Shopify event ownership is held for a future Shopify extension chart (`issues/chart/checkout-event-owner/CHART.md`, tier operator) (B,D).
- Gates: analytics-id (static IDs; GTM ID found only via the noscript `ns.html?id=` iframe), consent-lifecycle (static defaults before loader; finds `.src='...gtm.js?id='` inside functions), script-execution (one entry page, polls global and loader request for 10 s after load; self-test has a deferred-loader pass case) (A,B,D).
- Dead fields: `container.load.strategy|inject` rendered "async/head (always)", read by nothing outside ACC (A,D).
- `gtm.md` injects the loader at parse time in head; a third snippet copy with "GTM Installation → Head Section (Required)" sits in `implementation-guide.md.j2` (B,D).
- `test/lead-trigger/` Playwright harness already stubs `gtm.js`, builds a `defer_gtm` variant and counts `gtm.js` requests (`e2e/shared-gtm-deferred.spec.ts`) (B,D).
- Generated thank-you pages come from `scripts/generate-status-pages.mjs` per distinct `thank_you_path`; `kit/status-lead.js` queues the lead push before GTM and sets a sessionStorage dedupe flag first (D F11, F13; B F5).

## #745 options

- E1 config is the one event source; prose renders only config rows; every dataLayer-push goal with no framework builder is a named open item (event, where the action happens, owner, what closes it) in existing outputs (`notes.md` Follow-up Required, the tracking guide section, the phase return) (B,D; A moved here from a dist gate). Cost: ecommerce sites still get no shopping data, now visibly.
- E2 static dist gate: each push goal's event name literal appears in dist (A, withdrawn). Against: dead code and failed-add branches hold the literal, helpers hide it, native GTM triggers need no push (B,D). 4a: the producer fix removes the class.
- E3 build storefront events (kit helper, data attributes, cart island call) (A, withdrawn). Against: operator 2026-10-04 holds headless Shopify work for the extension chart; the events with shopping value need product data or cart runtime (B,D). 7a.
- E4 widen `custom_events` builders (GTM iterates custom_events; `on: change`) (B for clicks). D: optional, latent (`[]` on the blueprint path). A: record only.
- Rule source: D proposes a builder column in `goal-event-mapping.md`; A notes no framework builder exists for any dataLayer-push goal today, so the existing "Trigger Source: dataLayer push" column already gives the open set with one right answer, no new column. B warns against a Markdown parser.

## #786 options

- L1 one framework default for `gtm`: inline dataLayer and consent defaults stay first; the loader starts at the first of window load + 1.5 s or first pointer/key/scroll/touch; one idempotent start; generated conversion pages start at once (A,D). Cost: early leavers uncounted, first-tap native click conversions (tel:) can be lost because the Click listener is not attached yet (D R7, model-knowledge, unmeasured), late Conversion Linker on fast ad bounces (D R9), lower GA4 engagement time on rebuild day (D R10).
- L2 per-site election, immediate stays default, plan author records the choice (B). Cost: a config field, a chooser at a no-checkpoint phase (D K5), and most sites keep the measured LCP cost.
- L3 keep head async; delay tags inside the container (Fedorovicius) — the reporter already had tags on Window Loaded and LCP stayed worse (D F16).
- Partytown, server-side GTM, tag gateway rejected (A,B,D).
- ga4-direct: unchanged (B,D); A had proposed both, withdrawn: no measurement, and moving the `gtag/js?id=` literal into code breaks the analytics-id gate (D F14).
- Timer value: 1.5 s after load is the only value with an LCP result (#786) (A,B,D). Interaction-only fails `mode: none` script-execution and loses readers (D F11, E7).
- Immediate pages: the generator stamps the page role (D, B: same resolved route the generator uses); A's `goals[].thank_you_path` lookup withdrawn as a second copy. Project-authored thank-you pages get the late loader; the queued lead still sends unless the visitor leaves first (D R17).
- `container.load` fields: delete (D) vs leave (A: deleting changes ACC output; csp-spine stage-1 asserts only `security`).
- Noscript iframe stays (analytics-id gate) (D R12). Offer pages keep their own install (D R13).

## Recording families (N1)

- `internal-gate-function/recordings/pre-page` embeds the `gtm.md` body; its held re-record draft (extraction-lane slots/leaf-drafts/extraction-recordings/internal-gate-function-rerecord) gains blocked-by on the #786 leaf (B,D).
- `csp-spine/recordings/stage-1` embeds ACC templates; its replay asserts the dispatch, the child pin and the output's `security` section only (`csp-spine.test.ts` "stage 1"), so ACC prose edits that leave CSP output unchanged owe no re-record under the N1 correction of 2026-11-20 (A read the test; D flagged the check).
- execute-branch session.jsonl fixtures are replayed by no test (D).

## Split

- #745 and #786 share files (`gtm.md` only if E4, `implementation-guide.md.j2`) and no consumed output: two standalone issues, one leaf each, no blocked-by between them (A,B,D).
- Overlap: `issues/open/consent-reject-pin/reject-literal-removal` (#756) edits `verify-script-execution.js`; the #786 leaf must not touch that script (B,D). `status-page-schema-graph` (#752) and `status-page-obligations` (#762) touch the status generator and finalize text: file overlap only (D R16).

## Open questions

- Where the operator sees open items before go-live (D Q1).
- Ad sites (`ad_signals: true`) keep the head loader? (D Q2)
- Is first-tap loss acceptable (D Q3, B Q2)?
- Other blueprints' analytics prose (D Q4).
- Is `kit/thank-you.astro` dead (D Q5)?

## Differences

- #786 default vs election: A,D default; B election.
- #745 builder widening: B wires configured clicks; A,D record only.
- `container.load` deletion: D delete; A leave.
- Builder column: D new column; A existing trigger-source column.

# Map D: analytics-tags (#745, #786)

Slot D, 2026-11-21, framework main at a1021dd60b. Paths are relative to the repo root. `ACC` = `.claude/skills/arch-create-analytics-config`, `DBA` = `.claude/skills/dev-build-astro`. No file was edited outside this map. No paid or writing outside call was made. Web sources were read on 2026-11-21 through a fetch tool that summarizes pages, so exact quote wording needs a recheck before anyone publishes it.

Evidence tiers: operator, practitioner, better-than-training (a dated outside source read today), model-knowledge (my own, unverified).

## 1. The system

Analytics is three stocks with one reader between them.

- S1. "Events the site must push" exists in four copies, and only one has a reader.
  - S1a. `goals[]` in `analytics-config.yaml`. Derived from `/.spec/shared/business/goals/conversion.md` by a seven-row keyword table (`ACC/subroutines/prep/analyze-requirements.md`, Step 0b). The table has lead-generation patterns only. No row yields an ecommerce goal type.
  - S1b. `customEvent` triggers in `gtm-desired-state.json`. Derived from S1a by `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` (Step 2b). These are the dataLayer event names the GTM container listens for.
  - S1c. `tracking.custom_events` in `analytics-config.yaml`. Filled from `analytics_requirements.events OR []` (`analyze-requirements.md`, Step 4). The ecommerce blueprint's `analytics-config` phase passes only `privacy_context_path` (`.claude/workspaces/website/blueprints/ecommerce-website.md:151-157`), so the script-defined value is `[]`.
  - S1d. `{datalayer_events_section}` and `{ecommerce_events_section}` in `ACC/kit/templates/client-side-tracking.md.j2`. Free slots. The only fill rule is "goals (for dataLayer events)" and "Platform-specific code examples from libraries/goal-event-mapping.md" (`ACC/subroutines/output/write-deliverables.md`, Step 5). The model writes them.
- S2. The build reads one thing: `analytics_config_path`. `client_side_tracking_path`, `implementation_guide_path` and `gtm_desired_state_path` are named nowhere outside ACC (grep of `.claude/skills`, blueprints and extensions). No DBA `*.md` file contains "client-side-tracking" or "implementation-guide".
- S3. The post-build gates check that the loader runs under consent. `DBA/scripts/verify-analytics-id.js` (`extractLoaderIds`) reads loader IDs from HTML. `verify-consent-lifecycle.js` (`hasAnalyticsOperations`, `verifyDefaultBlocks`) reads consent calls. `verify-script-execution.js` (`pollContainerGlobal`, `pollLoaderRequest`) proves the container global and the loader request on one entry page. None reads `goals`, `custom_events` or an event name.

So S1d grows with no outflow, and there is no balancing loop between any copy of S1 and the built site. #745 is that gap seen on one ecommerce site.

For #786 the stock is "JavaScript the GTM container pulls in". It grows after handover with no site deploy. `DBA/subroutines/analytics/gtm.md` lists that as the reason to use GTM ("Add/change tags without code deploys", Notes). The blocking `lighthouse-floor` gate (`DBA/verification-gates.json`, score at least 85, `verify-lighthouse-floor.js`) runs in `development-build-verify` (blueprint `:218-226`), before `analytics-apply-execute` (`:254-268`) and before the client adds a pixel. The gate measures a container state that is not the production state. The only site-side control that does not depend on container contents is when the loader starts.

## 2. Findings

### #745

- F1. The 12-event table on Korvat has no machine source on main. S1a cannot produce `view_item` or `add_to_cart` (keyword table). S1c is `[]` on the blueprint path. `search`, `filter_apply`, `sort_apply`, `pagination_click` and `review_submit` are not in the 23-value `goal_type` enum (`ACC/kit/goals-schema.yaml`). The table is model prose in S1d. Tier: inspected files. Not verified: Korvat's own `analytics-config.yaml` and `inputs-derived.json` (N8 pending).
- F2. Three framework texts invite that prose.
  - `ecommerce-website.md:1121-1130` lists "E-commerce-specific tracking" (add-to-cart, checkout funnel, product view, category browsing, search) as the phase's job, and `:1113` names "Commerce funnel stages" as an input no script reads.
  - `ACC/libraries/goal-event-mapping.md`, section "E-commerce Platform Implementation Hints": the default platform `custom` reads "Manual dataLayer.push, Full developer implementation". `ecommerce_platform` defaults to `custom` because the blueprint does not pass it (`ACC/subroutines/prep/load-handoff.md`). The `shopify` row describes `analytics.subscribe()` in `theme.liquid`, which is a Shopify theme and not a headless Astro storefront.
  - `ACC/kit/templates/implementation-guide.md.j2`, section "Build Skill Instructions": "Read this guide" and "Read `client-side-tracking.md` for dataLayer requirements". The build does neither (S2).
- F3. The builders disagree on the machine contract they do read.
  - `DBA/subroutines/analytics/ga4-direct.md`, "### 2. Add Custom Event Handlers": serializes `tracking.custom_events` and binds one delegated listener. It handles `on: click` only.
  - `DBA/subroutines/analytics/gtm.md`, "### 1. Create Analytics Component": a hardcoded `[data-track-cta]` listener that pushes `cta_click`. It never iterates `tracking.custom_events`.
  - `ACC/kit/config-schema.yaml` `tracking.custom_events.on` allows `click, submit, change, focus, blur, scroll, custom`. Six of seven values have no builder.
- F4. The same class exists on lead-generation sites, so it reproduces without Korvat. `goal-event-mapping.md` maps `signup` to a Custom Event trigger with source "dataLayer push". Step 0b derives `signup` from a CTA matching `/newsletter|subscribe|sign.?up/i`. `goal-to-gtm.md` then emits a `CE - sign_up` trigger and tag. No DBA file pushes `sign_up` (grep: `dataLayer` appears in the analytics subroutines, `kit/status-lead.js`, `kit/thank-you.astro` and tests only). The container waits for a push the site never makes, and every gate passes.
- F5. The reverse gap also exists. `gtm.md` pushes `cta_click` to the dataLayer, and the generated container listens through a Click trigger, not a Custom Event trigger. `issues/chart/cta-click-tracking/CHART.md:27` records it as "cleanup outside #149". Built but unspecified.
- F6. The framework has no storefront runtime. `add_to_cart` and `view_item` appear in zero DBA files. `shopify-cart-add` is an action literal a consumer runtime binds (`DBA/scripts/check-extracted-entries.js`, header comment). `DBA/libraries/islands-patterns.md:175` has a `stores/cart.ts` example only. `.claude/extensions/` has no Shopify or cart file.
- F7. Operator decision already on record: headless Shopify work belongs to a future Shopify extension chart (operator 2026-10-03 and 2026-10-04, `issues/chart/checkout-event-owner/CHART.md:17,25`, `issues/chart/headless-shopify-search/CHART.md`, `issues/chart/shopify-launch-steps/CHART.md`). Tier: operator.
- F8. A precedent for "planned event seen on the built route" exists, on another lane. `ACC/scripts/verify-offer-tracking.ts` visits offer routes and requires each planned GA4 `en` in a captured collect request. It needs a live published container, reads planned events from `gtm-desired-state.json`, and waits 600 ms per visit (`VISIT_WAIT_MS`).

### #786

- F9. `gtm.md` injects the loader from an inline head script at parse time. `ga4-direct.md` uses `<script async src=".../gtag/js?id=...">` placed before the consent block. `ACC/kit/templates/implementation-guide.md.j2`, "GTM Installation → Head Section", carries a third copy of the snippet with a literal `GTM-REAL1234`, and its checklist says "GTM container loading in head".
- F10. `container.load.strategy` and `container.load.inject` are dead fields. `ACC/kit/config-schema.yaml` defines them, `analytics-config.yaml.j2` renders them, `ACC/subroutines/decisions/container-type.md` writes "async (always)" and "head (always)". No file outside ACC reads them. Their enum (`async, defer, sync`) names script attributes, not a start time.
- F11. Deferred loaders are already a supported shape in the gates and the lead path.
  - `verify-script-execution.js` navigates, waits for load, then polls for 10 s (`POLL_DEADLINE_MS`) with no user input on `mode: none`. Its self-test has `banner-deferred-pass` (#485). A loader that starts on a timer under about 8 s after load passes. A loader that starts only on interaction fails `mode: none` sites.
  - `DBA/kit/status-lead.js` header: "never sniff the DOM for gtm.js (consent-deferred injection still receives the lead because dataLayer.push queues before the container loads)". Thank-you pages are written by `scripts/generate-status-pages.mjs` with `transport` stamped from `analytics.public.json` (`DBA/subroutines/finalize/page-assembly-finalize.md:223-227`).
  - `DBA/test/lead-trigger/` already has a Playwright harness with a stubbed `gtm.js` route (`e2e/helpers.ts` `routeGtmStub`), a `defer_gtm` build of the fixture project (`run.js:234-244`) and `e2e/shared-gtm-deferred.spec.ts` that asserts the number of `gtm.js` requests.
- F12. `DBA/kit/thank-you.astro` still sniffs `script[src*="googletagmanager.com/gtm.js"]` to pick the transport. With a late loader it would take the `gtag('event', ...)` branch on a GTM site. `page-assembly-finalize.md:347` says status pages are generated "not kit copies", so this file looks unused. Not verified that nothing copies it.
- F13. The lead seed sets its `sessionStorage` dedupe flag before GTM exists (`kit/status-lead.js`). If the visitor leaves the thank-you page before a late loader runs, a reload strips the params and the lead is never sent. A late loader turns a delayed conversion into a lost one on that page.
- F14. `verify-analytics-id.js` `extractLoaderIds` finds a GTM ID only through the `ns.html?id=` noscript iframe, because the head snippet builds the URL by concatenation. It finds a GA4 ID only through the literal `gtag/js?id=G-...` in the `src`. Moving the GA4-direct loader into script code removes the only ID literal, and the gate fails with `ANALYTICS_ID_MISSING_OUTPUT`.
- F15. This question was parked once. `issues/chart/website-speed/CHART.md:27` Off route: "GTM and gtag loading before first paint (#377 'Open' bullet): ... changing how analytics loads is not in these reports' fixes."
- F16. The reporter's measurement is lab only: PSI mobile, one site, two pages, four runs each, 2.8 to 1.7 s, plus one earlier site with no numbers. The reporter states the tags already fired on Window Loaded, so the in-container remedy was already in place. Tier: practitioner (the operator's own account applied the fix on two consumer sites, which is practice, not a recorded decision).

### Outside sources (better-than-training, read 2026-11-21)

- E1. Google, GTM install help (`support.google.com/tagmanager/answer/14847097`, undated): paste the snippet "as high in the `<head>` tag as possible". No reason given.
- E2. Google, Consent Mode guide (`developers.google.com/tag-platform/security/guides/consent`, undated): "The order of the code here is vital." The default must run before the loader. Nothing on a delayed tag. Consent debugging page: "Don't set default consent states asynchronously."
- E3. Google, dataLayer guide (undated): "When a container is loaded, Tag Manager will begin to process all queued data layer push messages."
- E4. `gtm.js` source read today: it calls its load and ready handlers at once when `readyState` is already `complete`. Reading of minified code, not tested in Preview. Simo Ahava, trigger guide (2014, updated 2019-03-27): Page View fires on the `gtm.js` event "as soon as the GTM container has loaded".
- E5. web.dev, "Best practices for tags and tag managers" (Hempenius and Pollard, 2021-07-29): "Experiment with when you load the tag manager, as this can have an equal or greater impact." Also "LCP is vulnerable to bandwidth contention during the critical page load time."
- E6. Julius Fedorovicius, Analytics Mania (updated 2026-09-28 per the fetch): "Instead of delaying the container itself, load GTM asynchronously in the <head>", and delay heavy tags with a custom event 1.5 s after Window Loaded.
- E7. Arjen Karel, marketingtracer.com (updated 2026-10-30): one lab run sent the first `page_view` at 2.8 s from the head, 3.5 s when started after load, 7.7 s on first scroll. Engagement time in a 15 s visit was 12.2 s, 11.5 s and 7.3 s. "A visitor who only reads never shows up" for interaction-only loading.
- E8. Simo Ahava (2014-04-14): over 28 days a DOM Ready trigger caught 99.6% of page views and a Window Loaded trigger 98.2%. Old, and measured inside a head-loaded container, so it is a floor for the loss at "start at load".
- E9. Google, Conversion Linker help (undated): it reads ad click information from the landing page URL. It can only do that once GTM has run on that page.
- E10. Google, GA4 help (undated): an engaged session lasts longer than 10 s, has a key event, or has two page views.
- E11. Alternatives. Google tag gateway: first-party serving, neither Google nor Cloudflare says it cuts browser JavaScript. Server-side GTM: needs a hosted server and still a web container. Partytown (v1.0.5, 2026-11-07): GA4's `user_engagement` "is not sent when GA4 runs in Partytown", and one issue reports sessions falling from 150k to 60k a day.
- E12. Not found: any measured share of sessions lost at a given container delay, any Google statement on a delayed tag and Consent Mode, any source on loading at once on conversion pages only, any field (CrUX) number for GTM's own LCP cost.
- E13. Sources disagree. Google's install page and Fedorovicius say keep the container in the head. web.dev allows moving it. The reporter's own state (tags already on Window Loaded, LCP still worse) is the case Fedorovicius's remedy does not cover.

## 3. Forks

### K1. Where the event contract lives (#745)

Pick: O1. The config is the one place. `client-side-tracking.md` is rendered from the config and adds no event.

- O1 (pick). The event rows in `client-side-tracking.md` come only from `goals[]` and `tracking.custom_events`. The two free event slots in the template go. The blueprint lines `:1113` and `:1121-1130` and the `custom` and `shopify` hint rows stop promising funnel events. Reason: the build reads the config only (S2), so any event that lives only in prose is unbuilt by construction. This removes the class, not the Korvat case. Cost: edits to one template, `write-deliverables.md` Step 5, `goal-event-mapping.md`, the blueprint prose, and `implementation-guide.md.j2` "Build Skill Instructions". These are model-facing inputs of ACC (see K7).
- O2 (rejected). Prose is the spec and the build reads it. Reason: a model reading a model's table has no single right answer to check, and the firing rules in it (for example "only after the Cart API confirms") need runtime code the framework does not have (F6).
- O3 (rejected). Keep both and add a gate that diffs them. Reason: a second copy plus a checker, where deleting the copy does the same job. Signpost 4a.

Pitfalls.
- R1. The table shrinks on ecommerce sites and the client still gets no shopping data. That is the true state today. What removes the surprise is K3's open-item rule, not more prose.
- R2. `ecommerce_platform` (`ACC/SKILL.md` inputs) then steers nothing a script reads. Leave it or delete it. Deleting an input is a contract change other blueprints may pass. I did not check the other blueprints. Ask before removing.

### K2. Which storefront events the builder can express (#745)

The `{name, selector, on, params}` shape is a delegated DOM listener with flat params read from attributes on the matched element.

| Event | Fits the shape | Why |
|---|---|---|
| page_view | n/a | GTM Page View trigger, no site push on an MPA |
| phone_call, email_click | n/a on GTM | Container Click trigger listens (`goal-event-mapping.md`). On ga4-direct they fit as `on: click` |
| pagination_click | yes | click on a link, flat params |
| filter_apply, sort_apply | only with `on: change` built | flat params, but `change` has no builder (F3) |
| select_item | no | GA4 needs an `items` array, params are a flat string map |
| search | no | the term is an input value or a URL parameter, not an attribute |
| view_item, view_item_list | no | fire on page load from page data, and `on` has no load value |
| add_to_cart | no | must follow a Storefront Cart API success inside island code. A click listener counts failed adds |
| review_submit | unknown | depends on whether reviews go through the forms pipeline |

Pick: do not widen the shape in this chart. The events that carry shopping data (`view_item`, `add_to_cart`, `select_item`, `view_item_list`) all need product data or cart runtime, and F7 puts that in the Shopify extension chart. Building the three that fit would give the client pagination and filter clicks and still no shopping data. Cost of the pick: none. Rejected: a static `view_item` from build-time product data. Reason: it gives half a funnel, the price can be stale against Shopify, and purchase and checkout events belong to Shopify's own tag, which is the single-owner question #112 closed on.

### K3. Gate or producer, and what "explicit open item" means (#745)

Pick: O1, fix the producer. No new gate.

- O1 (pick). An event is in the spec only if a named builder emits it. Everything else the site would need is an open item. Mechanically:
  - `goal-event-mapping.md` gains one column on its existing table: who makes the site-side push for a dataLayer-sourced goal type (a DBA kit or subroutine name, or none). This is the one rule definition shared by the writer and any check.
  - An open item is a goal whose trigger source is "dataLayer push" and whose builder is none. For the `ecommerce-website` blueprint the storefront funnel is one fixed open item with the reason "no storefront builder in the framework, owner: Shopify extension chart or an operator-approved apply-change job".
  - Open items are written where existing text already asks for them: `notes.md` "## Follow-up Required" (`write-deliverables.md` Step 9) and a section of `client-side-tracking.md`. No new file.
  - One right answer a script can hold: every `customEvent` trigger in `gtm-desired-state.json` is either in the builder column or in the open-item list. That is set membership at analytics-config time, inside ACC, and it catches F4 (`sign_up`) today. It is a done-criterion test on fixtures. It does not need to be a blocking gate in the blueprint.
- O2 (rejected as the default). A dist gate: "each specified event has a push in the built output". Reasons. For builder-emitted events the text is deterministic and the miss is F3, which is a producer fix. For island events the name can sit in dead code, a helper call hides the push shape, and the firing rule cannot be seen statically. A runtime version would have to drive a cart against the Storefront API, which is an outside call the fixtures cannot make. `verify-script-execution.js` runs one entry page only.
- O3 (rejected). Extend `verify-offer-tracking.ts` to websites. Reason: it needs a published container and live collect requests.

Pitfalls.
- R3. An open item nobody reads is the same silence one file later. `notes.md` has no mechanical reader. See Q1.
- R4. If the builder column and the builders drift, the spec lies again. What removes it: the membership test reads the column and the DBA kit files, never a hand-copied list (standing design, no hand-copied lists).
- R5. F3 on GTM sites. Two ways to make config and build agree: `gtm.md` iterates `custom_events` the way `ga4-direct.md` does, or the contract says site-side `custom_events` are a ga4-direct concept and `gtm.md` drops its unlistened `cta_click` push (F5). The second removes code and one stale trigger note. It depends on K5, because a late loader changes which side should catch clicks. Decide K5 first.

### K4. Should the kit change when GTM starts (#786)

Pick: O2 for the `gtm` container type. Start the loader after the window load event on a timer, start it early on first interaction, and start it at once on pages the build marks as conversion pages. Consent default stays inline in the head before any loader path.

- O1 (rejected). Keep the head snippet. It follows E1 and E6 and keeps all data. Reason against: the cost is paid by every site (reporter, F16), it grows with container contents the build never sees (section 1), and the operator has hand-applied the opposite twice.
- O2 (pick). Reason: it is the only control that holds whatever the client later adds to the container. E5 allows it. E3 and E4 say queued pushes and the built-in triggers still work. F11 shows the gates and the lead path already accept a late loader. Cost: the data losses in R6 to R11, edits to `gtm.md` and its header comment, the third snippet copy in `implementation-guide.md.j2` (F9), and a new case in the lead-trigger harness.
- O3 (rejected). Delay tags inside the container only (E6). Reason: the reporter already had that (F16), and the framework controls only the tags it generates, not a client's pixel.
- O4 (rejected). Partytown, server-side GTM, tag gateway. Reason: E11. Data loss, a hosted server, or no change to browser JavaScript.
- O5 (rejected for now). Apply the same change to `ga4-direct`. Reason: no measurement exists for it, it is the one-script option, and F14 means the ID gate breaks unless an ID-bearing literal stays in the HTML. If A wants one policy for both providers, F14 becomes a done-criterion.

Open sub-fork: the timer value. The reporter measured "1.5 s after load". E7 measured "at load, when idle" at 0.7 s of extra delay and 0.7 s less engagement time, against 4.9 s and 4.9 s for scroll-only. Nobody measured LCP for "at load with no extra wait". My pick is the reporter's 1.5 s, because it is the only value with an LCP result, and a single named constant in `gtm.md`. Do not ship interaction-only (F11, E7).

Pitfalls. Each names what removes it.
- R6. Visitors who leave before load plus 1.5 s without touching the page are not counted. Stated by the reporter. Bounded by the timer. Removed only by O1. Accept and write it in the Analytics.astro header comment and the implementation guide.
- R7. The first interaction is the conversion. A tap on a `tel:` link or a CTA inside the gap starts the loader, but the container's Click trigger is not attached yet, so `phone_call` (a default conversion, `ACC/kit/contracts.md` "Conversion Marking") is lost. Model-knowledge, not measured, the reporter did not test it. Removed only if the site queues its own click pushes and the container listens with Custom Event triggers. That changes `goal-to-gtm.md` and every gtm-import fixture. Too large for this chart. Record it as a known loss or as a follow-up question (Q3).
- R8. Thank-you pages (F13). Removed by loading at once there.
- R9. Ad landing pages. E9: the click ID is stored only once GTM runs on the landing page. A fast bounce from an ad is lost to Ads. Call-tracking number swap also runs late, so a fast caller sees the static number (model-knowledge). An existing record could decide this with no new knob: `privacy.consent.ad_signals: true` (from the privacy-context record's `advertising`) means the site buys ads. The reporter's site had a Facebook pixel and CallRail and the operator still deferred, so I do not pick "load at once when ad_signals is true". Flag it as Q2.
- R10. GA4 engagement time drops and more sessions fall under the 10 s engaged threshold (E7, E10). Reports shift on the day a site is rebuilt. Removed by nothing. Write it in the finding line.
- R11. Scroll-depth and timer triggers start counting late (`scroll_depth`, `video_play` goal types exist in the mapping). Model-knowledge.
- R12. Gates. A timer under 8 s keeps `script-execution` green on `mode: none`. `verify-consent-lifecycle.js` still sees the `.src = '...gtm.js?id='` assignment inside a function. `verify-analytics-id.js` still needs the noscript iframe (F14), so the noscript block must stay.
- R13. Offer pages. `gtm.md` ends itself when `offer_slug` is bound, so offer pages keep their own install. `verify-offer-tracking.ts` waits 600 ms per visit. If the late loader ever reaches the offer path that checker goes red. Keep the offer path out of this leaf and say so.
- R14. `issues/open/consent-reject-pin/reject-literal-removal` (#756) edits `verify-script-execution.js`. A #786 leaf should not need to touch that script. If it does, it is blocked by that leaf.

### K5. Per-site value or one default (#786)

Pick: one framework default, no config value.

- Reason: the operator applied the same policy on two unlike sites, a per-site value needs a person to choose at a phase with no checkpoint (`analytics-config`, blueprint `:1108` "Checkpoint: No"), and a default nobody changes is a constant. The dead `container.load` fields (F10) are the wrong shape for it.
- Rejected: reuse `container.load.strategy`. Its enum means script attributes. Rejected: derive from `ad_signals` (R9).
- Pitfall R15. `container.load` stays in the schema saying "async, head" while the build does something else. Either the leaf deletes the two fields (a producer field change, signpost 6a applies: no consumer reads them, so nothing fails) or the chart leaves them and accepts one more false field. I would delete them in the #786 leaf, because that leaf makes them false.

### K6. Which pages load at once, and how the build knows (#786)

Pick: the page says so. The generated status page passes a prop to the layout, stamped by `scripts/generate-status-pages.mjs` the same way it stamps `transport`.

- Reason: thank-you paths are per form (`thank_you_path` in `.claude/skills/_shared/schemas/forms-config.md`, one generated page per distinct path, `page-assembly-finalize.md:199-209`). The reporter's path test (`/thank-you/`) misses a custom path.
- Rejected: a path list in `Analytics.astro`. Rejected: read `goals[].thank_you_path` from the config at runtime. Both are a second copy of what the generator already knows.
- Pitfall R16. Two open leaves touch the same generator and finalize text: `issues/open/planned-status-routes/status-page-schema-graph` (#752, `generate-status-pages.mjs`) and `issues/open/finalize-status-obligations/status-page-obligations` (#762, `page-assembly-finalize.md`). File overlap, not consumed output. Order the #786 leaf after them or expect a rebase.
- Pitfall R17. A project-authored thank-you page is left byte-identical by the generator (`page-assembly-finalize.md:219-221`). It will not pass the prop, so it gets the late loader and R8. The leaf needs one right answer for that case. Mine: the lead seed already queues the push, so the page still works, and the finding line names it.
- No other conversion page exists in the framework. Checkout is on Shopify (F7). Offer pages are out (R13).

### K7. Leaves, dependencies, overlap

#745 and #786 share no consumed output. They share two files: `gtm.md` (different script blocks of one fenced template) and `implementation-guide.md.j2` (different sections). One seed stays whole in this chart, split by outcome.

- L1 (#745). Spec truth in ACC: K1 O1 plus K3 O1. Independently checkable on fixtures inside ACC. Blocked by nothing.
- L2 (#745, optional). Builder agreement on `custom_events` (R5). Needs K4 decided first. If A takes "site-side custom events are ga4-direct only", L2 is a deletion in `gtm.md` and can ride in L3's file edit. Otherwise drop L2 from this chart and keep F3 and F5 as findings.
- L3 (#786). Late loader in `gtm.md`, conversion-page prop, header comment, removal of the snippet copy in `implementation-guide.md.j2`, deletion of `container.load` if A agrees (R15).
- L3 edits `implementation-guide.md.j2` and so does L1. That is the only ordering edge between the seeds, and it is a file edge. No blocked-by.
- Recording families.
  - `gtm.md` body is embedded in `.claude/hooks/tests/fixtures/internal-gate-function/recordings/pre-page/child-transcript.jsonl`. Under the N1 corrections that family's re-record leaf sits in extraction-lane and gains blocked-by on any later leaf that changes its inputs. L3 (and L2) are such leaves. The replay does not compare gate text live (`internal-gate-function.test.ts:25-31`), so nothing goes red on its own.
  - ACC's delivered prose is in `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/` (skill base ACC, mentions `client-side-tracking.md`) and in `.claude/workflow/scripts/fixtures/execute-branch/{apply,declined}/session.jsonl` (no test replays them, only `run-execute-branch-live.ts`). L1 changes that prose. By this session's own rule (N1 correction 2: no re-record where the replay asserts unchanged output), csp-spine asserts CSP contributions, which L1 does not touch. I did not read the csp-spine test to confirm what it asserts. The leaf must state that check.
  - `gate-route-binding`, `context-delivery`, `context-acceptance` and `fork-terminal-stop` name the analytics subroutines without embedding bodies.
- Other open work: none edits `gtm.md`, `ga4-direct.md`, `apply-config.md`, `consent-lifecycle.md`, `verify-consent-lifecycle.js`, `verify-analytics-id.js` or anything under ACC. Seed `issues/seeds/795-analytics-apply-arm-was-agent-run-curl.md` is about the apply arm and was not read.

### K8. Proof

- L1. Fixture tests in `ACC/test/` (`run-fixtures.ts` pattern): a goals set with `signup` and no builder yields one open item (F4 as the red-first case), and the membership rule over `gtm-desired-state.json` holds. A model-rendered deliverable is not asserted on wording. `analytics-config-contracts.test.ts` (`assertImplementationGuideOfferGate`) pins only the "Loading gtm-container-import.json" section of the guide template, so the other section edits do not break it.
- L3. The lead-trigger harness (`bun run test:lead-trigger`, Playwright, stubbed `gtm.js`, no outside call). New criteria with one right answer each:
  - on a content page, zero `gtm.js` requests before the load event,
  - with no input, one request within the timer plus a margin,
  - on a first pointer or key event before the timer, one request and no second,
  - on the generated thank-you page, the request is made from the head,
  - the consent default call precedes every loader path (static, `verify-consent-lifecycle.js` fixtures),
  - `script-execution`, `analytics-id` and `consent-lifecycle` self-tests stay green (`test:script-execution-gate`, `test:analytics-id-gate`, `test:sb-consent-lifecycle`). These run under `framework:verify`, not `hooks:verify`.
- An LCP number is not a done-criterion. The reporter's PSI table is evidence tied to its own inputs (signpost 5a). The leaf proves the structural fact that the loader request no longer exists before load. That meets the cost criterion as "structural work removed". A before and after Lighthouse pair on the fixture would measure a stub, not a real container, and would prove nothing more.
- `bun run hooks:verify` covers `analytics-config-contracts.test.ts` and the replays through `hooks:selftest`. It does not run the dist gate self-tests.

## 4. Questions the brief did not ask

- Q1. Where does the operator see an open item before go-live? `notes.md` has no reader. Candidates that exist today: the analytics-config execution log return, the `analytics-apply-preflight` election step, the handover skill. I did not trace which one the operator actually reads. Without an answer, K3 moves the silence instead of removing it.
- Q2. Should a site with `ad_signals: true` keep the head loader (R9)? Operator practice says no. Google's Conversion Linker text says there is a cost. One line from the operator settles it.
- Q3. Is the first-tap loss (R7) acceptable for phone conversions on local-business sites? If not, the fix is a different chart: site-side click pushes with Custom Event triggers.
- Q4. Does the #745 leaf correct the blueprint prose for `national-brand-website` and `local-business-website` too? I read only `ecommerce-website.md`.
- Q5. F12: is `DBA/kit/thank-you.astro` dead? If a route still copies it, L3 breaks lead params on that page.
- Q6. Rebuilt sites change their GA4 numbers on the day of the rebuild (R10). Signpost 6a says no migration of deployed sites. Does the finding line for the kit change need to name that, as it names a re-copy?

## 5. Not inspected

- Korvat's repo, its `client-side-tracking.md`, its container (N8 pending). F1 is reasoned from main.
- The two consumer sites behind #786 and their `BaseLayout.astro` patch.
- `ACC/subroutines/apply/*`, `planning/plan-summary.md` body, `kit/contracts.md` beyond the e-commerce and artifact sections, `libraries/consent-patterns.md`, `libraries/spa-tracking.md`.
- `verify-script-execution.js` lines outside the provider table, the polls, the grant block and the self-test list.
- The csp-spine and context-delivery tests' assertions.
- No browser run and no Lighthouse run was made.

## 6. Picks in one screen

1. #745 is a producer fault: the spec lists events from model prose with no machine source and no reader (S1d, F1, F2). Fix: render the event table from the config only, and name everything else as an open item with an owner (K1 O1, K3 O1). No new gate. No storefront builder in this chart (K2, F7).
2. The same fault exists today on lead sites (`signup` → `sign_up`, F4). Use it as the red-first reproduction, since Korvat is not on this machine.
3. #786: change the GTM loader to start after load on a 1.5 s timer or first interaction, at once on generated thank-you pages, one framework default, no config value (K4 O2, K5, K6). `ga4-direct` unchanged.
4. The fix has costs the reporter did not list: first-tap conversions (R7), ad click capture (R9), shifted GA4 engagement numbers (R10). None blocks the pick. Q2 and Q3 need one operator line each.
5. Proof is the existing lead-trigger Playwright harness with its `gtm.js` stub. LCP is not a done-criterion (K8).
6. Three leaves at most: L1 spec truth (ACC), L3 late loader (DBA), L2 optional. No consumed-output edge between the seeds. L3 adds a blocked-by to the held internal-gate-function re-record leaf in extraction-lane (K7).

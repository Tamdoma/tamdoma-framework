# Event contract (#745)

## Question

Round (autopilot, answered by A). This round settles what the analytics plan may promise about tracked events and how a missing builder becomes visible, because the build reads only `analytics-config.yaml` and nothing checks that the events GTM waits for are ever sent.

### 1 · Where does the list of events a site must send live, and how does an unbuilt event show up?

Today the plan writer (the model running arch-create-analytics-config) writes event tables into `client-side-tracking.md` freely, GTM gets "Custom Event" triggers that wait for site pushes, and the site build (dev-build-astro) reads none of it. Example: a newsletter goal makes GTM wait for `sign_up`, nothing sends it, every check passes. On Korvat the same happened with 12 shopping events.

Research: better-than-training · `arch-create-analytics-config/subroutines/output/write-deliverables.md` Step 5, `kit/templates/client-side-tracking.md.j2`, `_shared/subroutines/mapping/goal-to-gtm.md` Step 2a, `dev-build-astro/subroutines/analytics/gtm.md`, read 2026-11-21 · the build has no reader for the prose and no builder for any dataLayer-push goal · made the "fix the plan, not the build" option the recommendation. operator · `issues/chart/checkout-event-owner/CHART.md` (2026-10-04) · headless Shopify event work waits for a Shopify extension chart · removed "build the shopping events here" as an option.

- **1a (recommended)** The config is the only event list. The tracking guide shows only config rows. A script lists as open items every GTM Custom Event trigger in `gtm-desired-state.json` (no framework builder sends any of them) plus one fixed "storefront funnel" item when the handoff supplies `ecommerce_platform`, which the ecommerce blueprint now passes. Open items go into `notes.md` "Follow-up Required" and the phase's return summary. Wins because it removes the free prose that caused the gap and names the gap on every site. Cost: ecommerce sites still get no shopping data, now stated.
- **1b** Add a check after the build that each event name appears in the built site. Cost: dead code or a failed cart branch can hold the name, so a pass proves little, and it adds a gate.
- **1c** Build the shopping events in this chart (helper, data attributes, cart island call). Cost: against the operator's 2026-10-04 hold, and the shopping events need cart runtime the framework does not have.

Pitfalls avoided: an open item nobody reads is removed by putting it in the phase return the operator sees as well as `notes.md`; a second copy of the builder rule is removed because the open set is read from the JSON triggers the phase already writes, not from a Markdown table; `custom` goals count only when their resolved trigger source is `dataLayer` (they already appear as customEvent triggers only then).

### 2 · Should the plan stop stating things the build does not do?

`container.load` (`strategy: async`, `inject: head`) is written into every config and read by nothing. The implementation guide carries its own copy of the GTM head snippet and a "GTM container loading in head" checklist line the build never reads. The ecommerce blueprint's analytics-config phase text promises add-to-cart, checkout, search and revenue tracking.

Research: better-than-training · `kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, `subroutines/decisions/container-type.md`, `kit/templates/implementation-guide.md.j2` "GTM Installation", `.claude/workspaces/website/blueprints/ecommerce-website.md` Phase analytics-config, read 2026-11-21 · no reader outside ACC; the blueprint text has no script behind it · made removal the recommendation.

- **2a (recommended)** Delete `container.load`, the guide's snippet copy and its head checklist line, and reword the blueprint's tracking list to the open-item rule. Wins: the plan stops promising what nobody builds, and the later GTM loader change (#786) needs no edit here. Cost: one config field gone; nothing reads it.
- **2b** Leave them. Cost: three more false statements, one of which (#786) becomes wrong once the loader changes.

Pitfalls avoided: a hidden reader of `container.load` is ruled out by the grep (A, D); the guide's offer-import section pinned by `analytics-config-contracts.test.ts` (`assertImplementationGuideOfferGate`) is left untouched.

Reply `1a 2a`, or a numbered free-text answer.

Challenge check
B holds that open items must also come from project requirements (a model reading the brief), not only config, and that `tracking.custom_events` rows a GTM site never binds are also open items. D and A hold the mechanical set plus the fixed storefront item, with the plan writer free to add evidenced items. B holds that the csp-spine stage-1 recording owes a paid re-record after any ACC template edit.

### Carries

- Signposts (A, 2026-11-20): 4a fix the producer, no new gate unless nothing else catches it; 5a recordings and fixtures; 6a consumers untouched; 7a smallest useful outcome inside existing machinery.
- Operator 2026-10-04: headless Shopify event ownership held for the future Shopify extension chart (`issues/chart/checkout-event-owner/CHART.md`).
- Related: forks/loader-policy.md (#786).

## Findings

- Merge: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-D.md.
- On the ecommerce blueprint path `goals[]` holds no ecommerce goal (Step 0b keyword table), so the open set from triggers alone is empty on Korvat-like runs (D P1, B F1). The fixed storefront item closes that.
- `custom` is a push goal only when `custom.trigger_source` is `dataLayer` (D P3, B F1).
- GTM sites never bind `tracking.custom_events` beyond `[data-track-cta]` (B in-memory probe 2026-11-21: pagination_click emitted zero on GTM, one on ga4-direct). Latent: blueprints pass no events overlay, so `custom_events` is `[]` (D S1c).
- A site push for a click goal has no listening Custom Event trigger on GTM, because click goals use Click triggers (D, `goal-event-mapping.md` Lead Generation table; `issues/chart/cta-click-tracking/CHART.md`).
- csp-spine stage-1 replay asserts the dispatch, the child pin and the output `security` section only (`.claude/hooks/tests/csp-spine.test.ts` "stage 1", read by A 2026-11-21).

## Taken

A's picks under full autopilot, 2026-11-21, not operator words.

- 1a. Reason: signpost 4a and 7a; deleting the free event prose removes the class, and the open-item script gives one right answer from JSON the phase already writes (A, D; D moved off a new column). The fixed storefront item fires on one right answer: the handoff's `inputs.ecommerce_platform` is present, read from the handoff before `load-handoff.md`'s default applies; the ecommerce blueprint's analytics-config phase passes `ecommerce_platform: custom` (the framework's own value: no platform integration exists). The plan writer may add further evidenced open items to Follow-up Required with a reason; the script's set is the floor. Rejected 1b (a literal proves only a call site; 4a). Rejected 1c (operator hold 2026-10-04; 7a). Standing dissent: B wants requirement-derived items and `custom_events` dispositions in the mechanical set; recorded, the `custom_events` gap goes to Off route as latent.
- 2a. Reason: removing over adding; the fields and snippet have no reader (A, D). Moving the guide snippet here leaves #786 inside dev-build-astro only (D P4).
- Recording: csp-spine stage-1 owes no re-record from this leaf: its replay asserts the dispatch, pin and `security` output, which this leaf does not change, the same rule as the signposts N1 correction of 2026-11-20 (extraction-lane). Standing dissent: B (F5) holds that a changed delivered template owes a re-record regardless.

Binding avoidance mechanisms: open set read from `gtm-desired-state.json` `customEvent` triggers, never from Markdown; storefront item keyed on a supplied handoff input; open items written to `notes.md` Follow-up Required and the phase return; `assertImplementationGuideOfferGate`'s section untouched.

Correction 2026-11-21, A (final-shape check, slots/final-shape-B.md, slots/final-shape-D.md):

- Open set = the event names in `customEvent` triggers (the `{{_event}}` equality literal) minus the events a framework builder already pushes (B F1: `cta_click` from `gtm.md`). That exemption is one exported constant in the script, and an agreement test reads the `gtm.md` fenced Analytics component and checks each listed event is pushed there (D X3; standing design: one rule definition, no hand-copied list). A future builder adds its event to the constant.
- A `ga4-direct` config with a `signup` goal must also yield one open item (D X2). The plan picks the machine-readable source (`gtm-desired-state.json`, or `goals[]` joined with `kit/goals-schema.yaml` `trigger_source`) that makes both the gtm and ga4-direct fixtures pass; no Markdown is parsed.
- The script, not the model, writes the open-item lines: into `notes.md` "Follow-up Required", the events section of `client-side-tracking.md`, and the execution log's Handoff Notes (B F2: the log is the phase's actual return). Plan route only, never on offer-import routes that rewrite `gtm-desired-state.json` (D X3). The lines are labelled with the run date as a snapshot (D X4).
- Recorded cost, not removed: no operator stop in this phase chain shows the open items (phase `checkpoint: false`); they reach the client-facing tracking guide and the log. Adding a stop is new machinery outside 7a. Standing concern: D X1.
- These corrections change the contract, so the leaf review exchange checks them in the drafted brief and design.

Correction 2026-11-21, A (leaf review, slots/leaf-review-B.md, slots/leaf-review-D.md); replaces the open-set and writer lines of the earlier correction:

- Open set, per container type, read from `analytics-config.yaml` and `gtm-desired-state.json` only (D Y1, B F1). `gtm`: the incoming event names of `customEvent` triggers minus a `gtm` builder constant whose agreement test reads `dev-build-astro/subroutines/analytics/gtm.md`. `ga4-direct`: every `goals[].ga4_event` minus a `ga4-direct` builder constant whose agreement test reads `dev-build-astro/subroutines/analytics/ga4-direct.md`, minus the names of configured `on: click` `tracking.custom_events` rows (the direct binding). No `goals-schema.yaml` join, no Markdown parse. On `ga4-direct` click goals with no binding become open items too: they have no sender there.
- The storefront item names no platform owner: owner "none established", closed by an operator-approved storefront event build; `ecommerce_platform` is printed as given (B F3).
- One script writes the whole events section of `client-side-tracking.md` (config rows and open items) and the dated open-item block in `notes.md` Follow-up Required, replacing only its own block on a rerun (D Y4, B F2). It runs as the last action of `SKILL.md` "Final: Write Log and Return", after the log is written, and inserts the same dated block into the log's Handoff Notes. The model never copies the lines (D Y3).
- The remaining free slots of `client-side-tracking.md.j2` (`{platform_implementation_section}`, `{platform_code_examples}`, `{developer_notes}`), the Step 5 line citing platform code examples, and the "Shopify Example", "WooCommerce Example" and "Custom Implementation Example" sections of `libraries/goal-event-mapping.md` go too (D Y2).
- Criteria state product observations; deliberate breaks and the csp-spine replay are proof instructions (B F4).

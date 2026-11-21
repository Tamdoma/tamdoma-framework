# Design: open-event-items

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.
7. New capability seeds (#782 live-site DataForSEO audit, #745 ecommerce dataLayer events). 7a the smallest useful outcome inside existing machinery, no paid DataForSEO call at charting. 7b a full new blueprint. Steers live-site-audit and analytics-tags.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
- 7a. Reason: smallest useful outcome; no paid call at charting (C, D). Standing dissent: B prefers 7b for #782.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Event contract (forks/event-contract.md)

#### Taken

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

Excluded here: forks/loader-policy.md (GTM loader timing belongs to `gtm-late-start/deferred-gtm-start`; this leaf removes only the implementation guide's snippet copy and head checklist line, which loader-policy assigns here).

/home/ivan/.akrogon/releases/63efc2d70ff02bd2d3229005cb103aee5741a459/skills/chart-issues/assets/standing-design.md

Interpretation: criteria 1 to 4 are new behavior proven by the leaf's own tests over synthetic final artifacts, with literal expected lines and a deliberate break each. Criterion 1 is also the red-first reproduction of #745's class on main (a `signup` goal). The open set is a one-right-answer membership rule per container type, so a script decides and writes it; the model never copies the lines. The plan writer's extra Follow-up items are its own choice, recorded with a reason in `notes.md`, and take no test. Each builder constant and its documented component share one rule: the agreement test reads `gtm.md` or `ga4-direct.md`, never a hand-copied list. That the model runs the script in the Final step is an instruction line read by the reviewing seat; the script's output is proven by the own tests. No fresh model call: csp-spine stage-1's replay asserts the dispatch, pin and `security` output this leaf does not change (fork Taken, Recording line). No live run, no outside call.

## Held disagreements

- not a decision, the decision stands. Against event-contract 1a: B (slots/map-rebuttal-B.md F1, F2) holds that open items should also come from project requirements read by the plan writer and that `tracking.custom_events` rows a GTM site never binds are open items. Fact: on the blueprint paths `custom_events` is `[]` (no events overlay is passed). Consequence if built as written: a supplied `custom_events` click row on a GTM site stays silent. State: unanswered (autopilot).
- not a decision, the decision stands. Against the Recording line: B (slots/map-rebuttal-B.md F5) holds that csp-spine stage-1 owes a paid re-record after any ACC template edit. Consequence: the recording's delivered templates differ from main's after this leaf. State: unanswered (autopilot); needs row N1 is not drawn.
- not a decision, the decision stands. D (slots/final-shape-D.md X1): no operator stop shows the open items before go-live. State: recorded cost.

## Leaf architecture

- Owned: a new script under `.claude/skills/arch-create-analytics-config/scripts/` (name for the plan) exporting the `gtm` and `ga4-direct` builder constants; `SKILL.md` "Final: Write Log and Return" (on the plan route only, run the script after the log is written); `subroutines/output/write-deliverables.md` Step 5 (events section left to the script; the "Platform-specific code examples" line removed) and Step 9 (Follow-up Required keeps the writer's items; the script's block is its own); `kit/templates/client-side-tracking.md.j2` (all free slots removed: events, `{platform_implementation_section}`, `{platform_code_examples}`, `{developer_notes}`; a script-owned events section); `kit/templates/implementation-guide.md.j2` (GTM Installation head snippet copy and the "GTM container loading in head" checklist line removed, offer-import section unchanged); `kit/config-schema.yaml`, `kit/templates/analytics-config.yaml.j2`, `subroutines/decisions/container-type.md` (`container.load` removed); `libraries/goal-event-mapping.md` ("Shopify Example", "WooCommerce Example" and "Custom Implementation Example" sections removed; platform hint rows promising "Full developer implementation" reworded to the open-item rule); `.claude/workspaces/website/blueprints/ecommerce-website.md` analytics-config phase inputs (`ecommerce_platform: custom`) and its "E-commerce-specific tracking" text; the leaf's tests and fixtures under `.claude/skills/arch-create-analytics-config/test/`.
- Inputs the script reads: `gtm`: `gtm-desired-state.json` `customEvent` triggers (the `{_event}` equality literal, the incoming name, which can differ from the GA4 name for `custom` goals); `ga4-direct`: `analytics-config.yaml` `goals[].ga4_event` and `tracking.custom_events` rows with `on: click`; both: `container.type` and the handoff file's `inputs` (presence of `ecommerce_platform`, read before `subroutines/prep/load-handoff.md` defaults it). No Markdown is parsed.
- Literal interfaces: the dated block has one start and end marker per output, so a rerun replaces only it; the events section is generated whole from `goals[]`, `tracking.custom_events` and the open set.
- Consumers of the changed state: the client and developer reading the deliverables; `.claude/hooks/tests/analytics-config-contracts.test.ts` (`assertImplementationGuideOfferGate`, pins the offer-import section only); csp-spine stage-1 replay (asserts `security`). Open for the plan: any other reader of `container.load` or the removed template slots (A and D grep found none outside ACC).
- Runs on the plan route only, never on apply or offer-import routes (`subroutines/apply/offer-import-preflight.md` rewrites `gtm-desired-state.json`). The block carries the run date (a snapshot; execute and targeted routes do not rewrite `notes.md`).
- Excluded: building any storefront event (operator 2026-10-04 hold for the Shopify extension chart); `tracking.custom_events` builder gaps on GTM (Off route); `goal-to-gtm.md`; dev-build-astro files (the agreement tests only read `gtm.md` and `ga4-direct.md`); other blueprints' analytics prose; consumer repos (signpost 6a); a dist gate (fork 1b rejected).

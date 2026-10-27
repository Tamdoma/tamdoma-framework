# Click fix shape

## Question

Q1: Where is the root-or-descendant selector expansion (and the Just Links flags) owned, so every manually imported container gets it?

Q2 moved to [click-acceptance-gate](click-acceptance-gate.md) after both rebuttals showed it needs an operator release.

Q2: How is the GA4-direct handler bound to each goal's selector and event, and how is that proven without a paid build run?

### Carries

- Binding: issues/chart/analytics-setup/forks/click-targets.md Taken (operator 2026-10-06): 1a root-or-descendant All Elements for cta_click and selector-based custom click goals, whole list expanded, commas inside functions and quoted values respected, invalid branches rejected, Just Links kept for tel/mailto/outbound/download, one firing path per goal, no markup constraints; 2a Just Links goals emit checkValidation false and waitForTags false; 3a census plus one click per test class with a real container loaded, after build and container apply; 19b API reconcile.
- Operator 2026-10-06 (analytics-setup Held scope): "no testing on GTM, we'll test it live later".
- Operator 2026-10-25 verbatim: "We're not doing GTM through the API, we're doing it by exporting the json and importing manually." and "I just need these issues to be fixed and closed. No client uses automatic GTM setup. We will eventually do this, but not now."
- Standing lens (operator 2026-10-06, composition-contract shape-acceptance Taken 3a): scripts check function only, the agent judges form.

## Findings

- Shared blind opening map: ../mockup-lane-false-stops/slots/map-A.md, map-B.md, map-C.md section G3. Merged notes: slots/g3-merged.md. Rebuttals: slots/g3-rebuttal-B.md, slots/g3-rebuttal-C.md.
- better-than-training, inspected 2026-10-25: `_shared/subroutines/mapping/goal-to-gtm.md` Step 2b and the duplicate template in `arch-create-analytics-config/libraries/goal-event-mapping.md` "Click - All Elements" emit `{selector}` verbatim against `{{Click Element}}`; both Just Links templates set waitForTags and checkValidation true, so Taken 2a is also unimplemented. `scripts/serialize-gtm-import.js` preserves filter content. `dev-build-astro/subroutines/analytics/ga4-direct.md` "Add Custom Event Handlers" hardcodes `closest('[data-track-cta]')` and `cta_click`.
- practitioner, Simo Ahava, "#GTMTips: Use Wildcard CSS Selectors With All Elements Triggers", https://simoahava.com/analytics/use-wildcard-css-selectors-with-all-elements-triggers (read 2026-10-25): All Elements captures the exact element under the cursor, so `div#logo, div#logo *` is the recommended form. Seer Interactive, https://www.seerinteractive.com/blog/how-to-use-css-selectors-with-gtm: the condition behaves as `Element.matches()` on Click Element and can be tested that way. Changed: the browser proof can use real `Element.matches` on the clicked element instead of a live container.
- Existing containers: trigger names are stable (`Click - {goal.name}`) and the manual Merge import overwrites conflicting same-named resources (offer-import.md Step 2), so re-exporting and re-importing replaces old triggers in place. No new mechanism needed (A, B D8 O1).
- Rebuttals: B (slots/g3-rebuttal-B.md) R1, C (slots/g3-rebuttal-C-2.md) F4: 3a is binding and only the operator can release it, so the proof question moved to its own fork. C's first turn was cut off by a machine restart and re-sent on a fresh path.
- C F2/F3, A checked 2026-10-25: `verify-gtm-import.js` offer drift compare (`normalizedDesiredForCompare` area) compares desired-state filters with the import, so serializer-only expansion would read as drift unless the verifier applies the same function. `serialize-gtm-import.js` has no trigger transform today; `buildGtmImport` and `buildOfferImport` are two trigger paths. C F1: click triggers do not reach the shared before-export comparison, so the merged drift pitfall was wrong.
- C F5, A checked: `postcss-selector-parser` ^7 is already a root dependency (package.json), so splitting branches, refusing invalid selectors and detecting an existing `X *` branch need no new dependency.
- B R2: the GA4-direct handler is a fenced script in ga4-direct.md and can be run in a local browser fixture from that source, so no paid build run is needed. C F6: how the events reach the inline script and what a bad selector does must be defined.
- B Q1: keyboard activation, repeat click and label-forwarded click are local-testable on the GA4-direct handler.

## Taken

A's picks under autopilot, 2026-10-25 (not operator words).

- Q1, expansion owner: one pure shared function, `click-selector.js` beside the analytics scripts, built on the installed `postcss-selector-parser`. It splits the selector list, keeps each branch, adds `<branch> *` unless that branch already has it, and refuses a selector that does not parse. `serialize-gtm-import.js` applies it to every `click` trigger's `cssSelector` condition on `{{Click Element}}` in both `buildGtmImport` and `buildOfferImport`, and sets Just Links `waitForTags` and `checkValidation` false. `verify-gtm-import.js` applies the same function to desired state before any filter compare. Desired state keeps the goal's intent selector; the import file holds the live selector, and any reader of the live selector reads the import or the GTM export. Both mapping templates (goal-to-gtm.md, goal-event-mapping.md) change the Just Links flags to false and state that the serializer expands All Elements selectors. Reason: one rule in one deterministic place covers every manual import, proven by bun tests with no model run. Rejected: mapping text writes the expanded selector (B D7 O1), because a model re-does comma-aware expansion each run; mapping writes and checker refuses (C O3), because it keeps two copies of the rule and makes an agent repair refusals. Standing dissent: B and C preferred the expanded selector in desired state; C F2 is answered by the verifier sharing the function.
- Q2, GA4-direct: the handler gets the click events from `tracking.custom_events` through `define:vars`, and for each event runs `target.closest(event.selector)` and emits that event's name and its params once per activation. A selector the shared function refuses stops the build step before the script is written, so `closest` never throws in the page. Overlap between two goals fires each goal once, and cross-goal overlap stays for intent review per Taken 3a. Proof: a Playwright check on a local fixture runs the snippet from ga4-direct.md with a recording `gtag`, covering a child-icon click, a root click, keyboard activation, a repeat click counting twice, a label-forwarded click counting once, a non-default selector and event, and a neighbour counting zero. Rejected: doc-only edit proven at a later live build. Reason: fixes the hardcoded `[data-track-cta]` binding and proves it locally.

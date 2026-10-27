# Design: click-selector-expansion

## Binding decisions, verbatim

From issues/chart/analytics-setup/forks/click-targets.md, Taken (operator 2026-10-06):

- Coverage (1a): cta_click and selector-based custom click goals use one All Elements trigger matching the root or any descendant. The whole selector list expands (`A, B` to `A, A *, B, B *`), commas inside functions and quoted values respected, invalid branches rejected. tel, mailto, outbound and download keep Just Links (goal-event-mapping.md:20,21,24,25). One firing path per goal. No markup constraints for tracking. A submit-button click is not a lead.
- Navigation (2a): Just Links goals emit checkValidation false and waitForTags false (goal-to-gtm.md:186-187).
- Foreclosed: target-kind field (1b); selector inference (1c); navigation wait (2b); markup changes to suit tracking.

Operator correction 2026-10-25 (issues/chart/cta-click-tracking/INTAKE.md): "We're not doing GTM through the API, we're doing it by exporting the json and importing manually." and "I just need these issues to be fixed and closed. No client uses automatic GTM setup. We will eventually do this, but not now." Consequence: the API apply path (`execute-api-sequence.md`) stays untouched; Taken 19b (API reconcile of managed triggers) does not apply.

From issues/chart/cta-click-tracking/forks/click-fix-shape.md, Taken Q1 (A's pick under autopilot, 2026-10-25): one pure shared function `click-selector.js` beside the analytics scripts, built on the installed `postcss-selector-parser`, splits the selector list, keeps each branch, adds `<branch> *` unless present, refuses a selector that does not parse. `serialize-gtm-import.js` applies it to every `click` trigger's `cssSelector` condition on `{{Click Element}}` in `buildGtmImport` and `buildOfferImport` and sets Just Links flags false. `verify-gtm-import.js` applies the same function to desired state before any filter compare. Desired state keeps the goal's intent selector; the import file holds the live selector. Both mapping templates change Just Links flags to false and state that the serializer expands All Elements selectors. Rejected: mapping text writes the expanded selector; mapping writes and checker refuses. Standing dissent: B and C preferred the expanded selector in desired state.

From issues/chart/cta-click-tracking/forks/click-acceptance-gate.md, Taken (operator 2026-10-25 "1a"): the live-container census and click set (click-targets Taken 3a) is not in this leaf; it is kept verbatim in the held chart issues/chart/click-acceptance-live/.

Excluded here: the GA4-direct handler binding (owner ga4-direct-click-binding).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md applies as follows: proofs are the skill's own bun tests at the script boundary (serializer and verifier run as their CLIs or exported functions over fixture desired states); no browser, model or outside call is needed; fixtures follow the existing `scripts/fixtures/gtm-import/` and `offer-import/` layout; the bug fix shows red-first on criterion 1 (kept here, not as a criterion (C)).

## Leaf architecture

- Owned surfaces: `.claude/skills/arch-create-analytics-config/scripts/click-selector.js` (new), `serialize-gtm-import.js`, `verify-gtm-import.js`, their fixtures and tests under that skill, `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` and `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md` (Just Links template flags and one sentence on serializer expansion).
- Interface: `validateClickSelector(selector: string): void` and `expandClickSelector(selector: string): string`, both exported from `click-selector.js`, throwing a named error carrying the selector for a selector that does not parse, has an empty branch or ends in a dangling combinator; expansion is idempotent per criterion 2. `postcss-selector-parser` alone accepts `a,`, `a,,b`, `a >` (B F1, local run 2026-10-25), so the function adds those refusals itself. Open for the plan: whether unknown pseudo-classes (`:made-up-pseudo`, accepted by both installed parsers) are refused; no criterion claims browser validity beyond the named cases. (A,B)
- Consumer of the export: ga4-direct-click-binding imports `validateClickSelector` from this path; that leaf's state.yaml `blocked-by` is the only handoff record, since `produces` is for saved keys. (C)
- Live selector reader rule (click-fix-shape Taken Q1): any reader of the live selector reads the import file or the GTM export; desired state holds the intent selector. Classing: `verify-gtm-import.js` filter compares read intent and live together, so they expand desired state first (owned here); `verify-offer-tracking.ts` reads desired-state event names only, an intent reader needing no change. (C)
- State changed: the import file's click trigger `arg1` now differs from desired state. Consumers: `verify-gtm-import.js` filter compares (offer drift compare and the standard compare) must expand desired-state click selectors before comparing; `serialize-gtm-import.js` `partitionOfferResources` shared-base compare does not see click triggers (C F1) but Open for the plan: confirm by test that an offer import against a before-export already holding expanded selectors raises no drift. `verify-offer-tracking.ts` reads desired state for event names only, not selectors, so it is unaffected; Open for the plan: confirm.
- Open for the plan: check the classing of `verify-analytics-apply.js` and `prepare-offer-import.js`; a live reader there uses the import file.
- Not touched: `execute-api-sequence.md` and the API apply path (operator lock).

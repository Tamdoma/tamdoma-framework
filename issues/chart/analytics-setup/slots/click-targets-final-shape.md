# click-targets final shape (after operator answer, Round 19)

HEAD 09f8b8047, 2026-10-06.

## Operator answer (verbatim)
"1a | 2a | 3a - but not on every single page, come up with optimal testing |"

## Shape
1. Coverage (1a): cta_click and selector-based custom click goals use one All Elements trigger matching the root or any descendant (whole selector list expanded `A, A *, B, B *`, invalid branches rejected). tel, mailto, outbound and download keep Just Links. One firing path per goal.
2. Navigation (2a): Just Links goals emit checkValidation false and waitForTags false.
3. Proof (3a, optimal coverage). Click behavior depends on the trigger rule and the markup of the clicked target, not on which page it sits on. So the test splits into a cheap census and a small click set.
   - Census, every built page, no clicking (one DOM pass in the same browser run): for each goal selector, list matched elements and their markup signature (rendering component plus inner structure: tag, child element tags). Fail on: a match nested inside another match of a different goal (one click would count for two goals), a match on a wrapper that contains another actionable element (link, button, input), a goal with zero matches on the whole site. Report per-page match counts for the agent review (surfaces Taken 2a), which judges whether a page that should offer an action shows none.
   - Click set, chosen from the census: one instance per distinct (goal, markup signature). For each: click root surface, each distinct child (text node container, svg/img, span), keyboard activation, and once more to confirm two clicks count twice. Plus each nearest non-matching neighbour control once to confirm zero. Template families add nothing extra unless their signature differs. Dynamically inserted targets (e.g. menus) are exercised in their opened state.
   - Consent: whole click set under granted consent. One representative per goal type under denied consent, asserting the configured denied behavior.
   - Expected size for a Stopsol-like site: a few signatures per goal (header, footer, hero, contact section), so tens of clicks, not one per page.
   - Real container configuration loaded, dataLayer observer attached first, GA4 collect records captured and aborted, records counted inside batched requests. Real handlers kept, real calls, messages, submissions and ingestion prevented. Evidence saved with build revision, container version, goal, selector, signature, activation, Click Element, tag and count.
   - Runs after build and container apply, before analytics acceptance, on website (apply-config.md:174) and landing (offer-import-verify.md:60) paths. GA4-direct branch uses the same census and click set with its delegated handler.
   - A failure goes to its owner: selector or trigger to the analytics plan, markup that cannot be bound to one action to the component owner.
4. Pending pre-handoff proof: real container with the intended identity, read-back and cleanup. Operator supplies container/workspace access and a safe test target.

## Ask B
Check against HEAD and GTM behavior: does signature grouping miss any case where the same markup behaves differently by page (page-scoped trigger conditions such as the offer path regex at goal-to-gtm.md:36, consent state, scripts that rewrite links)? Is the census failure set right and complete? Anything cheaper or more reliable?

## B check applied (slots/click-targets-final-check-B.md)
- F1: test classes are not markup signatures. A class is (goal trigger/tag binding, resolved selector, page-condition outcome incl. offer Page Path at goal-to-gtm.md:36 / serialize-gtm-import.js:289, page hostname in the outbound selector goal-event-mapping.md:25, action attributes and handler, rendered state, inner structure). One representative per evidenced class, plus a matching target outside an offer's route asserting zero for that offer. Loader presence keeps its existing per-page check (gtm.md:332) (A,B).
- F2: overlap across goals is reported for intent review, not failed. Each activation records the goals it should reach and asserts each intended emitter fires once. Two selectors on the identical element are included. Neighbour checks assert zero for the goal under test only (A,B).
- F3: containment is not a failure. A label containing its input is one control, but label activation forwards a click (WHATWG label element), so `S *` can count twice. Test the activation sequence, bind tracking to the canonical control when needed, fix the selector in analytics first. Hard failure only for observed unintended counts or an unresolved action binding (A,B).
- F4: census covers selector-based click goals only (form success :115 and signup :26 excluded), includes opened/replaced and responsive states before declaring zero, separates hidden/disabled matches, counts within each goal's eligible scope. A root fully covered by children is exercised through its real hit targets (A,B).
- F5: denied-consent samples follow each distinct effective consent profile (per-tag consentSettings, serialize-gtm-import.js:166) and exercise the real denied-to-granted transition (consent-lifecycle.md:169-170) (A,B).
- F6: HEAD API apply `create_or_skip` reuses triggers by name without comparing payload (execute-api-sequence.md:118,123,179,186), so an existing Directions Click keeps the broken selector. Apply must reconcile managed triggers against the approved plan. Update-in-place vs report-and-stop is an operator question (19b) (A,B).
- F7: GA4-direct branch checks the generated handler against the goal binding (ga4-direct.md:215 hardcodes [data-track-cta] while Maps derives an anchor selector, analyze-requirements.md:115) and captures gtag/collect emission. Fix the binding, not the markup (A,B).

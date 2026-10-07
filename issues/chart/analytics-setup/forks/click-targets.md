# Click trigger type

## Question
Q1: How does a click goal count every click on its target exactly once, including clicks on child icons and spans: explicit target kind (link vs element), selector inference, or one trigger form that matches the target and its descendants? And what runtime proof shows it?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- A: linkClick when selector targets a[...]; B C16-Q1 recommends explicit kind; GTM runtime proof needed.
- Round 19 exchange (2026-10-06): A view slots/click-targets-A.md, B blind round slots/click-targets-B.md, merged slots/click-targets-merged.md (B rebuttal 1-2 applied), rebuttal slots/click-targets-rebuttal-B.md. A,B recommend 1a root-or-descendant All Elements for CTA clicks, 2a no navigation wait or validation check on Just Links goals, 3a repeatable browser count check on the built site.
- Operator 2026-10-06 verbatim (Round 19): "1a | 2a | 3a - but not on every single page, come up with optimal testing |"
- Proposed shape slots/click-targets-final-shape.md, B check slots/click-targets-final-check-B.md F1-F7 applied. HEAD API apply deliberately never edits an existing resource (execute-api-sequence.md:131-134), so fixed triggers would not reach containers that already have them. Open for operator (Round 19b): update managed triggers in place or report and stop.

## Taken
Operator 2026-10-06: Round 19 "1a | 2a | 3a - but not on every single page, come up with optimal testing |", Round 19b "1a".

Reason (operator): count every click on an action once without bending the design, prove it with the smallest test set that covers real differences, and make the fix reach live containers.

- Coverage (1a): cta_click and selector-based custom click goals use one All Elements trigger matching the root or any descendant. The whole selector list expands (`A, B` to `A, A *, B, B *`), commas inside functions and quoted values respected, invalid branches rejected. tel, mailto, outbound and download keep Just Links (goal-event-mapping.md:20,21,24,25). One firing path per goal. No markup constraints for tracking. A submit-button click is not a lead.
- Navigation (2a): Just Links goals emit checkValidation false and waitForTags false (goal-to-gtm.md:186-187).
- Proof (3a, optimal coverage), after build and container apply, before analytics acceptance, website (apply-config.md:174) and landing (offer-import-verify.md:60) paths:
  - Census on every built page, no clicking, selector-based click goals only: matches per goal within its eligible scope, in opened/replaced and responsive states, hidden/disabled separated. Fails: a goal with no usable match. Reported for intent review: cross-goal overlap (including identical elements). Per-page counts feed the finished-site agent review (composition-contract surfaces Taken 2a).
  - Click set: one representative per test class = (trigger/tag binding, resolved selector, page-condition outcome incl. offer Page Path and page hostname, action attributes and handler, rendered state, inner structure). Each: real hit targets (root surface when exposed, each distinct child), keyboard activation, repeat click counts twice, label-forwarded clicks counted once, nearest neighbour asserts zero for the goal under test, a matching target outside an offer route asserts zero for that offer. Each intended emitter fires once per activation.
  - Consent: granted for the click set. One sample per distinct effective consent profile under denied, plus the real denied-to-granted transition (consent-lifecycle.md:169-170).
  - Real container configuration loaded, dataLayer observer first, GA4 collect records captured and aborted, counted inside batched requests. Real handlers kept, real calls, messages, submissions and ingestion prevented. Evidence: build revision, container version, goal, selector, class, activation, Click Element, tag, count. Loader presence stays with gtm.md:332.
  - GA4-direct: generated handler checked against the goal binding (ga4-direct.md:215 hardcoded [data-track-cta] fixed), gtag/collect emission captured.
  - Failure owner: selector/trigger/binding to the analytics plan first. Component owner only for an unresolved action binding.
- Live containers (19b 1a): apply reconciles Tamdoma-managed resources (desired-state names, execute-api-sequence.md:118-134,179,186) against the approved plan. A differing payload is shown as a change list, updated in place, then read back. Resources the framework did not create are never touched. Ambiguous names keep their HALT.
- Pending pre-handoff proof: real container with the intended identity (disposable workspace or container), trigger update and read-back, cleanup. Operator supplies container/workspace access and a safe test target. Status pending.

Foreclosed: target-kind field (1b); selector inference (1c); navigation wait (2b); manual Preview as the proof (3b); every-page clicking; report-only for drifted managed triggers (19b 1b); markup changes to suit tracking.

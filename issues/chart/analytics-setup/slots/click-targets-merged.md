# click-targets: merged A + B

HEAD 09f8b8047, 2026-10-06. Sources: slots/click-targets-A.md, slots/click-targets-B.md.

## Agreed
- Mechanism at HEAD: Maps derives to cta_click (analyze-requirements.md:115), library maps cta_click to All Elements (goal-event-mapping.md:19), the selector is tested against the clicked node (goal-to-gtm.md:165). A child icon is the Click Element and misses. Just Links resolves to the enclosing anchor (Simo Ahava CSS Selector Guide, Google click-trigger docs) (A,B).
- Tracking adapts to the approved build. No markup constraints such as pointer-events:none (A,B).
- One firing path per goal. Never attach both click and linkClick to one goal (A,B). A submit-button click is not a submitted lead; form success mapping stays (B).
- Selector expansion compiles the whole list: `A, B` becomes `A, A *, B, B *`, commas inside functions and quoted values respected, invalid branches rejected (B). Selectors must target the action, not a wrapper with several actions (A,B).

## Q1 · Coverage
- 1a (recommended, A,B): no target-kind field. cta_click and selector-based custom click goals use one All Elements trigger matching the root or any descendant. tel, mailto, outbound and download keep Just Links (goal-event-mapping.md:20,21,24,25). An existing custom click goal meant to count only the root needs a deliberate plan amendment.
- 1b (A,B): explicit target_kind link|element. More plan-to-DOM binding.
- 1c (A,B): infer from selector spelling. Fragile.

## Q2 · Navigation wait (B)
- 2a (recommended, B; A agreed): Just Links goals emit checkValidation false and waitForTags false. Counts activations, does not delay or replay navigation. Does not promise GA4 receipt.
- 2b (B): waitForTags with a 2000 ms bound and page-scoped autoEventFilter. Up to 2 s pause and replay interference.

## Q3 · Proof
- 3a (recommended, A,B): browser interaction check on the completed build with the actual selected container: passive dataLayer observer, GA4 collect records captured and aborted (verify-offer-tracking.ts:133-198 pattern), exactly one intended event per isolated activation, counting records inside batched requests. Matrix: target, child span/svg, multi-selector branches, dynamic targets, keyboard activation, neighbouring controls, repeat clicks, tel/mailto/maps/buttons in the build, granted and denied consent. Real handlers kept, real calls/messages/submissions and analytics ingestion prevented. Runs after build and container apply, before analytics acceptance, on website (apply-config.md:174) and landing (offer-import-verify.md:60) paths. GA4-direct branch gets its own proof (ga4-direct.md:205,215).
- 3b (B): manual GTM Preview / Tag Assistant per change.
- Pending pre-handoff proof: real container with the intended identity, read-back and cleanup. Operator supplies container/workspace access and a safe test target.

## Rebuttal applied (slots/click-targets-rebuttal-B.md)
- 1 accepted: 2b also sets checkValidation false (HEAD true at goal-to-gtm.md:187 drops cancelled clicks). Under 1a, Maps CTA goals stay All Elements and get no navigation wait under either 2 option. A Maps wait needs 1b or 1c (A,B).
- 2 accepted: 3b keeps 3a's acceptance standard (interaction matrix, per-activation counts, outgoing events captured without ingestion, reconciliation with the applied configuration, granted vs denied consent). Preview runs the workspace draft, so the applied version is read back. A "Fired" screenshot or verify-offer-tracking.ts:198 presence check is not proof of one event per activation (A,B).

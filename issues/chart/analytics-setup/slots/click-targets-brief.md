# click-targets brief (Round 19)

Framework HEAD 09f8b8047, 2026-10-06. Write your view blind to issues/chart/analytics-setup/slots/click-targets-B.md. Do not read click-targets-A.md.

## Intake
- #149 issues/seeds/149-*.md: cta_click goal on Maps links (`a[href*="maps.google"]`) maps to GTM Click - All Elements with cssSelector on {{Click Element}}. Clicks on a child icon/span do not match, so the goal undercounts. The skill told the build to keep text directly in `<a>` or set pointer-events:none on icons.

## Question
How does a click goal count every click on its target exactly once, including clicks on descendants: explicit target kind (link vs element), inference from the selector, or one trigger form that matches the target and its descendants (e.g. `X, X *`)? What runtime proof shows the count is right?

## Carries
- Standing lens: issues/chart/composition-contract/forks/shape-acceptance.md Taken (scripts check function, agent judges form; the build should not be constrained to suit a tracking selector).
- Locks: forks/consent-inputs.md Taken (goals only from conversion.md, plan path derivation).
- Related HEAD: _shared/subroutines/mapping/goal-to-gtm.md:99-195 (resolve config, All Elements vs Just Links payloads, waitForTags/checkValidation), goal-event-mapping.md (gtm_trigger_type per goal type), arch-create-analytics-config kit/goals-schema.yaml:22,171, planning/generate-desired-state, any GTM preview/verification subroutine and dev-build-astro analytics/apply-config.

## Ask
Inspect HEAD and Google Tag Manager documentation (and one named practitioner, e.g. Simo Ahava, on Click Element vs Just Links behavior). Answer: (1) how GTM resolves {{Click Element}} for click vs linkClick triggers and what fires for a click on a descendant of a link or button; (2) which mapping counts each target click exactly once for links, buttons and non-link elements (tel:, mailto:, maps, form buttons); (3) the runtime proof (real GTM preview or a browser test with a dataLayer listener) and where it runs. 2-3 options, one recommended, with later failure modes. Cite file:line and sources.

# Intake: click-acceptance-live

## Scope

Destination framework. The live-container click acceptance check (click-targets Taken 3a) released from cta-click-tracking by the operator's 2026-10-25 answer "1a". Unsourced: #149 closes with the cta-click-tracking leaves.

## Provenance

- Operator: door session wA:pMT 2026-10-25, cta-click-tracking forks/click-acceptance-gate.md Taken

## Source: operator 2026-10-25 click-acceptance-gate

1a

(Option text answered: "Ship the fix now. #149 closes when it lands. The live GTM test moves to its own parked chart, unchanged, for whenever you want to run it.")

## Source: issues/chart/analytics-setup/forks/click-targets.md Taken 3a (operator 2026-10-06, verbatim)

- Proof (3a, optimal coverage), after build and container apply, before analytics acceptance, website (apply-config.md:174) and landing (offer-import-verify.md:60) paths:
  - Census on every built page, no clicking, selector-based click goals only: matches per goal within its eligible scope, in opened/replaced and responsive states, hidden/disabled separated. Fails: a goal with no usable match. Reported for intent review: cross-goal overlap (including identical elements). Per-page counts feed the finished-site agent review (composition-contract surfaces Taken 2a).
  - Click set: one representative per test class = (trigger/tag binding, resolved selector, page-condition outcome incl. offer Page Path and page hostname, action attributes and handler, rendered state, inner structure). Each: real hit targets (root surface when exposed, each distinct child), keyboard activation, repeat click counts twice, label-forwarded clicks counted once, nearest neighbour asserts zero for the goal under test, a matching target outside an offer route asserts zero for that offer. Each intended emitter fires once per activation.
  - Consent: granted for the click set. One sample per distinct effective consent profile under denied, plus the real denied-to-granted transition (consent-lifecycle.md:169-170).
  - Real container configuration loaded, dataLayer observer first, GA4 collect records captured and aborted, counted inside batched requests. Real handlers kept, real calls, messages, submissions and ingestion prevented. Evidence: build revision, container version, goal, selector, class, activation, Click Element, tag, count. Loader presence stays with gtm.md:332.
  - GA4-direct: generated handler checked against the goal binding (ga4-direct.md:215 hardcoded [data-track-cta] fixed), gtag/collect emission captured.
  - Failure owner: selector/trigger/binding to the analytics plan first. Component owner only for an unresolved action binding.

## Agent findings

- Under manual import, "after container apply" means after the operator imports and publishes the container; the live selector lives in the import file (cta-click-tracking click-fix-shape Taken Q1).
- Proof needs an operator-supplied disposable GTM container published on a test site and a grant for loading it. Existing machinery `verify-offer-tracking.ts` loads a live container and records aborted collect requests.

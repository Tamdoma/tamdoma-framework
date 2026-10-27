# Click acceptance gate

## Question

Q1: Does the binding live-container census and click set (click-targets.md Taken 3a) have to be built and proven with a real GTM container before #149 can close, or is it released to its own held chart so the selector fix ships now?

### Carries

- Binding: issues/chart/analytics-setup/forks/click-targets.md Taken 3a (operator 2026-10-06): census on every built page, one click per test class, consent samples, real container loaded, after build and container apply, before analytics acceptance, on the website and landing paths; pending pre-handoff proof with a real container.
- Operator 2026-10-06: "no testing on GTM, we'll test it live later".
- Operator 2026-10-25: "I just need these issues to be fixed and closed. No client uses automatic GTM setup. We will eventually do this, but not now."
- Settled in [click-fix-shape](click-fix-shape.md): serializer expansion and GA4-direct binding, proven locally.

## Findings

- B R1 and C F4: 3a is a binding operator decision; neither pending access nor "fixed and closed" releases it, so A cannot release it under autopilot. A agrees and moved the question here.
- Local `Element.matches` proof shows the selector text matches child clicks (Simo Ahava wildcard tip, Seer Interactive), not that GTM fires (C F4).
- Building 3a needs a real container: the operator imports a test container JSON into a disposable GTM container, publishes it on a test site, gives its ID and approves a grant for loading it. Existing machinery `verify-offer-tracking.ts` already loads a live container and records aborted collect requests.

## Taken

Operator 2026-10-25 verbatim: "1a" (on "Ship the fix now. #149 closes when it lands. The live GTM test moves to its own parked chart, unchanged, for whenever you want to run it.").

Reason: the operator wants #149 fixed and closed now and deferred live GTM testing on 2026-10-06. Taken 3a is kept verbatim in the held chart issues/chart/click-acceptance-live/, not dropped. Foreclosed: building and proving 3a in this handoff (1b).

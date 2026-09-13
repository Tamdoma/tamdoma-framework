# How does a live satellite site get published to again?

## Question
Report live-state-terminal: the deploy phase accepts only `built`, nothing leaves `live` except teardown, the publish-cadence phase schedules content work against live sites, and the force-reset allowlist names deploy phases it can never reach.

### Carries
Leaf republish-route.

## Findings
(A) An operator-gated `live -> built` edge in the shared transition table, `event_type: republish` written by appendPhaseLog, force-reset allowlist reconciled, teardown deployer pointed at the satellite deploy core. First deploy keeps every guarantee, no second preflight. (B) A third `deploy_mode: update` with its own preflight; `built` means never deployed, so reusing it for a serving site makes gates evaluate a false claim. (both) The transition table must live in one shared place either way.

## Resolution
Operator 2026-09-13: "1a - but it has to be easy to transfer, even with the agent". Operator-gated `live -> built` edge, exposed as one admin command (`admin-satellite-republish <site>`) that the orchestrating agent can run after operator confirmation; no hand edit of the ledger. The command flips the state and appends a `republish` phase-log event. Foreclosed: a third deploy mode; editing the ledger by hand as the route.

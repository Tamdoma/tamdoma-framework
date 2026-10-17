# Chart: analytics-apply-declined

## Destination
Analytics apply runs end to end on both branches, including no Google OAuth: the operator's apply/decline election and existing IDs are recorded through an allowed path, execute needs only values that exist at dispatch, and gates that take output paths read the real repo files.

Route: pending handoff review

## Forks taken
- [Election home](forks/election-home.md): the orchestrator asks apply or decline before each apply run, recorded for that run only, and info-gathering saves existing Google IDs before the build.
- [Greenfield IDs](forks/greenfield-ids.md): the operator creates the GTM container (published) and the GA4 property at info-gathering; apply only configures existing resources; `ga4-direct` stays an override.

## Open forks
- [Execute inputs](forks/execute-inputs.md): Does execute read its inputs from the deliverable directory, or is the route split so produced values are checked only once they exist?
- [Gate arg binding](forks/gate-arg-binding.md): Are gate argument paths resolved when they are bound?

## Fog
None.

## Off route
None.

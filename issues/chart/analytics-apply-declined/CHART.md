# Chart: analytics-apply-declined

## Destination
Analytics apply runs end to end on both branches, including no Google OAuth: the operator's apply/decline election and existing IDs are recorded through an allowed path, execute needs only values that exist at dispatch, and gates that take output paths read the real repo files.

Route: lifecycle (debate no)

## Forks taken
- [Election home](forks/election-home.md): the orchestrator asks apply or decline before each apply run, recorded for that run only, and info-gathering saves existing Google IDs before the build.
- [Greenfield IDs](forks/greenfield-ids.md): the operator creates the GTM container (left unpublished) and the GA4 property at info-gathering; apply only configures existing resources; `ga4-direct` stays an override.
- [Execute inputs](forks/execute-inputs.md): one receiving procedure with dispatch-time inputs only, which loads the branch artifact and runs the inner steps for the selected branch.
- [Gate arg binding](forks/gate-arg-binding.md): the binder resolves placeholders by declared type with the shared repo-path resolver; an undeclared key fails the binding.

## Open forks
None.

## Fog
None.

## Off route
- #240 item 3 (owned by [walk-resume](../walk-resume/CHART.md)): its `/.spec/...` gate args failing (`CONSENT_CONFIG_NOT_FOUND`, `ANALYTICS_ID_CONFIG_NOT_FOUND`) are the #181 defect, so gate-path-binding fixes that part. walk-resume keeps the rest of #240 and #262. Noted in both charts by operator choice "2a" on 2026-10-17.
- Publish step in the general declined import guide (`arch-create-analytics-config/kit/templates/implementation-guide.md.j2:71-79`): filed as Tamdoma/tamdoma-framework#296 by operator choice "1b" on 2026-10-17, from B's focused check (slots/greenfield-final-check-B.md F2). It predates this chart and is not needed for the election, inputs or gate outcomes.
Handed off 2026-10-17

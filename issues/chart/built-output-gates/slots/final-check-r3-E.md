# Final check E: built-output-gates round 3

`[r3]` changes only, checked at `def6a2465a`, 2026-11-18.

F1: none (no r3 change)

F2: the unproven skip covers only `SCHEMA_MISSING_ID`, but the same unresolved tokens re-enter through relationships. `verifyPlannedContent` resolves `required_relationships` from and to with the same token map (`verify-schema-conformance.js:205-206`, practitioner), and committed templates carry them: the local fixture's SERVICE relationship is `[page-url]#service -> provider -> [site-url]#organization`, and LOCATION also uses `[location-slug]` (parsed with `parseSchemaPlan` at head). With no `page-url` default and no binding value, the id prints its skip line and the relationship still reports `SCHEMA_PLANNED_CONTENT_MISSING` against the bracket literal, exit 1. The skip must cover any relationship whose from or to still holds a token, or the proof case (route-fact-only `current-url`, exit 0) fails on the first template that links such an id.

F3: none (no r3 change)

F4: none (no r3 change)

F5: none

F6: none (no r3 change)

F7: none (no r3 change)

F1: ok
F2: block: unproven-token skip does not cover required_relationships, so the same tokens still fail as planned-content missing
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok

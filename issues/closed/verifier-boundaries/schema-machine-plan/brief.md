# Brief: schema-machine-plan

## What
`schema-recommendations.md` stays the one schema artifact and gains one explicitly marked machine plan. The plan holds template graphs, route bindings, declared substitution tokens, and required entities, properties and relationships. All three scope producers (planning-local, planning-national, planning-ecommerce) write it from the shared template.

One shared reader feeds both the page-assembly parent and the schema verifier:
- Before dispatch, the parent injects each unit's route schema facts into the batch handoff and context, for both creation and repair (#169). Assembly workers emit the planned JSON-LD from those facts.
- Finalize verifies built route output in place of the `src/pages` grep.
- `verify-schema-conformance.js` receives the plan. It reports missing planned routes and missing planned content, binds ID checks to the plan's relationships and token checks to its declared tokens, and stops blocking on `SCHEMA_DOUBLE_JSONLD` and bound `@graph` packaging.

This leaf owns the schema chain spine.

It consumes dist-root-binding's published completed-build record and `inputs.dist_root`. The live verifier and finalize read the built output only through them.

## Why
#169: assembly never emits the planned JSON-LD, because no worker receives the plan. Only a grep of `src/pages` checks for it.

#166 and #174: the verifier reads fenced examples from Markdown, so it fails on form (double JSON-LD, `@graph` packaging, any bracketed text) and misses missing planned routes. Writer and checker read the plan differently, and nothing proves the plan survives from producer to built page.

## Done-criteria
1. The schema chain spine runs in the blocking `selftest` check and passes. It covers recorded real producer output, the shared reader, parent injection, recorded real assembly worker output, a real Astro build, the published build root, finalize, the live verifier and repair dispatch. The finalize `src/pages` grep and any other stand-in for these stages no longer exist.
2. With the plan unchanged, each of these turns the spine red and names the missing requirement: a planned route removed from the built output, a required relationship removed from a built page (the verifier names the route or content), and one unit's injected schema fact removed from its handoff (dispatch names the fact). A route the plan binds is checked even when it is noindex. (B)
3. Each of planning-local, planning-national and planning-ecommerce has run once for real. Each saved `schema-recommendations.md` parses through the shared reader into a plan. Each recording carries its source, framework revision, date, model and capture command.
4. A saved `schema-recommendations.md` with no marked plan stops at the reader with a named input failure that points to migration or a new producer revision. Prose and fenced examples are never read as the plan.
5. Every page-assembly batch handoff carries each unit's route schema facts for creation and repair, and the slot-fit size counts them. A unit whose planned binding has no facts stops dispatch with a named input failure. Workers read schema facts only from their named inputs.
6. ID checks follow the plan's required relationships and local definitions, and token checks follow its declared tokens. A required token left unresolved fails. A built page carrying double JSON-LD or bound `@graph` packaging is reported for review and does not block.
7. A verifier failure on a planned route produces an assembly repair handoff carrying that route's injected schema facts. Finalize never writes a graph.

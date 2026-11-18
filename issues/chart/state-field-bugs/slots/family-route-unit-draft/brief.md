# Brief: family-route-unit

## What

Page-assembly prep (`.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`) emits one batch unit per template family whose `path` is the family's route file `src/pages/[...<param>].astro`. Member census, per-URL facts, forms and bindings are keyed per member outside the unit. Custom and secondary pages are unchanged. Prep writes schema facts to a data file (`src/data/shared/schema-facts.json`, or `src/offers/<slug>/data/` for offers) and emits only `schema_facts_path`. `batch-lane.ts` `loadDeclaredBatches` and `repair` read either inline `schema_facts` or `schema_facts_path`, so published manifests keep working. The `dev-assemble-batch` worker never Reads the facts file. The route imports it at build time. Render coverage and repair routing map a member id to its family unit, and `form_keys` are kept per route on family units. Fit decides batching, and there is no solo-family rule.

## Why

Page assembly prescribes one root rest route per template family (2b7a07b744). The batch lane refuses member units that share that file (`output_path collision`), and one family unit with inlined schema facts is about 490 KB and fails `unit-over-limit`. A site with a 150-member product family cannot reach or finish page assembly (#649).

## Done-criteria

1. On a synthetic mixed site (custom pages plus a 150-member template family), prep plus `batch-lane.ts create` and `fit` succeed with no `output_path collision` and no `unit-over-limit`, and the family is one unit whose path is its route file. Proof: own test, red before and green after.
2. Every family member renders at its URL with its own binding: the fixture compares resolved family membership with the emitted URLs and with the bindings by member id, and the comparison fails when one member's binding is removed. Proof: own test with that deliberate break.
3. A one-member schema fact change appears in that member's built output without re-dispatching the family unit. Proof: own test.
4. A batch manifest written before the change, with inline `schema_facts`, still loads in `loadDeclaredBatches` and `repair`, and new manifests carry `schema_facts_path` only. Proof: own test, with `schema-spine.test.ts` asserting the path form for new manifests.
5. Render coverage and repair routing for a member id resolve to the family unit. Proof: own test.

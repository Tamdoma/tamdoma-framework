# Brief: family-route-unit

## What

Page-assembly prep (`.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`) emits one batch unit per template family: `unit_id: family:<key>`, `unit_type: page`, `path` the family's root rest route `src/pages/[...<param>].astro` (param rule from `phases/page-assembly.md` Named Template Types step 2), `spec_path` `<composition_maps_path>/templates/<key>.json`. Custom and secondary units keep their shape. Step 4.4 stamps a family unit with every `form-keys.yaml` row whose `routes` meet any member route, with `routes` stripped as today.

Schema facts leave the batch lane. Prep writes the injector's `{ "<route>": schema_facts }` output to `src/data/shared/schema-facts.json` (offer runs: `src/offers/<slug>/data/schema-facts.json`). Every page, custom, secondary and family, imports that file at build time and emits its own route's graph. The file's keys are the injector's route strings, and a page matches its own route against them compared without a trailing slash, the comparison `verify/render-coverage.md` uses for `.page-map.json` (A,C). A route with no entry emits no JSON-LD. The worker never Reads the file. Prep rerun is the named refresh path. Deleted: manifest `schema_unit_ids`, the `SCHEMA_FACTS_MISSING` check in `batch-lane.ts` `create`, the `schema_facts` join and `SCHEMA_FACTS_MISSING` refusal in `repair`, the inline-facts sentence in `dev-assemble-batch/SKILL.md` `## Work`, and the "repair unit carries the route's schema_facts back" sentence in `page-assembly-finalize.md`.

The schema-spine proof moves to the file transport: `capture.ts` `workerStage` and `schema-spine.test.ts` drop inline facts, the fixture gains a small template family, and the worker stage is re-recorded once.

## Why

Page assembly prescribes one root rest route file per template family, but prep emits one unit per page. Member units that share the route file are refused as `output_path collision`, and one family unit with inline schema facts (about 600 KB for 150 members) is refused as `unit-over-limit`. A site with a 150-member product family cannot reach page assembly (Tamdoma/tamdoma-framework#649).

## Done-criteria

1. `batch-lane.ts create` and `fit` over a manifest with custom units plus one 150-member family unit in the new shape succeed with no `output_path collision` and no `unit-over-limit`. The emitted items hold the family as one unit `family:<key>` whose `path` is its route file, and a custom hub unit whose slug equals the family key also stays in the emitted items. Proof: own test.
2. The prep subroutine produces that shape: one family unit with the id, path and spec_path above, no inline facts and no `schema_unit_ids`, the facts file written from the injector output, the family `form_keys` rule, and Steps 3 and 4.5 examples showing a family unit. Proof: the reviewing seat reads the diff (prep is prose run by the orchestrator).
3. On a recorded `dev-assemble-batch` run, the schema-spine worker stage re-captured once with `capture.ts --stage worker` over a fixture holding custom pages and a template family of at least two members, the real astro build emits each page's JSON-LD from the facts file and renders every family member at its URL with the binding for its own member id. The comparison of family membership with emitted URLs and bindings fails when one member's binding is removed. Proof: own test over the recording, with that deliberate break.
4. Changing one route's entry in the facts file and rebuilding over the same recorded pages changes that page's JSON-LD and no other page's, including a family member whose writer-manifest route has no trailing slash while its facts key has one (A,C), with no re-dispatch. Proof: own test.
5. `create` and `repair` no longer read or require `schema_facts`: a repair whose unit carries a `SCHEMA_*` finding and no facts is staged instead of refused `SCHEMA_FACTS_MISSING` (red at head, green after), and a manifest with neither `schema_unit_ids` nor facts still creates (regression pin, already green at head) (A,C). Proof: own test.

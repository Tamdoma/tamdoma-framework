# Schema Plan

Shared reader for the machine schema plan inside `schema-recommendations.md`. The injector (`inject-schema-facts.ts`), the verifier (`verify-schema-conformance.js`), and the spine test all read the plan through `parseSchemaPlan`; nothing else parses it.

## What the plan is

The producer planning stage writes `schema-recommendations.md` as prose for humans plus exactly one machine-read block. That block opens with the marker comment `<!-- schema-plan:v1 -->`; the first fenced ```json block after the marker is the plan. Every other fenced block in the file is documentation and is never read.

The plan declares `plan_format` (`schema-plan/v1`), `scope` (`local`, `national`, or `ecommerce`), `producer_revision` (a string the producer stamps), `tokens` (declared substitution-token names), `templates` (named template graphs), and `routes` (an ordered map of `/route/` keys to `{ template, tokens }` bindings). A route binds one template that must be declared in `templates`; route keys must start with `/`; per-route `tokens` is optional and defaults to `{}`.

Each template is `{ "graph": [<entity objects>] }` — the entity array the producer's own example shows for that template, bracket tokens included. The graph is the only authored form: every other template field is derived, so requirement metadata cannot drift from the graph that ships. Each entity object must carry `@type` (a string or non-empty array of type names) and `@id` (a string pattern, which may contain bracket tokens). Any key on a template other than `graph` — including the retired descriptor fields `@type`, `ids`, `required_entities`, `required_properties`, `required_relationships` — is rejected as `SCHEMA_PLAN_INVALID:templates.<name>`, so old-shape plans fail loudly.

On the parsed template the reader derives:

- `ids`: `{ <fragment after the final '#'>: <entity @id> }`. Two entities whose `@id`s share a fragment but differ are rejected (`SCHEMA_PLAN_INVALID`).
- `required_entities`: the unique `@type` values of the top-level graph entities, in order of first appearance.
- `required_properties`: per entity, its own keys minus `@type`/`@id`, unioned per type.
- `required_relationships`: for each entity property whose value is `{ "@id": <pattern> }` or an array containing one, where `<pattern>` equals another top-level entity's `@id` → `{ from: <entity @id>, via: <property>, to: <pattern> }`.
- `graph`: a deep copy of the authored entity array.

## Reading

`parseSchemaPlan(markdown)` returns `{ plan }` on a valid plan and `{ error: { code, message } }` on input failures — callers branch on `error`, no try/catch. It throws `TypeError` only on programmer misuse (non-string input). The returned plan contains the validated fields only.

## Error codes

- `SCHEMA_PLAN_MISSING` — no marker. The message names migrating the artifact or a new producer revision that dropped the block.
- `SCHEMA_PLAN_INVALID:marker` — more than one marker; one artifact carries one plan.
- `SCHEMA_PLAN_PARSE` — no fenced ```json block after the marker, or its body is not valid JSON.
- `SCHEMA_PLAN_VERSION_UNKNOWN` — `plan_format` missing or not `schema-plan/v1`.
- `SCHEMA_PLAN_SCOPE_UNKNOWN` — `scope` not in `PLAN_SCOPES`.
- `SCHEMA_PLAN_INVALID:<field>` — required key missing or malformed. Nested fields are named dotted (`templates.<name>.graph`, `routes.<route>.tokens`); unknown template keys (descriptor-shape plans), `@id` fragment collisions, a route binding to an undeclared template, and a route key without `/` are reported here.

## Ownership

CommonJS with no dependencies so the Node-invoked verifier (`mpa-navigation/run.js` runs `node`) and bun TS callers load it without a build step. `schema-plan.test.ts` beside this doc holds the acceptance cases.

# Brief: planner-provider-file

## What
`arch-differentiate-satellite-anatomy` takes a required `providers_path` input, selects the dossier `Geography` whose `target_city` matches the site's geography, and draws `provider_review` pages from that geography's `ranking.order` in that order, client first, instead of `data/provider-pools/<geography>.json`; the shipped `provider-pools/` directory is deleted; `topn_list` pages carry the ordered provider names. (B) The satellite blueprint's `per-site-ia` phase runs this planner: the phase row, the runbook row, the enumeration test and the `per-site-ia` map entry name it, and the wrapper gains an `ia-handoff-inputs` command that prints the planner's named inputs including `providers_path`.

## Why
The planner turns a bare list of invented names into review pages (`generate-sitemap.ts:82-84,244,267,281,297`) and the framework ships such a list for phoenix-az. (B) The blueprint's `per-site-ia` row invokes `arch-create-ia` (`blueprints/satellite-network.md:19-22`), which has no satellite route and does not write `03-ia/sitemap.json`, so today no phase runs the planner at all (Tamdoma/tamdoma-framework#35).

## Done-criteria
1. `generate-sitemap.ts` reads `providers.json` validated against the shape in design.md, selects the geography by `target_city`, halts `PROVIDER_GEOGRAPHY_MISSING` naming the city when none matches or the file is inactive, and emits `provider_review` pages in `ranking.order` with `provider_name` set; the client is the first `provider_review` page.
2. (B) `topn_list` pages carry `providers: string[]` equal to the selected geography's `ranking.order`, and `sitemap.schema.json` declares it.
3. (B) `data/provider-pools/` no longer exists; `PROVIDER_POOL_TOO_SMALL` is raised when the sliced `ranking.order` is shorter than the `provider_review` page count; a name in `order` that resolves to no provider record, a duplicate name, or two names slugifying to one slug halts `PROVIDER_SLUG_COLLISION` or `PROVIDERS_SCHEMA_INVALID` before any write.
4. (B) Byte-identical sitemap on repeated runs with the same inputs; `test/acceptance.test.ts` covers a review site from a fixture `providers.json` with two geographies (asserting the matching city's providers only), an undersized geography, an inactive file, and a name with punctuation that slugifies cleanly.
5. (B) `blueprints/satellite-network.md` `per-site-ia` names `arch-differentiate-satellite-anatomy`; `test-satellite-network-blueprint.ts:53` and `runbook.md` row 3 match; `phase-input-map.json` `per-site-ia` lists `01-persona/persona.json` and `00-network/providers.json`; `orchestrator-wrapper.ts` gains `ia-handoff-inputs <network-id> <site-id>` printing `{ site_type, niche, geography, seed, persona_path, providers_path }` from the network config and site artifact root; the blueprint phase-input test covers the entries.
6. `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/`, `bun run test:satellite-network-blueprint` (or the command that runs the enumeration test) and `bun run hooks:parity && bun run contracts:verify` pass.

Credentials: none.

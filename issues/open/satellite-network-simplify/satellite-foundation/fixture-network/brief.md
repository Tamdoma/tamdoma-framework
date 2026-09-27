# Brief: fixture-network

## What
A checked-in fixture network runs the satellite pipeline's real producers into their real consumers inside `framework:verify:core`. It has four sites, one per site type, a non-hvac niche, (B) two cities, and depth-2 pages. Model and external steps replay recorded outputs. The run is a typed, ordered step list, so each later leaf swaps its phase in by replacing one step's recorded run with its real script. The duplicated satellite vocabulary gets one owner per definition so the real producers connect. (both) This leaf is the single producer of two contracts that later leaves cite: the pool-path module and the page and manifest contract (design.md).

## Why
No producer output reaches a consumer in any test today:
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` stubs the builder and deployer (:16, :472-479).
- It walks phases by writing ledger entries (:481-520).

The live reports #40.1, #52, #61 and the #64 voice seed are producer/consumer mismatches that a real run halts on:
- **#40.1:** the persona archetypes (generate-persona.ts:12-25) and `archetype-route-keys.json` share only 2 of 12 values.
- **#52:** the audit looks up depth-2 pages by bare leaf slug in a map keyed by dist route.
- **#61:** content and audit use two different `site_id` forms.
- **#64 voice seed:** the persona `VoiceSeed` (generate-persona.ts:93) does not match `voice-seed.schema.json`.
- (both) **Persona to sitemap:** the persona emits `persona_id` (generate-persona.ts:104, :316) and sitemap reads `persona.id` (generate-sitemap.ts:211, :255-258, :478), so the first real persona-to-sitemap connection fails. (B) The fix lives here because this leaf's first real run needs it.

Pools are read from the skill's hvac/phoenix data (generate-sitemap.ts:238-241, :357-366), and persona name topics from the archetype name pool (generate-persona.ts:424), so no other vertical can run. Every later satellite leaf needs one harness it must pass.

## Done-criteria
1. `bun run test:satellite-fixture-network` runs the fixture and is part of `framework:verify:core` in package.json. The fixture has four sites (partner_business, review_or_comparison, info_or_blog, local_qa), a non-hvac niche and (B) two non-Phoenix cities, with sites in each and route keys that differ between sites. It runs with no network access and no credentials. A network-call trap fails the run on any outbound request.
2. The runner executes a typed step list. Each step declares its reads and writes, `kind` (`script`, `model` or `external`) and `run` (`real` or `recorded`). A recorded run copies checked-in outputs. (F) Git tracks the recorded files, so no sha256 manifest exists. A `script` step with a recorded run fails the fixture.
3. At this leaf's HEAD these steps run real: provider build (build-providers.ts over recorded observations), persona (generate-persona.ts), sitemap (generate-sitemap.ts), image bootstrap (run-bootstrap.mjs), anonymizer (dev-anonymize-dom run-pipeline.ts), per-site and network-comparison audit, status report (cast-satellite-status-report run-per-network.ts), gate approval (admin-satellite-approve resolve-gate.ts) and deploy preflight. These replay recorded outputs: research observations and pools, design tokens, JSON-LD schema, link plan and dilutors, page content, Astro build dist and domain purchase. The report prints each step with its kind and run.
4. Every real step's output validates against its consumer's schema, and the consumer runs on it. Real steps have no golden-output comparison. (F) Two runs give byte-identical domain artifacts: persona, sitemap, pools, image manifest and assets. Ledger events, audit reports and STATUS.html are not compared across runs, and no timestamp input is added.
5. Every sitemap page, including every depth-2 page, resolves to its built file in the audit. Link payload and page-kind entries are keyed by the sitemap page route through one shared route function. No lookup by bare leaf slug remains (#52). At least one depth-2 page exists in the fixture.
6. Each duplicated definition has one owner, and producers, consumers and schemas use it: site types, page kinds, brand archetypes, voice seed shape, page route and site identity.
   - `archetype-route-keys.json` is removed, and slug-pool route keys use the persona archetype list (#40.1).
   - The persona voice seed and the weaver's voice-seed schema are one shape (#64).
   - The weave manifest and the audit both use the config's `site_id` (#61).
   - (both) generate-sitemap imports the persona producer's `Persona` type and reads `persona_id`. A test passes unmodified real generate-persona output to generate-sitemap. No recorded persona is patched and no fixture-only adapter exists.
   - A check in `framework:verify:core` fails when a JSON schema enum differs from its owner's export.
7. (both) generate-persona and generate-sitemap take a required `PoolPaths` input (design.md, "Pool-path module"). The fixture passes `networkPoolPaths` over its recorded network pools. The existing per-site skill routes pass `skillPoolPaths`, which resolves today's skill data paths. No default path exists in the scripts. `requiredPoolCounts`, `assignPersonaCell` and `personaId` are exported, and generate-persona and generate-sitemap use them for their own draws. (B) `assignPersonaCell` returns `persona_id` from the pure `personaId` that `generatePersona` also calls, and a test calls `requiredPoolCounts(input, assignPersonaCell(inputs))` with no name pool, persona file or frozen pool on disk.
8. (both) The page and manifest contract (design.md) is recorded from the existing writer fields (per-site-dispatch.ts:125-172). The page front matter schema gains `url_path`. (F) Anchor judgments bind to the page body hash, not to paragraphs. (B) Each manifest page carries `anchor_judgments_body_sha256`, written with the judgments and preserved by assembly and finalize. The fixture's recorded content conforms, and a contract test validates every recorded page and manifest against it. (B) The contract test's negative mutates body bytes, recomputes `generation.body_sha256`, keeps the old `anchor_judgments_body_sha256`, and fails naming the page.
9. Negative tests. Each one fails the fixture with the step and the reason named:
   - a `script` step declared recorded
   - a schema violation injected into one real step's output
   - a sitemap page missing from the built dist
   - a persona archetype outside the vocabulary
   - a weave manifest `site_id` different from the config's (typed halt naming both ids)
   - a pool path that does not exist
   - (B) a real persona whose `persona_id` field is renamed fails sitemap with a named error
10. The fixture README states, once, how a later leaf swaps its step in: change the step's `run` to its real implementation, set `kind` to what the step now is, delete the step's recorded files, and keep every downstream consumer check unchanged.
11. `bun run test:satellite-network-blueprint`, `bun run test:audit-satellite-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Needs
None.

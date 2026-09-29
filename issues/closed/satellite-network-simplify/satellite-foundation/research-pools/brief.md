# Brief: research-pools

## What
The network research phase is the existing `arch-discover-providers` fork: one subscription session per network, using WebSearch. It also gathers the network's niche and geography pools and its authority citations.

A build script validates and freezes them under `00-network/`, the same way build-providers.ts freezes `providers.json`. (both) The frozen files are the network side of fixture-network's pool-path module (fixture-network design.md, "Pool-path module"), plus citations:
- persona name topics
- slug pools for each page kind and route key the network's sites draw
- local_qa question records `{question, slug, group}` and their groups (qa topics)
- neighborhoods, one file per city
- qa geo scopes, one file per city
- authority citations

(both) Topic pools are not frozen. Only a test reads them today (acceptance.test.ts:143, :150), and no producer consumes them.

Persona, sitemap and link allocation read only these files on the new route. One live research run on the fixture network's non-hvac config produces the fixture's recorded research output.

## Why
- **#39:** a medical aesthetics network got names like "Los Angeles California Heating Journal". Persona name topics come from home-services name pools (generate-persona.ts:422-435, `arch-define-entity/data/name-pools/`).
- **#40.3:** slug, topic, question, neighborhood and geo-scope data exist only for hvac and phoenix-az (`arch-differentiate-satellite-anatomy/data/`), so operators patch pools by hand.
- **Citations:** the link plan sources citations with WebSearch once per site (write-network-link-plan SKILL.md:5), which is N sessions for work one network session can do.
- Providers already follow this pattern: a sourced search, then a script freeze.

## Done-criteria
1. The research subroutine writes one observations file with every pool kind listed above. Each file names its sources. Each citation, neighborhood and geo scope carries its own source URL.
   - (both) The route keys to cover are the persona archetypes the network's sites will draw. They are computed from the init seeds with `assignPersonaCell`, not by running plan.
   - (B) Neighborhoods and geo scopes are gathered for every distinct city in the config.
2. `build-pools.ts` checks every observation file, halts with a typed error naming the file and the rule, and writes nothing on a halt. The checks are:
   - its schema
   - page kinds and route keys against the fixture-network vocabulary
   - (both) each pool's size against `requiredPoolCounts` for every site
   - uniqueness
   - source presence
3. (F) The frozen pools and citations are part of the one `network-plan` input hash that plan-script records. A changed pool makes the next plan run produce a new input hash. The only rerun rule is criterion 9.
4. (both) On the new route, plan passes `networkPoolPaths`, so persona name topics come only from the frozen name topics and sitemap pools only from the frozen pools. The fixture's persona names contain only topic words from its frozen non-hvac name topics (#39).
5. A real subscription session runs the research subroutine once on the fixture network's config. Its observations replace the fixture's hand-authored research recording. The fixture then runs `build-pools.ts` real, and every downstream step passes. The implementation report records the session id, the transcript path and the observations hash.
6. The research path imports no Anthropic SDK or API adapter. The live run in criterion 5 runs with `ANTHROPIC_API_KEY` unset.
7. Negative tests:
   - a citation without a source URL
   - a slug pool below the needed count (the error names the page kind and both counts)
   - (B) research and `build-pools.ts` run on a fresh network with no generated persona, no name pool read and no frozen pool on disk, and still compute every site's required counts
   - a duplicate slug
   - a page kind outside the vocabulary
   - a question record missing `slug` or `group`
   - an empty observations file
   - (B) a two-city network where one city has no neighborhoods file (the error names the geo key)
   - (B) a network whose sites draw different route keys, where one route key's slug pool is missing
8. (both) The hvac and phoenix-az data stays readable at its current path for legacy-contract networks through `skillPoolPaths`. The new route reads no skill niche or geography pool. Archetype stems, descriptors and suffixes stay skill data (`name_pool_dir`).
9. (G3) Rerun rule. Tests: a rerun with valid frozen files starts no session and leaves every `00-network/` byte unchanged. One missing pool file and one file failing a count rule each halt `FROZEN_POOLS_INVALID` naming the file, with no session and no write. An empty `00-network/` runs the session.
10. `bun run test:satellite-fixture-network`, the arch-discover-providers tests, `bun run hooks:typecheck` and `bun run framework:verify` pass.

## Needs
A logged-in Claude Code subscription on the machine that runs the live research session in criterion 5. No API key and no env value.

# Brief: provider-exclusion-list

## What

A consumer repo keeps one `excluded-providers.json` beside its network folders (`.spec/workspaces/seo/satellite-network/excluded-providers.json`). Every provider build of every network in that repo drops listed businesses before the `min_providers` count and the ranking. Listed businesses are matched by website host (equal or subdomain, `www.` stripped) or by exact normalized name. The provider search subroutine skips them. A late addition to the list rebuilds providers.json through the existing STALE route with no new research.

## Why

A separate client of the same agency was ranked as a provider on another client's network, and nothing flagged it before content-verify (Tamdoma/tamdoma-framework#730). The only workaround is free text in each research handoff, which is lost when a handoff is copied. Removing the business late cost a re-plan and a full content-writing round.

## Done-criteria

1. A network whose observations hold a listed business (one matched by domain on a subdomain host, one matched by name only) builds providers.json without either, and the build output names each dropped business. Proof: own test through the `build-providers.ts` CLI on a canonical-layout synthetic network, failing on main first.
2. Adding a business to the list after providers.json was frozen makes `build-providers.ts --check` report `STALE providers.json` (exit 4), and the rebuild drops it with no change to provider-observations.json. Proof: own test.
3. When the exclusion drops a review city under `min_providers`, `--check` exits 3 naming the city, and a fresh build halts, naming the excluded count. Proof: own test.
4. An entry matching the network's own client halts the build naming the entry, also on a network with no review city. A provider website that does not parse as a URL halts `PROVIDERS_SCHEMA_INVALID` naming the provider when the list holds a domain entry. Proof: own test with one deliberate break (dropping the client check) turning it red.
5. A canonical-layout network with no list file builds exactly as on main. Proof: own test (criterion 1's network without the file). A config outside the canonical layout (fixture `control/` folders) also builds exactly as on main: the fixture network's providers.json and every recorded provider artifact are byte-identical. Proof: the destination's `checks`.
6. search-providers.md tells the search session where the list lives, by the same rule the CLI uses, to never record a listed business, and to top up only the city a `MISSING providers <city>` verdict names. SKILL.md and kit/quickref.md name the new exit 3 verdict. Proof: the reviewing seat's reading. No search recorder exists, so the model's compliance is unproven, and the build filter is the guarantee.

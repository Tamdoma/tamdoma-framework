# Map A: operator-network-spread

Written by A before reading B or C. Inspected on main at 34b0efd19, 2026-11-19.

## Outcomes (proposed split, 5a)

- O1 (#730) A network's provider dossier never holds a business the operator names as excluded, across reruns, re-entry and new networks. Deterministic: config schema + `build-providers.ts`; model-facing only if the search subroutine is also told the list.
- O2 (#732) A plan never publishes an About H1 or `site_reason` sentence that another of the operator's networks published. Shape depends on fork F2.
- No dependency between O1 and O2 unless F1 picks one shared operator store for both.

## Evidence on main

- Reporter patch hunks still match main: `assertIdentityPoolFits(identityPool.records.length, config.sites.length)` at network-plan.ts:1095, `const identityBlacklist: string[] = []` at network-plan.ts:1328, site-draws.ts:645 and site-draws.ts:837, `assertIdentityPoolFits(poolSize, siteCount)` at generate-persona.ts:526. Pool is 20 records (editorial-identities.json, 165 lines).
- The draw is `hash % eligible.length` over the sorted, blacklist-filtered pool (generate-persona.ts:532-549), so any pool size change moves every recorded draw pin.
- Within-network uniqueness only: `reservedIdentityIds` and `identityBlacklist` are built from this network's peers (network-plan.ts:1074-1131, 1326-1386).
- How the repeated text reaches pages:
  - `about_title` is copied deterministically into the About page `display_title` (generate-sitemap.ts:746). That is the H1 repeat.
  - `site_reason` goes to the writer model in the page brief (page-brief.ts:109-116), and page-kind-about.md:19 tells the writer "Identity statements state only their `editorial_identity` field". That is where the verbatim sentence repeats come from.
- `assertAboutTitleCatalog` (generate-persona.ts:507-516) refuses duplicate normalized titles within the catalog only.
- Cross-site repeat checks (test-audit-satellite-network/scripts/chrome-repeat.ts, network-content-overlap-pairwise.ts, network-near-similarity.ts) compare sites of one network.
- #730: B's and C's maps cover build-providers.ts and the hosting ledger in detail. A's lookup is pending at writing time.

## Forks

F1 Where does "the operator's other networks" knowledge live?
- 1a A per-network config list (`excluded_provider_domains`, `excluded_identity_ids`). It is simple, survives reruns and re-entry, and is hashed into the config. Cost: hand-kept in 35 configs and lost when a config is copied for a new network, which is the same failure the reporter names for handoff text.
- 1b A shared operator store all consumer repos read: the team hosting ledger (D1) already knows every network key `<owner/repo>/<network_id>`. It is automatic. Cost: a D1 schema change and reads are live outside calls (hard limit at charting, N5 pending, grant needed). Every plan run would also depend on network access.
- 1c Remove the need for cross-network knowledge where possible (F2c for #732), and keep 1a only for #730.
- A's pick: 1c.

F2 (#732) What removes the repeat class for dozens of networks?
- 2a Reporter patch: exclusion list plus a 40-record pool. It runs out after about 4 networks of 10 sites, the list is hand-kept, and draw pins re-record.
- 2b A cross-network draw record plus a bigger pool. It still runs out: 35 networks × 10 sites = 350 draws.
- 2c Stop publishing pool text verbatim. The identity stays a stance (focus, method, voice). The About H1 and the reason sentence are written per site by the writer, which already writes the About body. Drop `about_title` as the deterministic `display_title` source, and change page-kind-about.md from "state" to "express in this site's own words". Ids may then repeat across networks with no literal footprint.
  - Cost: a model-facing change, so the about-page writer recording re-records under an N1 grant.
  - The sitemap needs an About title before writing. That means a writer-produced title flows back, or a neutral planned slug title is replaced at write time. This is an open question for the plan.
  - It does not remove similar homepage angles ("earliest sign") that a shared identity steers.
- A's pick: 2c. It removes the fragile part instead of guarding it, and needs no store.

F3 (#730) What is excluded and where does it bite?
- 3a Match on provider website host (registrable domain): one right answer, script filter in build-providers.ts before ranking, plus the search subroutine told the list so it does not spend a slot on it. The `min_providers` check counts after exclusion.
- 3b Match on business name: a text match on model-gathered names, which standing-design's script-check line refuses. It would have to be the search model's recorded choice.
- A's pick: 3a, with the excluded provider recorded in provider-observations as excluded (with reason) rather than silently dropped. Open question: does a rerun of an existing network with a newly added exclusion count as config drift (CONFIG_HASH_MISMATCH)?

## Pitfalls

- P1 Draw-pin drift: any pool change moves recorded pins (bookstore fixture, plumbing baseline, preview sha). The leaf re-records them, never hand-patches.
- P2 Deployed networks: 6a. No migration. A config field must be optional so existing ledgers keep their hash.
- P3 A per-network list is copied with a config template. A field named for what it is (`excluded_provider_domains`) at least makes it visible in review.
- P4 #730 in the provider search: excluding at build time only still spends research on the business. Telling the search subroutine is a model-facing change, so it re-records.
- P5 A provider site with no website cannot be matched by host. The plan must decide whether a name-only exclusion is the model's recorded choice.

## Proofs

- O1: synthetic provider-observations fixture with an excluded host (must not rank, the observation is marked excluded) and a deliberate break. No outside call if 1a.
- O2 (2c): the About-page writer recording re-records once under an N1 grant. The deterministic sitemap change has its own test.
- 1b would need N5 plus a D1 grant. A recommends against it.

## Addendum: A's lookup (Explore, before reading B or C)

- No exclude, deny or sibling filter exists in discovery. The client record is matched by exact `client.name` (build-providers.ts ~389-445, validateProviders ~223-260).
- The config schema is top-level `additionalProperties: false`. `client` has `name, industry, source, primary_site (uri), target_offer`.
- providers.json is hashed into the plan `inputHash` (network-plan.ts:650).
- init's sibling scan (`siblingHeldAccounts`, init.ts:116-156) reads sibling network configs under the same repo's spec root, not other repos.
- The D1 hosting ledger row (`hosting-ledger/index.ts:25-33`) holds `network_key, site_id, account_id, ...`. It has no client name or host column, and client identity is only the repo-origin prefix of `network_key`. So F1b for #730 needs a new D1 column, which confirms the live-migration cost.
- Related closed chart: same-client-hosting (forks/client-identity.md picked the repo-origin prefix as client identity).

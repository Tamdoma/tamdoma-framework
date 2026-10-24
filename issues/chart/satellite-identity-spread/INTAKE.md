# Intake: satellite-identity-spread

## Scope

Destination: sibling satellite personas in one network are distinct: no two sites share or nearly share a `business_name`, and editorial identities fit the client's niche instead of tools, materials and warranties (#322, #325). Part of the autopilot handed list (#313-#341). A grouped these two by persona identity on 2026-10-21; the chart's opening map confirms or regroups. Related: chart satellite-page-titles made the home page title the persona `business_name`, so sibling-distinct home titles rest on #322.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#322
- GitHub: Tamdoma/tamdoma-framework#325
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT


A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#322

# Satellite persona generator gives two sites in one network the same business_name

Source: Tamdoma/tamdoma-framework#322
URL: https://github.com/Tamdoma/tamdoma-framework/issues/322

Unverified intake.

## Observation
In a 10-site satellite network, two sites got the identical `business_name` "Patient Lip Enhancement Desk" in `01-persona/persona.json` (sites 7 and 8). A third site got the near-identical "Plain Lip Enhancement Desk" (site 9). No `business_name_override` was set. The names come from the name pools under `arch-define-entity/data/name-pools/`.

`generate-persona.ts` takes `archetype_blacklist` and `identity_blacklist` from network-plan, but nothing there or in network-plan reserves or compares business names already used by peer sites.

## Location
`arch-define-entity/scripts/generate-persona.ts`, `arch-plan-satellite-network/scripts/network-plan.ts`, blueprint satellite-network-v2 network-plan phase. Seen at network-rendered-review.

## Reproduction
1. Plan a 10-site network for one niche.
2. Compare `business_name` across `site-*/01-persona/persona.json`.

Seen once, in a 10-site network.

## Expected behavior
No two sites in a network share a business name, and near-identical names (same words apart from one adjective) are avoided.

## Urgency
Two sibling sites with the same brand name link the network together for anyone who looks. Workaround: Not provided.

## Source: Tamdoma/tamdoma-framework#325

# Editorial identity pool still frames every satellite persona around tools, materials and warranties after #284

Source: Tamdoma/tamdoma-framework#325
URL: https://github.com/Tamdoma/tamdoma-framework/issues/325

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

On a `satellite-network-v2` run for a med spa client (network `skinsation-aesthetics-2026-q4`, 10 sites), every persona's `editorial_identity` was still framed around products, repairs and trade work after the #284 fix. Examples from `site-N/01-persona/persona.json` after `network-plan`:

- site-3 (ed-10): "handle upkeep with minimal tools and no special setup", "Low-tool fixes, reversible improvements"
- site-1 (ed-13): "which jobs are safe to attempt", "Do-it-yourself boundaries"
- site-5 (ed-03): "Side-by-side comparisons of materials, service plans, and warranty terms"
- site-8 (ed-18): "Material sourcing, emissions, and eco claims"
- site-9 (ed-09): "how materials behave in local conditions"

`.claude/skills/arch-define-entity/data/editorial-identities.json` on `main` still has all 20 records in this frame: fix-or-replace, tool lists, materials, warranties, contracts, quotes and estimates, emissions, workmanship. Home-specific nouns were removed, but the topics are still about physical work and products.

`content-prep` copied these identities into all 226 briefs. Nothing warned. The operator rewrote all 10 personas and re-synced the briefs by hand before content-writing.

## Location

`arch-define-entity` data pool `editorial-identities.json`, drawn by `arch-plan-satellite-network` `network-plan` and copied by `write-satellite-content` `content-prep`. Framework release 2b0ad8e45457ba5224cc7efc555d29a84f352805.

## Reproduction

1. Run `satellite-network-v2` with a service `client.industry` that is not trades or products (here a medical spa).
2. After `network-plan`, read `editorial_identity` in any `site-N/01-persona/persona.json`.

Every run, every site.

## Expected behavior

Persona identity fits the client niche, or stays neutral, so a med spa network is not framed around tools, materials, warranties and emissions.

## Urgency

High for any non-trade network. Every page's brief carries the wrong frame. Workaround: hand-rewrite `editorial_identity` in each persona and every brief before content-writing.

## Suspected cause

Agent view: #284 is closed (merge 6d65772a), but the pool on `main` still carries this frame and is not niche-aware. The pool has no niche field, and no operator input picks or replaces records, so any wording written for physical work still reaches every network.

Files read: `.claude/skills/arch-define-entity/data/editorial-identities.json` (local and `main`), the 10 original persona files, the closing comment on #284.

Not inspected: `archetypes.json` writing templates after the fix, and the generator draw code.

Related reports: Tamdoma/tamdoma-framework#284 (closed, same pool, earlier home-services wording; this is what remains after that fix). Searched Tamdoma/tamdoma-framework, all states, limit 8: "editorial-identities", "editorial identities persona".

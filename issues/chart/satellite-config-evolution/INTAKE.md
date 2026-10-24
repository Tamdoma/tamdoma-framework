# Intake: satellite-config-evolution

## Scope

Network config schema evolution for satellite-network-v2: migration of in-flight configs under the config hash binding (#302), and a per-site client link target (#304).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#302
- GitHub: Tamdoma/tamdoma-framework#304
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#302

# drip_cadence schema change (dda95eaaa) breaks in-flight satellite networks with no migration, and the config hash binding blocks hand-editing

Source: Tamdoma/tamdoma-framework#302
URL: https://github.com/Tamdoma/tamdoma-framework/issues/302

## Problem

dda95eaaa changed `drip_cadence` in `satellite-network-config.schema.json` in a breaking way: it removed 4 required keys, added a required `banned_outbound_domains` array, and kept `additionalProperties: false`. `_schema_version` stayed `0.6.0` and no upgrade step ships (the schema itself says "no upgrade step exists").

Every network config written before this release now fails validation. `satellite-ledger.ts` halts with `SATELLITE_CONFIG_SCHEMA_MISMATCH`, so a network that is mid-blueprint cannot continue after `framework:update`.

## Why the operator cannot fix it by hand

The config is hash-bound. `site-draws.ts` seeds draws from `siteSeed(config_hash, siteId)`, and `test-audit-satellite-network/scripts/audit-core.ts` (`identityBindingFor`) re-derives `_identity_binding_hash` from the live config hash and compares it to `02-schema/schema.json`. Editing `drip_cadence` changes the hash, so the later audit halts with `IDENTITY_BINDING_MISMATCH` against artifacts produced in earlier phases.

## Repro

1. Run `satellite-network-v2` through `network-photo-gate` on a release before dda95eaaa (config `_schema_version: 0.6.0` with `banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern`, `page_inventory_freshness_threshold_days`).
2. `bun run framework:update` to 2b0ad8e.
3. Dispatch `network-build` (`dev-render-satellite`, route `default`). It halts with `SATELLITE_CONFIG_SCHEMA_MISMATCH`.

## Expected

A breaking config schema change either bumps `_schema_version` and ships a migration that keeps in-flight networks valid (including the identity-binding hash), or keeps the old keys accepted as deprecated, the same way `approved_*_pool_path` was handled in the same commit.

## Source: Tamdoma/tamdoma-framework#304

# Satellite network links every site to the single client.primary_site, so one network cannot point different sites at different client pages

Source: Tamdoma/tamdoma-framework#304
URL: https://github.com/Tamdoma/tamdoma-framework/issues/304

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

A satellite-network config has one client link target, `client.primary_site`. There is no per-site target URL in `$defs/site` or in `per_site_overrides[].overrides`. Every site in a network links to that one URL.

The reporter needs one 10-site network where 2 sites link to each of 5 client location pages:

- https://www.cvva.care/locations/des-plaines-il/
- https://www.cvva.care/locations/milford-oh/
- https://www.cvva.care/locations/new-baltimore-mi/
- https://www.cvva.care/locations/oak-lawn-il/
- https://www.cvva.care/locations/columbus-westerville-oh/

`package.size` must be 5, 10 or 15, so splitting into five 2-site networks is not possible either.

## Location

satellite-network-v2 blueprint, network-plan phase (`arch-plan-satellite-network`), and the satellite-network config schema.

## Reproduction

1. Write a 10-site config for client Columbus Vascular Vein & Aesthetics, with sites spread over 5 location cities (IL, OH, MI).
2. Look for a field to set each site's client link target. Only `client.primary_site` exists.

Frequency: every multi-location client.

## Expected behavior

One network can set a client target URL per site (for example 2 sites per location page), with `client.primary_site` as the network-wide value.

## Urgency

Blocks the Columbus Vascular Vein & Aesthetics network, which is on hold waiting for this. Workarounds: link all 10 sites to one URL (homepage or locations index), which misses the per-location goal, or run five 5-site networks (25 sites), which costs 2.5x.

## Suspected cause

`planSites()` reads one URL for the whole network, `const clientUrl = config.client.primary_site` (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:605`), and passes it unchanged to `allocateSiteLinks` for every site (`network-plan.ts:916`). `allocateSiteLinks` uses `args.clientUrl` for the client link URL, naked anchor text and the link plan's `client_url` (`link-allocator.ts:312-359`). The schema has no per-site field that could feed a different value. Sites already carry `region` and `target_city`, so per-site geography exists, but the link target does not.

Whose view: both.

Files read: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (113, 598-612, 905-925), `link-allocator.ts` (34, 170-172, 304-359), `schema-mapper.ts` (64, 380), `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (75, 242-243, 390), `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`package.size`, `client`, `$defs/site`, `$defs/site_override`). These are the consumer's installed copies, not the destination source.

Not inspected: `arch-discover-page-schema/SKILL.md` and downstream gates (link verification, rendered review) that may also compare links to `client.primary_site`. A per-site target field elsewhere in the schema would disprove this.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-17` (limit 30), "primary_site client url" (limit 10), "per-site target" (limit 10).

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Pending the opening map.

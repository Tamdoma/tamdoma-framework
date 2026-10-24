# Intake: satellite-binding-seed

## Scope

Destination: the satellite audit and the drip cadence engine accept a post-plan config edit that leaves identity inputs unchanged, and still halt on a real identity change. One issue. Sibling charts from the same handed list: #381/#382/#383 and #385/#386 (shared opening map in slots/map-merged.md).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#384
- Operator: door pane wA:pMT, 2026-10-24 (autopilot switch-on)

## Source: operator 2026-10-24 autopilot switch-on

Door question before it: "Should I start a pass on #381–#386 with B and C?"

Do it on autopilot unti everything's charted out, please. Continue using the consultants.

## Source: Tamdoma/tamdoma-framework#384

# Satellite audit halts IDENTITY_BINDING_MISMATCH on every site after any edit to satellite-network-config.json made after planning, although #302 is closed

Source: Tamdoma/tamdoma-framework#384
URL: https://github.com/Tamdoma/tamdoma-framework/issues/384

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

`network-build` for network `ayang-pbn-2026-q4` (10 sites, renderer 1.10.2) halts at the first site's audit:

```
HALT NETWORK_BUILD_FAILED site=site-1: site site-1 audit: .../site-1/02-schema/schema.json: af8516bc52d44ab19f469ba78fc2e19bf3a2c84693ebf711a4f46b9a7d6261f2 != 8d256cbf7beab1ea205d7e3e1ab99a629de26fa4251a7e285eb1a22a13e35515
```

That is `IDENTITY_BINDING_MISMATCH`. When the binding is re-derived from today's config, all 10 sites mismatch, not only site-1. Site-1 halts first because it is audited first.

The config was edited after planning, with no re-plan:
- `drip_cadence` migrated to the new schema (the #302 scenario)
- `cross_site_content_overlap_threshold` set from `"RECOMMENDED_DEFAULT_PENDING_CALIBRATION"` to `0.3`
- `lighthouse_sample_size_per_site` changed from `5` to `7`

Live config canonical hash: `7d2d20836ebf…`. Ledger `config_hash`: `fac6d2fcdcd0…`. persona-seeds, sitemaps and `02-schema/schema.json` were all built from the ledger hash.

## Location

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `identityBindingFor`
- Reached from `.claude/skills/dev-render-satellite/scripts/run-sites.ts --network ayang-pbn-2026-q4 --upgrade <upgrade.json>` (satellite-network-v2, `network-build`)
- Framework release 3cc13e17ec876b16ee4e5642c51c122d6642d7da

## Reproduction

1. Plan a satellite network so the ledger `config_hash` and per-site `02-schema/schema.json` `_identity_binding_hash` are written.
2. Change any value in `satellite-network-config.json`, for example set `cross_site_content_overlap_threshold` to a number.
3. Run `network-build`. Every site's audit halts `IDENTITY_BINDING_MISMATCH`.

This happens every time.

## Expected behavior

The audit checks the binding against the same config hash the planner used to seed the sites. Valid config edits after planning that leave identity inputs unchanged (city, region, persona, entity intake) do not fail the audit. Calibration thresholds and Lighthouse sample size are examples.

## Urgency

This blocks `network-build` for all 10 sites of an in-flight network after its photos and content are done. Re-planning to a new hash regenerates personas, sitemaps and schema, and that invalidates written content and placed photos.

Known workaround: a local patch makes `identityBindingFor` read `config_hash` from `handoff.inputs.ledger_path` instead of hashing the live config. It is 4 lines in `audit-core.ts` plus the matching expectation in `test/run-fixtures.ts`, and run-fixtures passes 194/194. Every `framework:update` overwrites the patch. It has been lost twice so far.

## Suspected cause

The audit and the planner read the seed from different places. `identityBindingFor` (audit-core.ts) computes `sha256(stableJsonForHash(readJson(handoff.inputs.network_config_path)))` from the live config and passes it to `siteSeed(configHash, siteId)`. The planner wrote the schema binding from the config hash at plan time, and that value is stored as the ledger `config_hash`. Two things let this happen. First, the binding hashes the whole config, so non-identity fields count too. Second, there is no supported route to rebind after a legal edit: `arch-plan-satellite-network/scripts/init.ts` halts `CONFIG_HASH_MISMATCH` when the ledger hash differs, and `network-plan.ts` also hashes the live config. #302 named this exact audit binding as the reason hand edits are blocked. #302 was closed as "delivered by site-client-target", and the current `identityBindingFor` still hashes the live config.

Whose view: both. The reporter observed the halt and the workaround. The agent read the code paths.

Files read: `test-audit-satellite-network/scripts/audit-core.ts` (`identityBindingFor`), `test-audit-satellite-network/test/run-fixtures.ts`, `arch-plan-satellite-network/scripts/init.ts` (`siteSeed`, `CONFIG_HASH_MISMATCH` check), `arch-plan-satellite-network/scripts/network-plan.ts` (configHash at line 526, siteSeed at line 946). All are the vendored copies in the consumer repo from release 3cc13e17.

Not inspected: what site-client-target changed for #302, and whether a rebind or migration tool exists elsewhere. This report would be wrong if a supported route already re-derives schema bindings after a config edit without re-planning.

Related reports: Tamdoma/tamdoma-framework#302 (closed). It names the same audit binding as the blocker for hand edits of drip_cadence. That report's main defect was the missing schema migration. This report covers the binding, which is still in place after the close and also fires on non-schema edits. Searched Tamdoma/tamdoma-framework, state all: author @me since 2026-10-21 (limit 20), and "identity binding config_hash" (limit 8).

## Agent findings

- Real on main 9586d0127. `test-audit-satellite-network/scripts/audit-core.ts` `identityBindingFor` seeds `siteSeed(sha256(stableJsonForHash(live config)), siteId)`. The planner seeded schema bindings from the plan-time hash stored as ledger `config_hash` (`network-plan.ts` `runPlan`/`planSites`, `init.ts`). (A,B,C, slots/map-merged.md)
- The audit itself forces a post-plan edit: `audit-core.ts` `resolvePreflight` halts `THRESHOLDS_NOT_CALIBRATED` while two threshold fields hold the schema default marker `RECOMMENDED_DEFAULT_PENDING_CALIBRATION`, and `test-audit-satellite-network/kit/quickref.md` tells the operator to "update every pending threshold in `satellite-network-config.json` before rerunning". That edit then trips `IDENTITY_BINDING_MISMATCH` on every site. (A, inspected 2026-10-24)
- Same class later in the flow: `write-satellite-publish-cadence/scripts/run-drip-cadence.ts` asserts ledger `config_hash` equals the live config hash on a cycle ledger (`CONFIG_HASH_MISMATCH`), so a calibrated network halts at cadence too. (C found; A inspected)
- `init.ts` and `network-plan.ts` also halt `CONFIG_HASH_MISMATCH`; they rewrite artifacts from the live config. (B,C)
- Carried locks: operator 2026-09-13 "4a" (satellite-network-operations config-migration): load-time validation only, no migration walk. A's autopilot pick 2026-10-18 (satellite-current drip-inputs Taken 3): "config changes respect the `config_hash` refusal". legacy-config-compat rejected "hash excluding `drip_cadence` (re-hashes every live network)". (issues/closed/satellite-config-evolution/legacy-config-compat/design.md)

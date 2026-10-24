# Brief: audit-ledger-seed

## What

The satellite audit's identity binding check seeds each site's re-derivation from the ledger's recorded `config_hash` instead of a hash of the live config. Entity intake, persona id and effective geography stay live, so a real identity edit still halts.

Today `identityBindingFor` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` hashes the live network config, feeds `siteSeed(configHash, siteId)` into `identityBindingHash`, and compares the result to the schema's `_identity_binding_hash`. The planner wrote that binding from the plan-time hash. Any later config edit, including the calibration edit `resolvePreflight` itself demands, fails every site.

## Why

#384: a network calibrated after planning, as `kit/quickref.md` instructs, can never pass network-build's audit. The binding exists to catch identity changes, and the seed it re-derives must be the seed the planner used.

## Done-criteria

1. A network whose config differs from planning only in non-identity fields (calibration thresholds, Lighthouse sample size, `drip_cadence`) passes the audit's schema and JSON-LD identity binding for every site.
2. A change to a site's target city, region override, entity intake or persona id after planning still halts `IDENTITY_BINDING_MISMATCH` naming the site.
3. An audit whose ledger has a missing or non-string `config_hash` halts naming the field, including where the live config hash would have matched the recorded binding.
4. An unedited network's audit result is unchanged, and the audit writes no ledger, config or schema bytes.

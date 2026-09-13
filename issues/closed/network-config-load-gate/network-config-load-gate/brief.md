# Brief: network-config-load-gate

## What
Validate the network config against its schema inside readSatelliteConfig.

## Why
`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:72-74` reads the config as bare JSON; only the status-report preflight validates, so a config stamped `_schema_version: 0.5.0` with an older body ran through every phase and failed at the end.

## Done-criteria
1. `readSatelliteConfig` validates the parsed config against `satellite-network-config.schema.json` and halts naming the stamped version and the first failing path when the body does not match.
2. Every satellite phase loads through `readSatelliteConfig`; a grep proves no other raw read of the config exists.
3. Fixtures: a valid config loads; a stamped-but-invalid config halts at the first phase with the named path; the schema description no longer promises a migration step.

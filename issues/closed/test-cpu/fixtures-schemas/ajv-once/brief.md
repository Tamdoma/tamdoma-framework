# Brief: ajv-once

## What
Product code compiles each JSON schema validator once and reuses it, instead of building a new `Ajv2020` and compiling the schema on every call. Call sites (E load F4):
- `gather-network-state.ts:282-286,311-316`
- `preflight.ts:29-43`
- `generate-persona.ts:622-630`
- `schema-mapper.ts:370,376`
- `site-dist.ts:538`
- `photo-gate.ts:182`
- `audit-core.ts:628,1397`

## Why
E counted about 3,200 schema compilations per verify. `test:cast-satellite-status-report` alone takes 16.7 CPU-s on an idle host. A CPU profile on 2026-10-14 put 13.8 of its 15.1 s inside ajv, called from `gather-network-state.ts` `validateArtifact`. The same pattern also costs time in `test:satellite-network` (27.8), `test:satellite-network-plan` (18.5), `test:audit-satellite-network` (28.8) and `test:cf-pages-deploy` (13.7).

## Done-criteria
1. Each call site gives the same result as before for valid and invalid inputs, including error messages.
2. An edit to a schema file on disk is still seen. The state-model drift case (`cast-satellite-status-report/test/run-fixtures.ts:607-611`) still turns red when its schema file is mutated.
3. `test:cast-satellite-status-report` uses at most 4 CPU-s (baseline 16.7).
4. The other four lanes named in Why are reported with before and after CPU-s, and none uses more than before.
5. CPU is measured with bash `time`.

# Pathname rule

## Question
Ban file-URL `.pathname` repo-wide with a lint rule, or fix the two harnesses only?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- 29 `.pathname` sites, 69 files already use fileURLToPath (C systems-C M6)
- Harnesses: admin-factory-update/test/fixture-harness.ts:21, dev-cf-pages-deploy/test/_helpers/network-fixture.ts:332 (C R6)

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md). B's rebuttal: none.

1. Replace all 34 maintained `new URL(..., import.meta.url).pathname` sites with `fileURLToPath`, decoded ones included, replacing the whole decoded expression. Production sites count: `run-upgrade.ts:770`, `:843`, `:1092`, `:1123` break the upgrade from a spaced path (A,B).
2. One GritQL Biome plugin refuses the construction in the existing `lint` entry. HTTP `.pathname` stays allowed. Aliased URL variables are not traced, a stated limit (B, A).
3. The three historical probes under `issues/chart/workers-deploy-run/slots/` stay as they are, outside lint scope (B).
4. Rejected: harness-only fix (A,B: leaves production broken and the inflow open), banning every `.pathname` (A,B: breaks HTTP routing).

## Proofs
- 2026-10-17, B (P2 in [map B](../slots/forks-map-B.md)): installed Biome 2.5.13, temporary config with only the plugin. Raw and decoded constructions gave two error diagnostics, exit 1. `fileURLToPath(new URL(...))` and an HTTP pathname passed, exit 0. Temporary files removed. Limits: proves the plugin mechanism on the pinned version, not the repo migration.

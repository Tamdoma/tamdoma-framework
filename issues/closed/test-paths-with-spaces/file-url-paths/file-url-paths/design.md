# Design: file-url-paths

## Binding decisions, verbatim

### Pathname rule
Verbatim from [pathname-rule](../../../../chart/test-paths-with-spaces/forks/pathname-rule.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/test-paths-with-spaces/slots/forks-merged.md). B's rebuttal: none.

1. Replace all 34 maintained `new URL(..., import.meta.url).pathname` sites with `fileURLToPath`, decoded ones included, replacing the whole decoded expression. Production sites count: `run-upgrade.ts:770`, `:843`, `:1092`, `:1123` break the upgrade from a spaced path (A,B).
2. One GritQL Biome plugin refuses the construction in the existing `lint` entry. HTTP `.pathname` stays allowed. Aliased URL variables are not traced, a stated limit (B, A).
3. The three historical probes under `issues/chart/workers-deploy-run/slots/` stay as they are, outside lint scope (B).
4. Rejected: harness-only fix (A,B: leaves production broken and the inflow open), banning every `.pathname` (A,B: breaks HTTP routing).

## Proofs
- 2026-10-17, B (P2 in [map B](../../../../chart/test-paths-with-spaces/slots/forks-map-B.md)): installed Biome 2.5.13, temporary config with only the plugin. Raw and decoded constructions gave two error diagnostics, exit 1. `fileURLToPath(new URL(...))` and an HTTP pathname passed, exit 0. Temporary files removed. Limits: proves the plugin mechanism on the pinned version, not the repo migration.

### Other test-paths-with-spaces decisions
Excluded: owned by the sibling leaves preload-argv, upgrade-replay.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the factory-update suite, the EmDash gate suites and the upgrade path helpers run from a temporary checkout copy under a path with a space, `#`, `%` and `+`, plus the existing `lint` entry.
- Synthetic, labelled: one reverted site, and lint inputs for the plugin.
- Deterministic code and tests, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: the 34 sites listed in [map B](../../../../chart/test-paths-with-spaces/slots/forks-map-B.md) F1, `biome.json`, one new `.grit` plugin file.

Literal interfaces: `fileURLToPath` from `node:url`, Biome 2.5.13 `plugins` (`node_modules/@biomejs/biome/configuration_schema.json:62`), the `lint` script (`package.json:18`) inside `framework:verify:cheap` (`:172`).

States and their consumers: none persisted. Consumers: every script and test that resolves a sibling file.

Exclusions: HTTP URL `.pathname`, aliased URL variables (stated limit), the three historical probes under `issues/chart/workers-deploy-run/slots/`, BUN_OPTIONS (preload-argv).

Dependencies: none.

Open for the plan: where the `.grit` file lives so `biome.json` references it by a stable relative path.

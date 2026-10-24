# Implementation report: site-client-target

Base: `a8c067be52198be91447528d6144e4a15580ed98` (`AKROGON_BASE` after refresh). Head: `fd6b2c339e9faa65158835be4b920a4e3b191c25` (`docs: name sites[].client_target_url`).

## Changed files

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `$defs/site` gains optional `client_target_url` (`{"type":"string","format":"uri"}`). Worker commit `08fce0cf`, lane `0cbc6101b`.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `sites[]` type gains `client_target_url?: string`; shared `assertClientTargetOrigins` runs in `assertValidSatelliteConfig` and `readSatelliteConfig` after schema validation, refusing with `SATELLITE_CONFIG_INVALID` naming the site.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` passes `configSite.client_target_url ?? clientUrl` to `allocateSiteLinks`; `schemaClient` unchanged. Worker commit `9e795dd8`, lane `38d32103b`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLinkPayload` adds `link_target_mismatch` comparing the rendered client anchor's `URL.href` against `plannedLink?.url ?? plan.client_url`, normalized both sides. Worker commit `a22322be`, lane `4ce04ef62`.
- `.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts` — new file (criteria 1 readers, 3, 5). Commit `88db580fd` (planning-era red commit, rebased `ff29897`-era equivalent on new base).
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — three new cases (ten-site routing, mixed fallback + identity, bound-config refusal). `88db580fd` + correction `84938c20e` (see below).
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`, `one-client-link-e2e.test.ts` — per-site targets, per-route rendered-URL assertions, corrupted-anchor negative leg.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `wrong-target` case, `subdomain` now expects `link_target_mismatch`, `violationRows` reads `expected`/`actual`, anchor/position expectations name those fields.
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — dossier leg case + correction `2346b434f` (see below).
- `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/skills/test-audit-satellite-network/SKILL.md` — doc lines per plan D8.

## Wave execution

Delegated run (`implement: subagents`), three wave-1 workers on detached worktrees `site-client-target-u{1,2,3}` at `88db580fd`; all removed after cherry-pick. U4/U5/U6 needed no product code — the e2e runner/test and providers test were already committed in the red pass; docs were a two-line A edit.

## Test corrections made by A (allowed exception)

- `84938c20e`: bound-config case asserted `lastPlanEntry().status !== 'completed'`; real output showed `CONFIG_HASH_MISMATCH` throws before `runPlan`'s entry-append block, so the last entry remains the first plan's `completed`. Corrected to compare `phase_log` length before/after.
- `2346b434f`: dossier leg paired `satelliteConfigFixture` with `observations-two-cities.json` whose cities are Austin/Denver — `PROVIDER_SEARCH_INSUFFICIENT`. Corrected to validate a schema-complete fixture config at the reader and run `buildProviders` on the compatible two-city config carrying the field.

## Commands run (akrogon run-check)

| Check | Result | Log |
|---|---|---|
| `client-target-readers` `bun test ./.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts` | 0 (7/7 pass) | `check-client-target-readers-1792447840586-1785426.log` |
| `client-target-plan` `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t client_target_url` | 0 (3/3) | `check-client-target-plan-1792447870744-1811851.log` |
| `client-target-plan` full `network-plan.test.ts` (pre-correction run, 37 pass / 1 fail on the corrected expectation) | 1 | `check-client-target-plan-1792447850075-1786514.log` |
| `client-target-audit` `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "client-link"` | 0 (26/26 client-link cases PASS) | `check-client-target-audit-1792447880876-1820004.log` |
| `client-target-providers` `bun test .../build-providers.test.ts -t client_target_url` | 0 | `check-client-target-providers-1792447896889-1829315.log` |
| `client-target-e2e` `bun test .../one-client-link-e2e.test.ts` | 0 (~10.5 s, all placement/target/negative assertions) | `check-client-target-e2e-1792447920717-1839290.log` |
| `akrogon verify` (checks=`cheap` on committed head `fd6b2c339`) | green | `check-cheap-1792447979863-1852312.log` |

## Criterion → proof

1. Ten-site config, five #304 targets → `client-target-readers` (readers) + `client-target-plan` ten-site case (link plans carry each site's own `client_url` and link URLs).
2. Mixed omit/target, identity on `primary_site` → `client-target-plan` mixed case (link plans + question_detail author url/sameAs) + `client-target-providers` (dossier `client.website`) + e2e omitting sites.
3. Off-scheme/host/port, empty, non-absolute refuse naming the site → `client-target-readers` five cases.
4. Plan-to-audit rendered link equality → `client-target-e2e` (per-route rendered href equality + corrupted-anchor leg exit≠0 naming `link_target_mismatch` with planned and rendered URLs) + `client-target-audit` `wrong-target`/`subdomain` cases.
5. No-field configs keep plans and hash → `client-target-readers` no-field case (identical hash, no materialized field) + unchanged `network-plan.test.ts` / `run-fixtures` green.
6. Bound-network refusal → `client-target-plan` `CONFIG_HASH_MISMATCH` case.

## Refreshes

- Fetch+rebase before wave 1: base `c71f316ec` → `5ee9b5236` (clean, no leaf-path conflicts).
- Fetch+rebase after landing: `5ee9b5236` → `a8c067be5` (clean; `git log --name-only` on the delta touches no leaf file).

## Known limitations

- `subdomain` and `wrong-target` fixture expectations assume the audit treats any full-URL difference on the client host as `link_target_mismatch` — consistent with design ("the audit's rendered client-link check compares the full href with the planned URL").
- Criterion 5's "same hash" leg asserts `sha256(stableJsonForHash(config))` invariance through both readers; no-field plans are covered by every existing suite running field-free fixtures.

## Unverified criteria

None.

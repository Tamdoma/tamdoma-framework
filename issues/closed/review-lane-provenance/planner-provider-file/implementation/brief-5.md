# Brief 5: wrapper resolver + ledger types + wrapper tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/planner-provider-file`. All paths below are relative to it. Brief 4 (map entries) has landed. Do not touch `issues/` in the worktree.

## 1. Goal

Implement plan decisions D8, D9, D10: the `ia-handoff-inputs` resolver, network-relative map resolution, config type extension, and their tests.

## 2. Numbered acceptance criteria

- AC1: `SatelliteNetworkConfig` in `scripts/satellite-ledger.ts` gains `client: { industry: string }`, `geography: { region: string; country: string }`, `picker_seed?: string`, and `site_type: string` on site entries; existing fields untouched.
- AC2: `scripts/orchestrator-wrapper.ts` gains `IaHandoffInputs { site_type: string; niche: string; geography: { city: string; region: string; country: string }; seed: string; persona_path: string; providers_path: string }`, `buildIaHandoffInputs(config, siteId, siteRoot, networkId)` with derivations `site_type` verbatim / `niche = client.industry.toLowerCase()` / `geography = { city: site.target_city` verbatim, `region/country` from `config.geography }` / `seed = config.picker_seed ?? config.network_id` / `persona_path = join(siteRoot, '01-persona', 'persona.json')` / `providers_path = join(networkArtifactRoot(networkId), '00-network', 'providers.json')`, missing site halting `HALT: SATELLITE_SITE_NOT_FOUND: [siteId]`; plus `resolveIaHandoffInputs`, `handoffInputResolvers` registration, and usage-string extension. No existing resolver changes.
- AC3: `phaseInputPaths` resolves entries starting with `00-network/` against `networkArtifactRoot(networkId)` (plus the import); all other branches byte-identical.
- AC4: `.claude/hooks/tests/orchestrator-wrapper.test.ts` gains: six-field compose test (exact values incl. verbatim `target_city`, lowercased niche, `picker_seed` seed, both canonical paths), resolve test, `ia-handoff-inputs` CLI test, missing-site halt test, `per-site-ia` map-entries assertion (`["01-persona/persona.json", "00-network/providers.json"]`), and a `decidePhaseRun` `per-site-ia` test with a real site root that writes `00-network/providers.json` (network root, N2) and `01-persona/persona.json` (site root) before hashing. Existing tests untouched except where the map assertion lives alongside them.
- AC5: Section 7 commands pass and `bun run hooks:typecheck` passes (or reports only pre-existing errors unrelated to these files — paste the output and name each error's file).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (pattern to copy: `buildImageBootstrapHandoffInputs` + `resolveImageBootstrapHandoffInputs` + `handoffInputResolvers` entry + usage string)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`SatelliteNetworkConfig`, lines ~54–70)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (`networkArtifactRoot`, `siteArtifactRoot`)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (pattern to copy: image-bootstrap handoff test, `writeFixture`, `satelliteConfigFixture` with sites override; `phaseInputPaths` behavior via `decideAndRecordPhaseRun`)
- `.claude/skills/design-pick-from-pool/scripts/pick-ds.mjs` line ~86 (`picker_seed ?? network_id` fallback to mirror)
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files: `scripts/satellite-ledger.ts`, `scripts/orchestrator-wrapper.ts` (both under `.claude/workspaces/seo/satellite-network/`), `.claude/hooks/tests/orchestrator-wrapper.test.ts`. Nothing else.

Preceding-worker output: brief 4 set `per-site-ia` map entries; the fixture config (`satelliteConfigFixture` over the example config) carries `client.industry: "HVAC"`, full `geography`, `picker_seed: "chicago-hvac-2026-q2"`, and site `site_type` values.

## 5. Do-not, reasons and exceptions

- Do not change existing resolvers, `StatusDebouncer`, ledger functions, or the `satelliteConfigFixture` helper: shared surfaces owned elsewhere; sibling leaves rebase onto this file. Exception: none.
- Do not widen the `00-network/` prefix rule to other prefixes or reorder existing `phaseInputPaths` branches: minimal D9 change only. Exception: none.
- Do not parse or split `target_city`: verbatim per D8. Exception: none.
- Do not weaken existing wrapper tests: they pin handoff behavior. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exclusions above hold because each guards shared or pinned behavior; the only way past one is a mismatch return plus a revised brief from B.

## 6. Ordered steps

1. Extend the config interface (AC1), then add the resolver + registration + prefix branch (AC2–AC3), mirroring the image-bootstrap shape.
2. Write the new tests first where they pin new behavior (compose exact-fields, prefix resolution via `decidePhaseRun`); show red before the source edit where practical, else paste the pre-existing green baseline and the post-change green.
3. Complete remaining tests (AC4); run `bun run hooks:typecheck` and section 7 (AC5).

Advisory size: about 3 files, under 14 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
bun run hooks:parity && bun run contracts:verify
```

Owned-file targeted runs (red/green evidence, not the full suite):

```sh
bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts
bun run hooks:typecheck
```

B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results and the six resolved field values shown in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

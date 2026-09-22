# Implementation report: planner-provider-file

Base: `e75bc9a61` (`AKROGON_BASE`). Committed head: `429784e2b` on branch `planner-provider-file`. Worktree clean at handoff.

Mode: delegated, five sequential workers (briefs 1, 2, 3, 4b, 5). Brief 4 was first assigned to sa-4 (Gandalf), which produced zero edits in 60+ minutes and was cancelled; a respawn (sa-5) never started after a session break; the remainder (full scope, verified zero landed edits) was re-delegated as brief-4b per the worker protocol and landed.

## Changed files and reasons

Planner (briefs 1–3):
- `scripts/generate-sitemap.ts`: required `providers_path`; review-only `loadProviderOrder` (shape → active gate → exact-city select → record/order/evidence/slug/size checks → slice) before all pool loads; ordered `provider_review` draw with slug-pool skip for that kind only; full `order` on `topn_list.providers`; `validateSitemap` mirror checks; `ProviderPool` deleted, `Geography` renamed `SiteGeography`.
- `data/providers.schema.json` (new): Ajv structural shape; inactive shape passes.
- `data/sitemap.schema.json`: `providers` property + `topn_list` conditional.
- `data/provider-pools/` deleted.
- `test/fixtures/providers.json` (new): Phoenix 8-name order headed by client `Copper State Air` with punctuated `O'Malley & Sons Cooling` at position 2; second city Scottsdale.
- `test/fixtures/providers-undersized.json` (new): 3-name Phoenix order.
- `test/fixtures/providers-inactive.json` (new): `active: false`, `geographies: []`.
- `test/acceptance.test.ts`: provider-pool refs removed; `providers_path` at all call sites incl. CLI handoff (fixture copied to temp, N4); `validateProviderPipeline` (selection, order, client-first, full-order topn, punctuation slug, byte-identical, all four halts, inline mutants); `providers` mutants; `validateCanonicalHandoffPathFields` anchored cwd-independent so the skill-dir invocation works.
- `examples/review-or-comparison.example.json`: `providers` on both `topn_list` pages.
- `SKILL.md`, `kit/quickref.md`, `process.md`: six inputs, ordered draw, four halt codes; no `provider-pools`/five-input refs remain.

Wiring (briefs 4b, 5):
- `blueprints/satellite-network.md`, `test-satellite-network-blueprint.ts:53`, `runbook.md` row 3: `per-site-ia` → `arch-differentiate-satellite-anatomy`; runbook note "Generates `03-ia/sitemap.json`."
- `phase-input-map.json`: `per-site-ia` = `["01-persona/persona.json", "00-network/providers.json"]`; three `03-ia/site-tree.json` → `03-ia/sitemap.json`.
- `scripts/satellite-ledger.ts`: `SatelliteNetworkConfig` gains `client.industry`, `geography.{region,country}`, `picker_seed?`, site `site_type`.
- `scripts/orchestrator-wrapper.ts`: `IaHandoffInputs`, `buildIaHandoffInputs` (site_type verbatim, niche lowercased industry, geography city-verbatim + network region/country, `picker_seed ?? network_id` seed, canonical persona/providers paths), resolver + usage registration; `phaseInputPaths` `00-network/` → network-root branch.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts`: six-field compose/resolve/CLI/missing-site (`site-9`; `site-2` exists in fixture) tests, `per-site-ia` map assertion, `decidePhaseRun` site-root + network-root hash test incl. decoy rejection.

## Commands run with pasted results and artifact paths

All from the worktree root with `AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3`:
- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/` → acceptance-passed line, 0 fail.
- `bun run test:satellite-network-blueprint` → all 24 checks PASS (incl. `blueprint-frontmatter`, `eighteen-phase-walk`).
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings, untouched by this leaf).
- `bun run hooks:typecheck` → clean, no errors.
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 16 pass, 0 fail, 78 expect calls.
- `bun run skills:scan` → `compliant=82 failures=0`.
- `grep -rn "provider-pools" .claude/` → no matches; `grep -rn "site-tree\.json" .claude/` → no matches.
- End-to-end: real `generate-sitemap.ts` CLI run on `test/fixtures/providers.json` → 6 reviews in ranking order, client first, all `topn_list` carry the full order; repeat run byte-identical (`cmp` clean). Artifact: `.temp/planner-provider-file/sitemap.json` (gitignored scratch, handoff + sitemap + run-1 copy retained).

Red evidence: brief 1 broke acceptance (ENOENT on deleted pool); brief 2 pasted that red output, then greened it. Resolved six field values from the live resolver: `partner_business` / `hvac` / `{Chicago, Illinois, US}` / `chicago-hvac-2026-q2` / canonical persona + providers paths.

## Known limitations

- L1 (plan): `observed_at` format enforced, recency not; freshness is the writer phase's job.
- Skipping the `provider_review` slug-pool draw changes the PRNG stream, so other-kind slugs differ from the old generator for the same seed (expected per D4).
- `hooks:typecheck` does not cover `.claude/workspaces/**`; the new resolver code is exercised by tests instead (pre-existing gap).
- Ajv-level `PROVIDERS_SCHEMA_INVALID` is exercised via shape mutants in worker smoke runs, not as a named acceptance case (the three named mutants fail TS invariants).

## Unverified criteria

None. AC1–AC6 all verified above.

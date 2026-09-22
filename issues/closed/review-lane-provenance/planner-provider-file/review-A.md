# Review A: planner-provider-file

Base: `e75bc9a61` (AKROGON_BASE). Reviewed head: `429784e2b` on `planner-provider-file`. Worktree clean. Debate off (`debate: "no"`), so no positions/rebuttals — expected.

## Verification evidence (rerun in worktree)

- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/` → acceptance passed, 0 fail.
- `bun run test:satellite-network-blueprint` → 24 PASS, 0 FAIL.
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 16 pass, 0 fail.
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run hooks:typecheck`, `bun run skills:typecheck` → clean. `bun run skills:scan` → compliant=82 failures=0.
- `grep -rn "provider-pools\|site-tree\.json" .` → only a historical report under `issues/`; no live refs.
- E2E artifact `.temp/planner-provider-file/sitemap.json` inspected: 6 `provider_review` pages, first = `Copper State Air` (client), both `topn_list` pages carry the full 8-name `ranking.order`; `sitemap-run1.json` retained for byte-identity.

## Judgment against plan/design

- D1–D4 confirmed in `loadProviderOrder`/`buildPages`: required `providers_path` read only for `review_or_comparison`; order read → Ajv shape → active gate → exact `target_city` select → name uniqueness → permutation → `order[0]` client → single client record → evidence completeness/finiteness → stable-sort equality → strictly-best client → criterion null checks → slice → `PROVIDER_POOL_TOO_SMALL` → `PROVIDER_SLUG_COLLISION`; all before any write and before other pool loads. `provider_review` draws `order.slice(0, count)` with `slugify(name)`; `topn_list.providers` = full order.
- D5/D6: `sitemap.schema.json` `providers` + if/then/else mirrors `provider_name`; `validateSitemap` mirror checks present; `providers.schema.json` matches the design literal (`_schema_version` const, Sourced/Fact/Ranking/Evidence, `YYYY-MM-DD` pattern, null rating/count allowed).
- D7–D10: exact city equality; `buildIaHandoffInputs` field sources verified against `satellite-network-config.schema.json` (`client.industry`, `geography.region/country` required; `picker_seed` optional; `site_type` enum); resolver registered with usage string; `00-network/` prefix resolves to `networkArtifactRoot` — proven by the decoy test; `SatelliteNetworkConfig` extension matches the schema.
- D11–D14: map entries exact; three `site-tree.json` → `sitemap.json` with no consumer of the old name; blueprint/`expectedPhases`/runbook row 3 name the planner; fixtures match D13 (Phoenix 8-name client-first order incl. punctuated `O'Malley & Sons Cooling`, Scottsdale second geography, undersized 3, inactive); `data/provider-pools/` deleted.
- Acceptance coverage matches AC1–AC4: two-geography selection, order, client-first, full-order topn, punctuation slug, byte-identical, undersized/inactive/missing-geography halts, duplicate/dangling/colliding mutants, `providers` schema mutants.
- AREA.md: none in the diff; no AREA.md references the deleted pool dir.
- Docs: SKILL.md (six inputs, Step 1/5, checklist), quickref.md (Invocation, Review IA, Failure Modes), process.md (sequence + halt table) all match the implemented behavior. No documented behavior contradicts the code.

## Findings

- N1 (Nit): report's known-limitation says skipping the `provider_review` slug-pool draw shifts the PRNG stream for "other-kind slugs" on review sites. The provider-pool draw was removed for every site type, so partner/info/qa sitemaps also differ from the old generator for the same seed. Deterministic and harmless; the note understates the blast radius.
- N2 (Nit): runbook row 3 names the planner skill and `03-ia/sitemap.json` per plan, but unlike rows 8/11 it does not show the `ia-handoff-inputs` invocation. Plan only required naming skill + output; operator discoverability would improve with the command line.

No Fix findings. No AREA.md paths missing. No mock-of-unit-under-test or prose-grep tests introduced.

## Verdict

`nits` — implementation satisfies all done criteria and blocking checks pass.

## Merge pass (slot A)

Rebase target: `origin/main` = `4c3f513f8` (new AKROGON_BASE). Prior reviewed head: `429784e2b`. Resolved head: `284c26f9c`.

Conflicts resolved keeping both true sides:
- `phase-input-map.json`: upstream `00-network/providers.json` on `per-site-schema-discovery` kept + `site-tree.json` → `sitemap.json` rename.
- `runbook.md`: upstream `network-provider-discovery` row and 19-row numbering kept; `per-site-ia` row names `arch-differentiate-satellite-anatomy` + `03-ia/sitemap.json`.
- `orchestrator-wrapper.ts`: upstream `ContentWeaveHandoffInputs`/`resolvePhaseInputPath` (already carries the `00-network/` network-root branch, subsuming D9) kept; `IaHandoffInputs`/`buildIaHandoffInputs`/`resolveIaHandoffInputs` added; resolver map and usage string carry all four commands.
- `orchestrator-wrapper.test.ts`: union of both import sets; both test bodies intact.

`git range-diff e75bc9a61..429784e2b origin/main..284c26f9c`: single commit, conflict resolutions only (verified above).

Post-rebase checks (AKROGON_BASE=4c3f513f8cd17b3a157fb4af1e034f129bf9d435):
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings).
- `test`/`test_changed` (parity + contracts) → green.
- `bun run hooks:selftest` → 1546 pass, 0 fail (includes merged wrapper tests).
